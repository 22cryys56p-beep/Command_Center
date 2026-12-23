import { describe, it, expect } from "vitest";
import type { Vault, MetadataCache } from "obsidian";
import {
  ObsidianFlagProvider,
  hasTopLevelFlagIdKey,
} from "../../src/integration/obsidian-flag-provider";
import {
  ObsidianProjectRecordProvider,
  type ResolutionResult,
} from "../../src/integration/obsidian-project-record-provider";
import type { ProjectRecord } from "../../src/data/project-record";

// ---------------------------------------------------------------------------
// Test doubles. No mocking library, per this project's convention. Unlike the
// project provider's fake, these keep "no cache", "cache without frontmatter",
// "cache with section metadata only" and "throws" as separate cases.
// ---------------------------------------------------------------------------

interface FakeNote {
  path: string;
  /** Cached frontmatter. Omit for a cache without frontmatter. */
  frontmatter?: Record<string, unknown>;
  /** Section metadata as [type, startLine] pairs. */
  sections?: Array<[string, number]>;
  /** "null": getFileCache returns null. "throw": getFileCache throws. */
  cache?: "null" | "throw";
  /** Raw text returned by cachedRead. */
  raw?: string;
  /** cachedRead rejects for this note. */
  readFails?: boolean;
}

function makeEnv(notes: FakeNote[], options: { listingThrows?: boolean } = {}) {
  const reads: string[] = [];
  const find = (path: string) => notes.find((n) => n.path === path);
  // `notes` is read live on every call so tests can mutate it between calls.
  const vault = {
    getMarkdownFiles: () => {
      if (options.listingThrows === true) throw new Error("listing failed");
      return notes.map((n) => ({ path: n.path }));
    },
    cachedRead: async (file: { path: string }): Promise<string> => {
      reads.push(file.path);
      const note = find(file.path);
      if (note === undefined || note.readFails === true) throw new Error("read failed");
      return note.raw ?? "";
    },
  };
  const metadataCache = {
    getFileCache: (file: { path: string }) => {
      const note = find(file.path);
      if (note === undefined || note.cache === "null") return null;
      if (note.cache === "throw") throw new Error("cache failed");
      const cache: Record<string, unknown> = {};
      if (note.frontmatter !== undefined) cache.frontmatter = note.frontmatter;
      if (note.sections !== undefined) {
        cache.sections = note.sections.map(([type, line]) => ({
          type,
          position: { start: { line, col: 0, offset: 0 }, end: { line, col: 3, offset: 3 } },
        }));
      }
      return cache;
    },
  };
  return { vault, metadataCache, reads };
}

function resolved(project_id: string): ResolutionResult {
  return { condition: "resolved", record: { project_id } as unknown as ProjectRecord };
}

function makeProvider(
  notes: FakeNote[],
  projects: Record<string, ResolutionResult> = { "proj-1": resolved("proj-1") },
  options: { listingThrows?: boolean } = {}
) {
  const env = makeEnv(notes, options);
  const calls: string[] = [];
  const provider = new ObsidianFlagProvider(
    env.vault as unknown as Vault,
    env.metadataCache as unknown as MetadataCache,
    (id: string): ResolutionResult => {
      calls.push(id);
      return projects[id] ?? { condition: "missing" };
    }
  );
  return { provider, env, calls };
}

const t = (n: number): string => `2026-12-${String(n).padStart(2, "0")}T09:00:00Z`;

function event(kind: string, source = "human", day = 1, extra: Record<string, unknown> = {}) {
  return {
    at: t(day),
    actor: source === "human" ? "Kurt" : "Claude",
    source_kind: source,
    kind,
    ...(["investigated", "evidence", "recommendation", "resolution_reported"].includes(kind)
      ? { reason: "because" }
      : {}),
    ...extra,
  };
}

function flagFm(
  id: string,
  project = "proj-1",
  events: unknown[] = [event("raised")],
  state = "active",
  extra: Record<string, unknown> = {}
): Record<string, unknown> {
  return {
    flag_id: id,
    flag_project: project,
    flag_title: `Flag ${id}`,
    flag_state: state,
    flag_events: events,
    ...extra,
  };
}

function flagNote(path: string, id: string, project = "proj-1", events?: unknown[], state?: string): FakeNote {
  return { path, frontmatter: flagFm(id, project, events, state) };
}

const closedEvents = [event("raised"), event("resolved", "human", 2)];

// ---------------------------------------------------------------------------

describe("hasTopLevelFlagIdKey (lexical rules)", () => {
  it("finds a top-level flag_id, bare or quoted", () => {
    expect(hasTopLevelFlagIdKey("---\nflag_id: x\n---\nbody")).toBe(true);
    expect(hasTopLevelFlagIdKey('---\n"flag_id": x\n---\n')).toBe(true);
    expect(hasTopLevelFlagIdKey("---\n'flag_id' : x\n---\n")).toBe(true);
  });

  it("ignores flag_id in the body, in nested YAML, in a comment, or as part of another key", () => {
    expect(hasTopLevelFlagIdKey("---\ntitle: x\n---\nflag_id: y\n")).toBe(false);
    expect(hasTopLevelFlagIdKey("---\nouter:\n  flag_id: x\n---\n")).toBe(false);
    expect(hasTopLevelFlagIdKey("---\n# flag_id: x\n---\n")).toBe(false);
    expect(hasTopLevelFlagIdKey("---\nmy_flag_id: x\n---\n")).toBe(false);
    expect(hasTopLevelFlagIdKey("---\nflag_identifier: x\n---\n")).toBe(false);
  });

  it("handles CRLF line endings and an initial byte-order mark", () => {
    expect(hasTopLevelFlagIdKey("---\r\nflag_id: x\r\nflag_events: [oops\r\n---\r\n")).toBe(true);
    expect(hasTopLevelFlagIdKey("\uFEFF---\nflag_id: x\n---\n")).toBe(true);
  });

  it("requires the opening delimiter on the first line", () => {
    expect(hasTopLevelFlagIdKey("\n---\nflag_id: x\n---\n")).toBe(false);
    expect(hasTopLevelFlagIdKey("intro\n\n---\nflag_id: x\n---\n")).toBe(false);
    expect(hasTopLevelFlagIdKey("no frontmatter here\n")).toBe(false);
    expect(hasTopLevelFlagIdKey("")).toBe(false);
  });

  it("treats an unclosed block as running to the end of the file (accepted false positive)", () => {
    expect(hasTopLevelFlagIdKey("---\ntitle: x\nbody text\nflag_id: y\n")).toBe(true);
  });
});

describe("discovery by flag_id (test 12)", () => {
  it("finds a Flag in any folder, including a templates folder", async () => {
    const { provider } = makeProvider([
      flagNote("Anywhere/deep/a.md", "flag-1"),
      flagNote("Templates/flag-template.md", "flag-2"),
    ]);
    const report = await provider.getFlagReport();
    expect(report.complete).toBe(true);
    if (report.complete) expect(report.flags.map((f) => f.flag_id)).toEqual(["flag-1", "flag-2"]);
  });

  it("does not find a note without flag_id, including a template", async () => {
    const { provider } = makeProvider([
      { path: "Templates/Flag Template.md", frontmatter: { type: "flag", flag_title: "x" } },
      { path: "README.md" },
      { path: "note.md", frontmatter: { title: "x" } },
    ]);
    const report = await provider.getFlagReport();
    expect(report).toEqual({ complete: true, flags: [], unresolved: [] });
  });
});

describe("isolation from the project provider (test 13)", () => {
  const projectFm = {
    project_id: "proj-1",
    name: "P",
    purpose: "p",
    description: "d",
    status: "current",
    focus: "f",
    milestone: "m",
    progress: "underway",
    next_action: "n",
    blockers: null,
    last_updated: "2026-07-22T09:14:00Z",
    repo_reference: "r",
  };

  it("a canonical Flag record is not a ProjectRecord candidate, and a ProjectRecord note is not a Flag", async () => {
    const notes: FakeNote[] = [
      flagNote("Flags/a.md", "flag-1"),
      { path: "Projects/p.md", frontmatter: projectFm },
    ];
    const env = makeEnv(notes);
    const projects = new ObsidianProjectRecordProvider(
      env.vault as unknown as Vault,
      env.metadataCache as unknown as MetadataCache
    );
    expect(projects.getProjectRecords().map((r) => r.project_id)).toEqual(["proj-1"]);
    expect(projects.resolveProjectRecord("flag-1").condition).toBe("missing");

    const flags = new ObsidianFlagProvider(
      env.vault as unknown as Vault,
      env.metadataCache as unknown as MetadataCache,
      projects.resolveProjectRecord
    );
    const report = await flags.getFlagReport();
    expect(report.complete && report.flags.map((f) => f.flag_id)).toEqual(["flag-1"]);
  });

  it("a note carrying both keys is ambiguous_record on the Flag side and still a project candidate", async () => {
    const both = { ...flagFm("flag-x"), project_id: "proj-x" };
    const notes: FakeNote[] = [{ path: "both.md", frontmatter: both }];
    const env = makeEnv(notes);
    const projects = new ObsidianProjectRecordProvider(
      env.vault as unknown as Vault,
      env.metadataCache as unknown as MetadataCache
    );
    // The existing provider discovers any note with project_id. This states the real behavior.
    expect(projects.resolveProjectRecord("proj-x").condition).not.toBe("missing");

    const flags = new ObsidianFlagProvider(
      env.vault as unknown as Vault,
      env.metadataCache as unknown as MetadataCache,
      projects.resolveProjectRecord
    );
    const report = await flags.getFlagReport();
    expect(report.complete).toBe(true);
    if (report.complete) {
      expect(report.flags).toEqual([]);
      expect(report.unresolved).toHaveLength(1);
      const record = report.unresolved[0];
      expect(record.condition).toBe("invalid");
      if (record.condition === "invalid") {
        expect(record.issues.map((i) => i.reason)).toContain("ambiguous_record");
      }
    }
  });
});

describe("duplicates (test 14)", () => {
  it("excludes every record sharing a flag_id before validation and reports all paths", async () => {
    const { provider } = makeProvider([
      flagNote("b.md", "flag-dup"),
      flagNote("a.md", "flag-dup"),
      flagNote("c.md", "flag-ok"),
    ]);
    const report = await provider.getFlagReport();
    expect(report.complete).toBe(true);
    if (report.complete) {
      expect(report.flags.map((f) => f.flag_id)).toEqual(["flag-ok"]);
      expect(report.unresolved).toEqual([
        { condition: "duplicate", flag_id: "flag-dup", paths: ["a.md", "b.md"], project_id: "proj-1" },
      ]);
    }
  });

  it("reports a valid record colliding with an invalid one, without validating either", async () => {
    const invalid: FakeNote = { path: "bad.md", frontmatter: { flag_id: "flag-dup" } };
    const { provider } = makeProvider([flagNote("good.md", "flag-dup"), invalid]);
    const report = await provider.getFlagReport();
    expect(report.complete && report.unresolved[0]).toMatchObject({
      condition: "duplicate",
      paths: ["bad.md", "good.md"],
    });
    expect(report.complete && report.flags).toEqual([]);
  });
});

describe("completeness (test 15)", () => {
  it("is complete with an empty active list when every file was inspected and no Flag is open", async () => {
    const { provider } = makeProvider([{ path: "a.md", frontmatter: { title: "x" } }, { path: "plain.md" }]);
    const result = await provider.getFlagsForProject("proj-1");
    expect(result).toMatchObject({ complete: true, active: [], unresolved: [], unattributedCount: 0 });
  });

  it("is incomplete when a file has no metadata cache", async () => {
    const { provider } = makeProvider([{ path: "new.md", cache: "null" }]);
    const result = await provider.getFlagReport();
    expect(result.complete).toBe(false);
    if (result.complete === false) {
      expect(result.reasons).toEqual([{ reason: "no_metadata_cache", path: "new.md" }]);
    }
  });

  it("is incomplete when getFileCache throws", async () => {
    const { provider } = makeProvider([{ path: "boom.md", cache: "throw" }, flagNote("ok.md", "flag-1")]);
    const result = await provider.getFlagReport();
    expect(result.complete).toBe(false);
    if (result.complete === false) {
      expect(result.reasons).toEqual([{ reason: "metadata_read_failed", path: "boom.md" }]);
      expect(result.partial.flags.map((f) => f.flag_id)).toEqual(["flag-1"]);
    }
  });

  it("is incomplete when listing the vault throws", async () => {
    const { provider } = makeProvider([], undefined, { listingThrows: true });
    const result = await provider.getFlagReport();
    expect(result).toEqual({
      complete: false,
      reasons: [{ reason: "vault_unavailable" }],
      partial: { flags: [], unresolved: [] },
    });
  });

  it("is incomplete when a required raw read rejects", async () => {
    const { provider } = makeProvider([
      { path: "x.md", sections: [["yaml", 0]], raw: "---\nflag_id: x\n---\n", readFails: true },
    ]);
    const result = await provider.getFlagReport();
    expect(result.complete).toBe(false);
    if (result.complete === false) expect(result.reasons).toEqual([{ reason: "raw_read_failed", path: "x.md" }]);
  });

  it("does not make a scan incomplete for a cache with no frontmatter and no suspect signal", async () => {
    const { provider } = makeProvider([
      { path: "plain.md", sections: [["paragraph", 0]] },
      { path: "later.md", sections: [["paragraph", 0], ["thematicBreak", 2]] },
    ]);
    expect((await provider.getFlagReport()).complete).toBe(true);
  });

  it("does not make a scan incomplete merely because a readable record is invalid", async () => {
    const { provider } = makeProvider([{ path: "bad.md", frontmatter: { flag_id: "f" } }]);
    const report = await provider.getFlagReport();
    expect(report.complete).toBe(true);
    expect(report.complete && report.unresolved).toHaveLength(1);
  });
});

describe("named lookup (test 16)", () => {
  it("returns missing for an unknown id only after a complete scan", async () => {
    const { provider } = makeProvider([flagNote("a.md", "flag-1")]);
    expect(await provider.resolveFlag("flag-nope")).toEqual({ condition: "missing" });
  });

  it("returns unreadable, never missing, found or duplicate, on an incomplete scan", async () => {
    const { provider } = makeProvider([{ path: "new.md", cache: "null" }, flagNote("a.md", "flag-1")]);
    const none = await provider.resolveFlag("flag-nope");
    expect(none).toEqual({
      condition: "unreadable",
      reasons: [{ reason: "no_metadata_cache", path: "new.md" }],
      candidates: [],
    });
    const one = await provider.resolveFlag("flag-1");
    expect(one.condition).toBe("unreadable");
    if (one.condition === "unreadable") {
      expect(one.candidates).toHaveLength(1);
      expect(one.candidates[0]).toMatchObject({ path: "a.md", status: "valid" });
    }
  });

  it("lists every same-id candidate on an incomplete scan, with invalid ones marked", async () => {
    const { provider } = makeProvider([
      { path: "new.md", cache: "null" },
      flagNote("a.md", "flag-1"),
      { path: "b.md", frontmatter: { flag_id: "flag-1" } },
    ]);
    const result = await provider.resolveFlag("flag-1");
    expect(result.condition).toBe("unreadable");
    if (result.condition === "unreadable") {
      expect(result.candidates.map((c) => [c.path, c.status])).toEqual([
        ["a.md", "valid"],
        ["b.md", "invalid"],
      ]);
    }
  });

  it("keeps a possible Flag found only through unparsed frontmatter out of candidates", async () => {
    const { provider } = makeProvider([
      { path: "mal.md", sections: [["yaml", 0]], raw: "---\nflag_id: flag-1\nflag_events: [oops\n---\n" },
    ]);
    const result = await provider.resolveFlag("flag-1");
    expect(result).toEqual({
      condition: "unreadable",
      reasons: [{ reason: "unparsed_frontmatter", path: "mal.md" }],
      candidates: [],
    });
  });

  it("evaluates no project tie in an unreadable result", async () => {
    const { provider, calls } = makeProvider([{ path: "new.md", cache: "null" }, flagNote("a.md", "flag-1")]);
    await provider.resolveFlag("flag-1");
    expect(calls).toEqual([]);
  });

  it("returns found when the project resolves and project_unresolved when it does not", async () => {
    const { provider } = makeProvider([flagNote("a.md", "flag-1"), flagNote("b.md", "flag-2", "proj-gone")]);
    const found = await provider.resolveFlag("flag-1");
    expect(found.condition).toBe("found");
    if (found.condition === "found") expect(found.project.condition).toBe("resolved");
    const lost = await provider.resolveFlag("flag-2");
    expect(lost.condition).toBe("project_unresolved");
    if (lost.condition === "project_unresolved") expect(lost.project).toEqual({ condition: "missing" });
  });

  it("returns invalid and duplicate after a complete scan", async () => {
    const { provider } = makeProvider([
      { path: "bad.md", frontmatter: { flag_id: "flag-bad" } },
      flagNote("a.md", "flag-dup"),
      flagNote("b.md", "flag-dup"),
    ]);
    expect((await provider.resolveFlag("flag-bad")).condition).toBe("invalid");
    expect(await provider.resolveFlag("flag-dup")).toEqual({ condition: "duplicate", paths: ["a.md", "b.md"] });
  });

  it("never reports Missing from a project scan", async () => {
    const { provider } = makeProvider([]);
    const result = await provider.getFlagsForProject("proj-nope");
    // The result is a complete scan with no Flags. It has no top-level condition at all:
    // Missing exists only in the named-lookup result type. (The nested project result
    // may say the project is missing; that is a different thing.)
    expect(Object.prototype.hasOwnProperty.call(result, "condition")).toBe(false);
    expect(result).toMatchObject({ complete: true, active: [] });
  });
});

describe("project ties and attribution (test 17)", () => {
  it("reports a Flag tied to a missing project as project_unresolved, in no project's view", async () => {
    const { provider } = makeProvider([flagNote("a.md", "flag-1", "proj-gone")]);
    const forGone = await provider.getFlagsForProject("proj-gone");
    expect(forGone.complete).toBe(true);
    if (forGone.complete) {
      expect(forGone.project).toEqual({ condition: "missing" });
      expect(forGone.active).toEqual([]);
      expect(forGone.unresolved).toHaveLength(1);
      expect(forGone.unresolved[0].condition).toBe("project_unresolved");
    }
    const forOther = await provider.getFlagsForProject("proj-1");
    expect(forOther.complete && forOther.active).toEqual([]);
    expect(forOther.complete && forOther.unresolved).toEqual([]);
  });

  it("treats an invalid or duplicate project as unresolved too", async () => {
    const { provider } = makeProvider(
      [flagNote("a.md", "flag-1", "proj-bad"), flagNote("b.md", "flag-2", "proj-dup")],
      {
        "proj-bad": { condition: "invalid", candidatePath: "p.md", issues: [] },
        "proj-dup": { condition: "duplicate", paths: ["x.md", "y.md"] },
      }
    );
    const report = await provider.getFlagReport();
    expect(report.complete && report.flags).toEqual([]);
    expect(report.complete && report.unresolved.map((u) => u.condition)).toEqual([
      "project_unresolved",
      "project_unresolved",
    ]);
  });

  it("lists only Flags whose project resolves to the requested project", async () => {
    const { provider } = makeProvider(
      [flagNote("a.md", "flag-1", "proj-1"), flagNote("b.md", "flag-2", "proj-2")],
      { "proj-1": resolved("proj-1"), "proj-2": resolved("proj-2") }
    );
    const one = await provider.getFlagsForProject("proj-1");
    expect(one.complete && one.active.map((f) => f.flag_id)).toEqual(["flag-1"]);
    const two = await provider.getFlagsForProject("proj-2");
    expect(two.complete && two.active.map((f) => f.flag_id)).toEqual(["flag-2"]);
  });

  it("counts one unattributed record per record without a readable tie", async () => {
    const { provider } = makeProvider([
      { path: "bad1.md", frontmatter: { flag_id: "f1" } },
      { path: "bad2.md", frontmatter: { flag_id: "f2", flag_project: "" } },
      flagNote("ok.md", "flag-ok"),
    ]);
    const result = await provider.getFlagsForProject("proj-1");
    expect(result.complete && result.unattributedCount).toBe(2);
    expect(result.complete && result.unresolved).toEqual([]);
    const report = await provider.getFlagReport();
    expect(report.complete && report.unresolved.map((u) => u.condition)).toEqual(["invalid", "invalid"]);
  });

  it("attributes an invalid record with a readable tie to that project", async () => {
    const { provider } = makeProvider([{ path: "bad.md", frontmatter: { flag_id: "f1", flag_project: "proj-1" } }]);
    const result = await provider.getFlagsForProject("proj-1");
    expect(result.complete && result.unattributedCount).toBe(0);
    expect(result.complete && result.unresolved).toHaveLength(1);
  });

  it("counts a duplicate group once; attributed when ties agree, unattributed when they differ", async () => {
    const agree = makeProvider([flagNote("a.md", "d", "proj-1"), flagNote("b.md", "d", "proj-1")]);
    const agreed = await agree.provider.getFlagsForProject("proj-1");
    expect(agreed.complete && agreed.unattributedCount).toBe(0);
    expect(agreed.complete && agreed.unresolved).toHaveLength(1);

    const differ = makeProvider([flagNote("a.md", "d", "proj-1"), flagNote("b.md", "d", "proj-2")]);
    const split = await differ.provider.getFlagsForProject("proj-1");
    expect(split.complete && split.unattributedCount).toBe(1);
    expect(split.complete && split.unresolved).toEqual([]);
    const report = await differ.provider.getFlagReport();
    expect(report.complete && report.unresolved).toHaveLength(1);
  });

  it("gives lower-bound figures on an incomplete scan", async () => {
    const { provider } = makeProvider([{ path: "x.md", cache: "null" }, { path: "bad.md", frontmatter: { flag_id: "f" } }]);
    const result = await provider.getFlagsForProject("proj-1");
    expect(result.complete).toBe(false);
    if (result.complete === false) expect(result.partial.unattributedCount).toBe(1);
  });
});

describe("active and closed views (test 18)", () => {
  const notes = (): FakeNote[] => [
    flagNote("proposed.md", "f-proposed", "proj-1", [event("raised", "ai")], "proposed"),
    flagNote("active.md", "f-active"),
    flagNote("resolved.md", "f-resolved", "proj-1", closedEvents, "resolved"),
    flagNote("dismissed.md", "f-dismissed", "proj-1", [event("raised"), event("dismissed", "human", 2)], "dismissed"),
    flagNote("converted.md", "f-converted", "proj-1", [
      event("raised"),
      event("conversion_determined", "human", 2, { determination: "d" }),
      event("blocker_recorded", "human", 3, { blocker_text: "b", blocker_position: 0 }),
    ], "converted"),
  ];

  it("lists proposed and active in active, and the other states only with includeClosed", async () => {
    const { provider } = makeProvider(notes());
    const open = await provider.getFlagsForProject("proj-1");
    expect(open.complete && open.active.map((f) => f.flag_id).sort()).toEqual(["f-active", "f-proposed"]);
    expect(open.complete && open.closed).toBeUndefined();
    const all = await provider.getFlagsForProject("proj-1", { includeClosed: true });
    expect(all.complete && all.closed?.map((f) => f.flag_id).sort()).toEqual(["f-converted", "f-dismissed", "f-resolved"]);
  });

  it("keeps a Flag in confirmation in active, with its condition", async () => {
    const waiting = flagNote("w.md", "f-wait", "proj-1", [
      event("raised"),
      event("conversion_determined", "human", 2, { determination: "d" }),
    ]);
    const downgrade: FakeNote = {
      path: "d.md",
      frontmatter: flagFm("f-down", "proj-1", [event("raised")], "active", {
        flag_origin: {
          kind: "blocker_downgrade",
          blocker_text: "T",
          blocker_position: 0,
          reason: "r",
          blocker_source: "not_from_flag",
        },
      }),
    };
    const { provider } = makeProvider([waiting, downgrade]);
    const result = await provider.getFlagsForProject("proj-1");
    expect(result.complete).toBe(true);
    if (result.complete) {
      const byId = Object.fromEntries(result.active.map((f) => [f.flag_id, f.conditions]));
      expect(byId["f-wait"]).toEqual(["conversion_confirmation_outstanding"]);
      expect(byId["f-down"]).toEqual(["downgrade_confirmation_outstanding"]);
    }
  });
});

describe("ordering (test 19)", () => {
  it("orders by raisedAt ascending with flag_id as the tie-break, whatever the input order", async () => {
    const mk = (path: string, id: string, day: number) =>
      flagNote(path, id, "proj-1", [event("raised", "human", day)]);
    const { provider } = makeProvider([mk("1.md", "c", 5), mk("2.md", "b", 2), mk("3.md", "a", 5), mk("4.md", "d", 1)]);
    const result = await provider.getFlagsForProject("proj-1");
    expect(result.complete && result.active.map((f) => f.flag_id)).toEqual(["d", "b", "a", "c"]);
    const report = await provider.getFlagReport();
    expect(report.complete && report.flags.map((f) => f.flag_id)).toEqual(["d", "b", "a", "c"]);
  });

  it("orders unresolved records by path", async () => {
    const { provider } = makeProvider([
      { path: "z.md", frontmatter: { flag_id: "z" } },
      { path: "a.md", frontmatter: { flag_id: "a" } },
      flagNote("m.md", "m", "proj-gone"),
    ]);
    const report = await provider.getFlagReport();
    expect(
      report.complete &&
        report.unresolved.map((u) => (u.condition === "duplicate" ? u.paths[0] : u.path))
    ).toEqual(["a.md", "m.md", "z.md"]);
  });
});

describe("read-only and fresh (test 20)", () => {
  it("reflects a changed vault state on the next call", async () => {
    const notes: FakeNote[] = [flagNote("a.md", "flag-1")];
    const { provider } = makeProvider(notes);
    const first = await provider.getFlagReport();
    expect(first.complete && first.flags).toHaveLength(1);
    notes.push(flagNote("b.md", "flag-2"));
    const second = await provider.getFlagReport();
    expect(second.complete && second.flags).toHaveLength(2);
    notes.length = 0;
    const third = await provider.getFlagReport();
    expect(third.complete && third.flags).toHaveLength(0);
  });

  it("reflects a changed raw file on the next call", async () => {
    const note: FakeNote = { path: "mal.md", sections: [["yaml", 0]], raw: "---\ntitle: x\n---\n" };
    const { provider } = makeProvider([note]);
    expect((await provider.getFlagReport()).complete).toBe(true);
    note.raw = "---\nflag_id: x\nflag_events: [oops\n---\n";
    const changed = await provider.getFlagReport();
    expect(changed.complete).toBe(false);
  });

  it("does not mutate the discovered frontmatter", async () => {
    const note = flagNote("a.md", "flag-1");
    const before = JSON.stringify(note.frontmatter);
    const { provider } = makeProvider([note]);
    await provider.getFlagReport();
    await provider.resolveFlag("flag-1");
    expect(JSON.stringify(note.frontmatter)).toBe(before);
  });

  it("remembers a project resolution only within one call", async () => {
    const { provider, calls } = makeProvider([flagNote("a.md", "f1"), flagNote("b.md", "f2"), flagNote("c.md", "f3")]);
    await provider.getFlagsForProject("proj-1");
    expect(calls.filter((id) => id === "proj-1")).toHaveLength(1);
    await provider.getFlagsForProject("proj-1");
    expect(calls.filter((id) => id === "proj-1")).toHaveLength(2);
  });
});

describe("events and actors (test 21)", () => {
  it("returns every event with its actor and source kind, and judges no entitlement", async () => {
    const events = [
      event("raised", "ai"),
      event("evidence", "ai", 2),
      event("accepted", "human", 3),
      event("delegation_granted", "human", 4, { delegated: "resolve", to: "Anyone", scope: "s", authority: "x" }),
    ];
    const { provider } = makeProvider([flagNote("a.md", "flag-1", "proj-1", events)]);
    const result = await provider.getFlagsForProject("proj-1");
    expect(result.complete).toBe(true);
    if (result.complete) {
      const flag = result.active[0];
      expect(flag.events.map((e) => [e.kind, e.source_kind, e.actor])).toEqual([
        ["raised", "ai", "Claude"],
        ["evidence", "ai", "Claude"],
        ["accepted", "human", "Kurt"],
        ["delegation_granted", "human", "Kurt"],
      ]);
      expect(flag.raisedBy).toEqual({ actor: "Claude", source_kind: "ai" });
      expect(flag.raisedAt).toBe(t(1));
    }
  });
});

describe("suspect-file trigger (test 22)", () => {
  const MAL = "---\nflag_id: x\nflag_events: [oops\n---\nbody\n";

  it("does not raw-read a recognized cached Flag record", async () => {
    const { provider, env } = makeProvider([{ ...flagNote("a.md", "flag-1"), sections: [["yaml", 0], ["paragraph", 4]], raw: "x" }]);
    await provider.getFlagReport();
    expect(env.reads).toEqual([]);
  });

  it("does not raw-read cached frontmatter without flag_id", async () => {
    const { provider, env } = makeProvider([{ path: "a.md", frontmatter: { title: "x" }, sections: [["yaml", 0]], raw: "x" }]);
    const report = await provider.getFlagReport();
    expect(env.reads).toEqual([]);
    expect(report.complete).toBe(true);
  });

  it("does not raw-read a note with no frontmatter and no sections", async () => {
    const { provider, env } = makeProvider([{ path: "plain.md" }]);
    expect((await provider.getFlagReport()).complete).toBe(true);
    expect(env.reads).toEqual([]);
  });

  it("does not raw-read when a yaml section or thematicBreak begins after line zero", async () => {
    const { provider, env } = makeProvider([
      { path: "a.md", sections: [["paragraph", 0], ["yaml", 2]], raw: MAL },
      { path: "b.md", sections: [["paragraph", 0], ["thematicBreak", 2]], raw: MAL },
      { path: "c.md", sections: [["thematicBreak", 1], ["paragraph", 2]], raw: MAL },
    ]);
    const report = await provider.getFlagReport();
    expect(env.reads).toEqual([]);
    expect(report.complete).toBe(true);
  });

  it("raw-reads a yaml section at line zero", async () => {
    const { provider, env } = makeProvider([{ path: "a.md", sections: [["yaml", 0], ["paragraph", 4]], raw: MAL }]);
    await provider.getFlagReport();
    expect(env.reads).toEqual(["a.md"]);
  });

  it("raw-reads a first thematicBreak at line zero", async () => {
    const { provider, env } = makeProvider([{ path: "a.md", sections: [["thematicBreak", 0], ["paragraph", 1]], raw: MAL }]);
    await provider.getFlagReport();
    expect(env.reads).toEqual(["a.md"]);
  });

  it("does not treat a leading thematicBreak whose raw text is not a frontmatter delimiter as frontmatter", async () => {
    const { provider, env } = makeProvider([{ path: "a.md", sections: [["thematicBreak", 0], ["paragraph", 1]], raw: "***\nflag_id: x\n" }]);
    const report = await provider.getFlagReport();
    expect(env.reads).toEqual(["a.md"]);
    expect(report.complete).toBe(true);
  });

  it("treats a note whose opening delimiter follows a blank line as not frontmatter and not a Flag", async () => {
    const { provider, env } = makeProvider([
      { path: "blank.md", sections: [["thematicBreak", 1], ["heading", 2], ["paragraph", 4]], raw: "\n---\nflag_id: x\n---\nbody\n" },
    ]);
    const report = await provider.getFlagReport();
    expect(report).toEqual({ complete: true, flags: [], unresolved: [] });
    expect(env.reads).toEqual([]);
  });
});

describe("malformed frontmatter (test 23)", () => {
  it("reports closed but malformed frontmatter containing flag_id as unparsed_frontmatter", async () => {
    const { provider } = makeProvider([
      { path: "mal.md", sections: [["yaml", 0]], raw: "---\nflag_id: x\nflag_events: [oops\n---\nbody\n" },
    ]);
    const result = await provider.getFlagReport();
    expect(result.complete).toBe(false);
    if (result.complete === false) {
      expect(result.reasons).toEqual([{ reason: "unparsed_frontmatter", path: "mal.md" }]);
    }
  });

  it("does not report malformed frontmatter without flag_id, and the scan stays complete", async () => {
    const { provider } = makeProvider([{ path: "mal.md", sections: [["yaml", 0]], raw: "---\ntitle: [oops\n---\nbody\n" }]);
    expect((await provider.getFlagReport()).complete).toBe(true);
  });

  it("reports an unclosed leading delimiter with a later top-level flag_id (accepted false positive)", async () => {
    const { provider } = makeProvider([
      { path: "open.md", sections: [["thematicBreak", 0], ["paragraph", 1]], raw: "---\ntitle: x\nflag_id: y\nbody\n" },
    ]);
    const result = await provider.getFlagReport();
    expect(result.complete).toBe(false);
  });

  it("recognizes a quoted key, CRLF and a byte-order mark, and ignores body and nested keys", async () => {
    const cases: Array<[string, boolean]> = [
      ['---\n"flag_id": x\nbad: [\n---\n', false],
      ["---\r\nflag_id: x\r\nbad: [\r\n---\r\n", false],
      ["\uFEFF---\nflag_id: x\nbad: [\n---\n", false],
      ["---\nbad: [\n---\nflag_id: x\n", true],
      ["---\nouter:\n  flag_id: x\nbad: [\n---\n", true],
    ];
    for (const [raw, complete] of cases) {
      const { provider } = makeProvider([{ path: "n.md", sections: [["yaml", 0]], raw }]);
      expect((await provider.getFlagReport()).complete, raw).toBe(complete);
    }
  });

  it("returns unreadable, never missing, for a named lookup while such a file exists", async () => {
    const { provider } = makeProvider([
      { path: "mal.md", sections: [["yaml", 0]], raw: "---\nflag_id: flag-1\nbad: [\n---\n" },
    ]);
    const result = await provider.resolveFlag("flag-1");
    expect(result.condition).toBe("unreadable");
  });
});

describe("failed reads (test 24)", () => {
  it("never reads a failed source as empty", async () => {
    const cases: Array<[FakeNote, string]> = [
      [{ path: "r.md", sections: [["yaml", 0]], raw: "x", readFails: true }, "raw_read_failed"],
      [{ path: "n.md", cache: "null" }, "no_metadata_cache"],
      [{ path: "t.md", cache: "throw" }, "metadata_read_failed"],
    ];
    for (const [note, reason] of cases) {
      const { provider } = makeProvider([note]);
      const result = await provider.getFlagsForProject("proj-1");
      expect(result.complete, reason).toBe(false);
      if (result.complete === false) {
        expect(result.reasons.map((r) => r.reason), reason).toEqual([reason]);
        expect(result.partial.active).toEqual([]);
      }
    }
  });

  it("reports one reason per cause across several files", async () => {
    const { provider } = makeProvider([
      { path: "a.md", cache: "null" },
      { path: "b.md", cache: "throw" },
      { path: "c.md", sections: [["yaml", 0]], readFails: true },
    ]);
    const result = await provider.getFlagReport();
    expect(result.complete === false && result.reasons.map((r) => r.reason).sort()).toEqual([
      "metadata_read_failed",
      "no_metadata_cache",
      "raw_read_failed",
    ]);
  });
});

describe("references and partial data (tests 17 and 21, strengthened)", () => {
  it("returns refs and the downgrade origin exactly as recorded, without resolving them", async () => {
    const origin = {
      kind: "blocker_downgrade",
      blocker_text: "Waiting on the vendor",
      blocker_position: 0,
      reason: "Not a blocker after all",
      blocker_source: "converted_flag",
      from_flag_id: "flag-0",
    };
    const events = [event("raised", "human", 1, { refs: ["flag-0", "decision-1"] })];
    const note: FakeNote = { path: "a.md", frontmatter: flagFm("flag-1", "proj-1", events, "active", { flag_origin: origin }) };
    const { provider } = makeProvider([note]);
    const result = await provider.getFlagsForProject("proj-1");
    expect(result.complete).toBe(true);
    if (result.complete) {
      const flag = result.active[0];
      expect(flag.events[0].refs).toEqual(["flag-0", "decision-1"]);
      expect(flag.origin).toEqual(origin);
      expect(flag.origin && flag.origin.blocker_source === "converted_flag" && flag.origin.from_flag_id).toBe("flag-0");
    }
    // flag-0 does not exist, and a scan does not look for it: only a named lookup can say Missing.
    expect((await provider.resolveFlag("flag-0")).condition).toBe("missing");
  });

  it("returns every partial field on an incomplete scan and treats none of them as established", async () => {
    const { provider } = makeProvider([
      { path: "new.md", cache: "null" },
      flagNote("ok.md", "flag-ok"),
      flagNote("gone.md", "flag-gone", "proj-gone"),
      { path: "bad.md", frontmatter: { flag_id: "flag-bad" } },
      flagNote("d1.md", "flag-dup", "proj-1"),
      flagNote("d2.md", "flag-dup", "proj-2"),
    ]);
    const forProject = await provider.getFlagsForProject("proj-1", { includeClosed: true });
    expect(forProject.complete).toBe(false);
    if (forProject.complete === false) {
      expect(forProject.reasons).toEqual([{ reason: "no_metadata_cache", path: "new.md" }]);
      expect(forProject.partial.project.condition).toBe("resolved");
      expect(forProject.partial.active.map((f) => f.flag_id)).toEqual(["flag-ok"]);
      expect(forProject.partial.closed).toEqual([]);
      expect(forProject.partial.unresolved).toEqual([]);
      expect(forProject.partial.unattributedCount).toBe(2);
    }
    const report = await provider.getFlagReport();
    expect(report.complete).toBe(false);
    if (report.complete === false) {
      expect(report.partial.flags.map((f) => f.flag_id)).toEqual(["flag-ok"]);
      expect(report.partial.unresolved.map((u) => u.condition).sort()).toEqual(["duplicate", "invalid", "project_unresolved"]);
    }
  });
});

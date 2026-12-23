import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  deriveFlagState,
  validateFlagRecord,
  parseFlagRecord,
  buildFlagView,
  type FlagEvent,
  type FlagOrigin,
  type FlagState,
  type SourceKind,
} from "../../src/data/flag-record";

// ---------------------------------------------------------------------------
// Builders. Frontmatter is untrusted input, so these return plain objects.
// ---------------------------------------------------------------------------

const t = (n: number): string => `2026-12-${String(n).padStart(2, "0")}T09:00:00Z`;

function actorFor(source: SourceKind): string {
  return source === "human" ? "Kurt" : source === "ai" ? "Claude" : source === "agent" ? "Codex" : "Bot";
}

function ev(
  kind: string,
  source: SourceKind = "human",
  extra: Record<string, unknown> = {},
  day = 1
): Record<string, unknown> {
  const withReason = ["investigated", "evidence", "recommendation", "resolution_reported"];
  return {
    at: t(day),
    actor: actorFor(source),
    source_kind: source,
    kind,
    ...(withReason.includes(kind) ? { reason: "because" } : {}),
    ...extra,
  };
}

const raisedHuman = (day = 1) => ev("raised", "human", {}, day);
const raisedAi = (day = 1) => ev("raised", "ai", {}, day);

function fm(
  events: unknown,
  state: unknown = "active",
  extra: Record<string, unknown> = {}
): Record<string, unknown> {
  return {
    flag_id: "flag-1",
    flag_project: "proj-1",
    flag_title: "A concern",
    flag_state: state,
    flag_events: events,
    ...extra,
  };
}

const grant = (delegated: string, to: string, day = 2) =>
  ev("delegation_granted", "human", { delegated, to, scope: "this Flag", authority: "owner" }, day);
const revoke = (delegated: string, to: string, day = 3) =>
  ev("delegation_revoked", "human", { delegated, to, scope: "this Flag", authority: "owner" }, day);

const ORIGIN: Record<string, unknown> = {
  kind: "blocker_downgrade",
  blocker_text: "Waiting on the vendor",
  blocker_position: 0,
  reason: "Not a blocker after all",
  blocker_source: "not_from_flag",
};

const asEvents = (list: Record<string, unknown>[]): FlagEvent[] => list as unknown as FlagEvent[];

function derive(list: Record<string, unknown>[], origin?: Record<string, unknown>) {
  return deriveFlagState(asEvents(list), origin as unknown as FlagOrigin | undefined);
}

function reasons(input: unknown): string[] {
  return validateFlagRecord(input).issues.map((i) => `${i.field}:${i.reason}`);
}

// ---------------------------------------------------------------------------

describe("validateFlagRecord: valid records (test 1)", () => {
  it("accepts a human-raised Flag as active", () => {
    const result = validateFlagRecord(fm([raisedHuman()], "active"));
    expect(result).toEqual({ valid: true, issues: [] });
    const parsed = parseFlagRecord(fm([raisedHuman()], "active"));
    expect(parsed.valid && parsed.record.flag_state).toBe("active");
  });

  it("accepts an AI-raised Flag as proposed", () => {
    expect(validateFlagRecord(fm([raisedAi()], "proposed")).valid).toBe(true);
  });

  it("ignores other frontmatter keys", () => {
    expect(validateFlagRecord(fm([raisedHuman()], "active", { tags: ["x"], note: 1 })).valid).toBe(true);
  });

  it("accepts a downgrade replacement Flag raised by a human", () => {
    const converted = { ...ORIGIN, blocker_source: "converted_flag", from_flag_id: "flag-0" };
    expect(validateFlagRecord(fm([raisedHuman()], "active", { flag_origin: converted })).valid).toBe(true);
    expect(validateFlagRecord(fm([raisedHuman()], "active", { flag_origin: ORIGIN })).valid).toBe(true);
  });
});

describe("validateFlagRecord: structural reasons and field paths (test 2)", () => {
  it("reports missing for absent or null keys and empty for blank strings", () => {
    const input = fm([raisedHuman()], "active");
    delete input.flag_id;
    input.flag_title = "   ";
    input.flag_project = null;
    expect(reasons(input)).toEqual(
      expect.arrayContaining(["flag_id:missing", "flag_title:empty", "flag_project:missing"])
    );
  });

  it("distinguishes missing from empty for the event list", () => {
    expect(reasons(fm(undefined))).toContain("flag_events:missing");
    expect(reasons(fm([]))).toContain("flag_events:empty");
    expect(reasons(fm("nope"))).toContain("flag_events:invalid_type");
  });

  it("reports invalid_type and invalid_enum_value", () => {
    expect(reasons(fm([raisedHuman()], 5))).toContain("flag_state:invalid_type");
    expect(reasons(fm([raisedHuman()], "weird"))).toContain("flag_state:invalid_enum_value");
    expect(reasons(fm([ev("raised", "robot" as SourceKind)]))).toContain(
      "flag_events[0].source_kind:invalid_enum_value"
    );
    expect(reasons(fm([ev("shouted")]))).toContain("flag_events[0].kind:invalid_enum_value");
  });

  it("reports invalid_timestamp and missing timestamps with a path", () => {
    expect(reasons(fm([ev("raised", "human", { at: "not a date" })]))).toContain(
      "flag_events[0].at:invalid_timestamp"
    );
    const noAt = ev("raised");
    delete noAt.at;
    expect(reasons(fm([noAt]))).toContain("flag_events[0].at:missing");
  });

  it("rejects a negative or fractional blocker_position", () => {
    for (const position of [-1, 1.5, "0"]) {
      const list = [raisedHuman(), ev("conversion_determined", "human", { determination: "d" }, 2),
        ev("blocker_recorded", "human", { blocker_text: "b", blocker_position: position }, 3)];
      expect(reasons(fm(list, "converted"))).toContain("flag_events[2].blocker_position:invalid_type");
    }
  });

  it("requires the per-kind fields", () => {
    expect(reasons(fm([raisedHuman(), ev("conversion_determined", "human", {}, 2)]))).toContain(
      "flag_events[1].determination:missing"
    );
    const noReason = ev("evidence", "human", {}, 2);
    delete noReason.reason;
    expect(reasons(fm([raisedHuman(), noReason]))).toContain("flag_events[1].reason:missing");
    expect(reasons(fm([raisedHuman(), ev("evidence", "human", { reason: " " }, 2)]))).toContain(
      "flag_events[1].reason:empty"
    );
  });

  it("checks refs", () => {
    expect(reasons(fm([ev("raised", "human", { refs: "x" })]))).toContain("flag_events[0].refs:invalid_type");
    expect(reasons(fm([ev("raised", "human", { refs: ["a", ""] })]))).toContain("flag_events[0].refs[1]:empty");
  });

  it("rejects input that is not an object", () => {
    expect(validateFlagRecord(null).valid).toBe(false);
    expect(validateFlagRecord([1]).valid).toBe(false);
    expect(reasons("x")).toEqual(["frontmatter:invalid_type"]);
  });

  it("reports sequence reasons with paths", () => {
    expect(reasons(fm([ev("accepted")]))).toEqual(["flag_events[0].kind:invalid_first_event"]);
    expect(reasons(fm([raisedHuman(), ev("accepted", "human", {}, 2)]))).toContain(
      "flag_events[1].kind:invalid_transition"
    );
    expect(reasons(fm([raisedHuman(2), ev("investigated", "human", {}, 1)]))).toContain(
      "flag_events[1].at:event_order"
    );
  });
});

describe("deriveFlagState (test 3)", () => {
  it("derives the start state from the raising source", () => {
    expect(derive([raisedHuman()])).toEqual({ ok: true, state: "active", conditions: [] });
    expect(derive([raisedAi()])).toEqual({ ok: true, state: "proposed", conditions: [] });
  });

  it("walks every legal transition", () => {
    const path = (list: Record<string, unknown>[]): FlagState => {
      const r = derive(list);
      expect(r.ok).toBe(true);
      return r.ok ? r.state : "active";
    };
    expect(path([raisedAi(), ev("accepted", "human", {}, 2)])).toBe("active");
    expect(path([raisedAi(), ev("dismissed", "human", {}, 2)])).toBe("dismissed");
    expect(path([raisedHuman(), ev("dismissed", "human", {}, 2)])).toBe("dismissed");
    expect(path([raisedHuman(), ev("resolved", "human", {}, 2)])).toBe("resolved");
    expect(path([raisedHuman(), ev("resolved", "human", {}, 2), ev("reopened", "human", {}, 3)])).toBe("active");
    expect(path([raisedHuman(), ev("dismissed", "human", {}, 2), ev("reopened", "human", {}, 3)])).toBe("active");
    expect(path([raisedHuman(), ev("investigated", "human", {}, 2), ev("resolution_reported", "human", {}, 3)])).toBe("active");
    expect(path([raisedAi(), ev("evidence", "ai", {}, 2), ev("recommendation", "ai", {}, 3)])).toBe("proposed");
  });

  it("rejects every transition that does not apply", () => {
    const bad: Record<string, unknown>[][] = [
      [raisedHuman(), ev("accepted", "human", {}, 2)],
      [raisedAi(), ev("resolved", "human", {}, 2)],
      [raisedAi(), ev("investigated", "human", {}, 2)],
      [raisedAi(), ev("conversion_determined", "human", { determination: "d" }, 2)],
      [raisedHuman(), ev("reopened", "human", {}, 2)],
      [raisedHuman(), ev("resolved", "human", {}, 2), ev("dismissed", "human", {}, 3)],
      [raisedHuman(), ev("resolved", "human", {}, 2), ev("evidence", "human", {}, 3)],
      [raisedHuman(), raisedHuman(2)],
      [raisedHuman(), ev("blocker_recorded", "human", { blocker_text: "b", blocker_position: 0 }, 2)],
    ];
    for (const list of bad) expect(derive(list).ok).toBe(false);
  });

  it("reaches converted only by blocker_recorded after conversion_determined", () => {
    const determined = [raisedHuman(), ev("conversion_determined", "human", { determination: "d" }, 2)];
    expect(derive(determined)).toEqual({
      ok: true,
      state: "active",
      conditions: ["conversion_confirmation_outstanding"],
    });
    const done = [...determined, ev("blocker_recorded", "human", { blocker_text: "b", blocker_position: 0 }, 3)];
    expect(derive(done)).toEqual({ ok: true, state: "converted", conditions: [] });
  });

  it("carries the downgrade condition from raising until blocker_removed", () => {
    expect(derive([raisedHuman()], ORIGIN)).toEqual({
      ok: true,
      state: "active",
      conditions: ["downgrade_confirmation_outstanding"],
    });
    const removed = [raisedHuman(), ev("blocker_removed", "human", { blocker_text: "Waiting on the vendor", blocker_position: 0 }, 2)];
    expect(derive(removed, ORIGIN)).toEqual({ ok: true, state: "active", conditions: [] });
  });

  it("rejects an empty event list", () => {
    expect(derive([])).toEqual({ ok: false, issues: [{ field: "flag_events", reason: "empty" }] });
  });

  it("stops at the first event that breaks a rule", () => {
    const r = derive([raisedHuman(), ev("accepted", "human", {}, 2), ev("accepted", "human", {}, 3)]);
    expect(r.ok).toBe(false);
    if (r.ok === false) expect(r.issues.every((i) => i.field.startsWith("flag_events[1]"))).toBe(true);
  });
});

describe("stored flag_state (test 4)", () => {
  it("is Invalid when it disagrees with the events, and neither value is preferred", () => {
    const r = parseFlagRecord(fm([raisedHuman()], "proposed"));
    expect(r.valid).toBe(false);
    expect(r.valid === false && r.issues).toEqual([{ field: "flag_state", reason: "state_mismatch" }]);
    expect(validateFlagRecord(fm([raisedAi()], "active")).valid).toBe(false);
  });

  it("reports no state_mismatch when an event is structurally invalid", () => {
    const list = [raisedHuman(), ev("shouted", "human", {}, 2)];
    expect(reasons(fm(list, "proposed")).some((r) => r.endsWith("state_mismatch"))).toBe(false);
  });

  it("reports no state_mismatch when the sequence itself is invalid", () => {
    expect(reasons(fm([ev("accepted")], "proposed")).some((r) => r.endsWith("state_mismatch"))).toBe(false);
  });
});

describe("source kinds (test 5)", () => {
  const nonHuman: SourceKind[] = ["ai", "agent", "external_system"];

  it("never lets a non-human accept, determine conversion, record or remove a Blocker, investigate, report, or grant", () => {
    const blocker = { blocker_text: "Waiting on the vendor", blocker_position: 0 };
    for (const source of nonHuman) {
      const cases: [Record<string, unknown>[], Record<string, unknown> | undefined][] = [
        [[raisedAi(), ev("accepted", source, {}, 2)], undefined],
        [[raisedHuman(), ev("conversion_determined", source, { determination: "d" }, 2)], undefined],
        [[raisedHuman(), ev("conversion_determined", "human", { determination: "d" }, 2), ev("blocker_recorded", source, { blocker_text: "b", blocker_position: 0 }, 3)], undefined],
        [[raisedHuman(), ev("blocker_removed", source, blocker, 2)], ORIGIN],
        [[raisedHuman(), ev("investigated", source, {}, 2)], undefined],
        [[raisedHuman(), ev("resolution_reported", source, {}, 2)], undefined],
        [[raisedHuman(), ev("delegation_granted", source, { delegated: "resolve", to: "X", scope: "s", authority: "a" }, 2)], undefined],
      ];
      for (const [list, origin] of cases) {
        const r = derive(list, origin);
        expect(r.ok, source).toBe(false);
        if (r.ok === false) expect(r.issues.map((i) => i.reason), source).toContain("source_kind_not_permitted");
      }
    }
  });

  it("allows evidence and recommendation on a proposed Flag from a human or an AI only", () => {
    expect(derive([raisedAi(), ev("evidence", "ai", {}, 2)]).ok).toBe(true);
    expect(derive([raisedAi(), ev("recommendation", "ai", {}, 2)]).ok).toBe(true);
    expect(derive([raisedAi(), ev("recommendation", "human", {}, 2)]).ok).toBe(true);
    expect(derive([raisedAi(), ev("evidence", "human", {}, 2)]).ok).toBe(true);
    for (const source of ["agent", "external_system"] as SourceKind[]) {
      for (const kind of ["evidence", "recommendation"]) {
        const r = derive([raisedAi(), ev(kind, source, {}, 2)]);
        expect(r.ok).toBe(false);
        if (r.ok === false) expect(r.issues[0].reason).toBe("source_kind_not_permitted");
      }
    }
  });

  it("allows evidence and recommendation on an active Flag from a human only", () => {
    expect(derive([raisedHuman(), ev("evidence", "human", {}, 2)]).ok).toBe(true);
    for (const source of nonHuman) {
      for (const kind of ["evidence", "recommendation"]) {
        expect(derive([raisedHuman(), ev(kind, source, {}, 2)]).ok).toBe(false);
      }
    }
  });
});

describe("delegation (test 6)", () => {
  it("lets a non-human dismiss, resolve or reopen only with a recorded, unrevoked grant for that actor", () => {
    for (const [kind, delegated] of [["dismissed", "dismiss"], ["resolved", "resolve"]] as const) {
      expect(derive([raisedHuman(), grant(delegated, "Claude"), ev(kind, "ai", {}, 3)]).ok).toBe(true);
    }
    const reopen = [raisedHuman(), ev("dismissed", "human", {}, 2), grant("reopen", "Claude", 3), ev("reopened", "ai", {}, 4)];
    expect(derive(reopen)).toEqual({ ok: true, state: "active", conditions: [] });
  });

  it("is Invalid with no grant, the wrong transition, the wrong actor, or after revocation", () => {
    const cases: Record<string, unknown>[][] = [
      [raisedHuman(), ev("resolved", "ai", {}, 2)],
      [raisedHuman(), grant("dismiss", "Claude"), ev("resolved", "ai", {}, 3)],
      [raisedHuman(), grant("resolve", "Someone"), ev("resolved", "ai", {}, 3)],
      [raisedHuman(), grant("resolve", "Claude"), revoke("resolve", "Claude"), ev("resolved", "ai", {}, 4)],
    ];
    for (const list of cases) {
      const r = derive(list);
      expect(r.ok).toBe(false);
      if (r.ok === false) expect(r.issues[0].reason).toBe("delegation_not_recorded");
    }
  });

  it("works for an agent or external system actor that holds a grant", () => {
    expect(derive([raisedHuman(), grant("resolve", "Codex"), ev("resolved", "agent", {}, 3)]).ok).toBe(true);
    expect(derive([raisedHuman(), grant("dismiss", "Bot"), ev("dismissed", "external_system", {}, 3)]).ok).toBe(true);
  });

  it("requires a revocation to match an outstanding grant", () => {
    expect(derive([raisedHuman(), revoke("resolve", "Claude", 2)]).ok).toBe(false);
    expect(derive([raisedHuman(), grant("resolve", "Claude"), revoke("resolve", "Claude")]).ok).toBe(true);
  });

  it("rejects a delegated value of conversion or acceptance, and missing delegation fields", () => {
    expect(reasons(fm([raisedHuman(), grant("convert", "Claude")]))).toContain(
      "flag_events[1].delegated:invalid_enum_value"
    );
    expect(reasons(fm([raisedHuman(), grant("accept", "Claude")]))).toContain(
      "flag_events[1].delegated:invalid_enum_value"
    );
    for (const field of ["to", "scope", "authority"]) {
      const g = grant("resolve", "Claude");
      delete g[field];
      expect(reasons(fm([raisedHuman(), g]))).toContain(`flag_events[1].${field}:missing`);
    }
  });

  it("does not check entitlement: a well-formed grant is valid whatever the actor string", () => {
    const g = ev("delegation_granted", "human", { delegated: "resolve", to: "Anyone At All", scope: "s", authority: "x" }, 2);
    expect(derive([raisedHuman(), g]).ok).toBe(true);
  });
});

describe("raising (test 7)", () => {
  it("derives active for human and proposed for ai", () => {
    expect(derive([raisedHuman()])).toMatchObject({ state: "active" });
    expect(derive([raisedAi()])).toMatchObject({ state: "proposed" });
  });

  it("makes a raised event from an agent or external system Invalid, each tested separately", () => {
    for (const source of ["agent", "external_system"] as SourceKind[]) {
      const r = derive([ev("raised", source)]);
      expect(r.ok, source).toBe(false);
      if (r.ok === false) expect(r.issues).toEqual([{ field: "flag_events[0].source_kind", reason: "source_kind_not_permitted" }]);
    }
  });

  it("makes a downgrade replacement Flag raised by an ai Invalid", () => {
    expect(derive([raisedAi()], ORIGIN).ok).toBe(false);
    expect(derive([raisedHuman()], ORIGIN).ok).toBe(true);
  });
});

describe("guards (test 8)", () => {
  const determined = [raisedHuman(), ev("conversion_determined", "human", { determination: "d" }, 2)];

  it("blocks dismissed, resolved and a repeat determination while conversion is outstanding", () => {
    expect(derive([...determined, ev("dismissed", "human", {}, 3)]).ok).toBe(false);
    expect(derive([...determined, ev("resolved", "human", {}, 3)]).ok).toBe(false);
    expect(derive([...determined, ev("conversion_determined", "human", { determination: "d2" }, 3)]).ok).toBe(false);
  });

  it("keeps a Flag that never records the Blocker active with its condition", () => {
    expect(derive(determined)).toEqual({ ok: true, state: "active", conditions: ["conversion_confirmation_outstanding"] });
  });

  it("blocks the same events while downgrade confirmation is outstanding", () => {
    expect(derive([raisedHuman(), ev("dismissed", "human", {}, 2)], ORIGIN).ok).toBe(false);
    expect(derive([raisedHuman(), ev("resolved", "human", {}, 2)], ORIGIN).ok).toBe(false);
    expect(derive([raisedHuman(), ev("conversion_determined", "human", { determination: "d" }, 2)], ORIGIN).ok).toBe(false);
  });

  it("rejects a second blocker_recorded and a second blocker_removed", () => {
    const recorded = ev("blocker_recorded", "human", { blocker_text: "b", blocker_position: 0 }, 3);
    expect(derive([...determined, recorded, ev("blocker_recorded", "human", { blocker_text: "b", blocker_position: 0 }, 4)]).ok).toBe(false);
    const removed = (day: number) => ev("blocker_removed", "human", { blocker_text: "Waiting on the vendor", blocker_position: 0 }, day);
    expect(derive([raisedHuman(), removed(2), removed(3)], ORIGIN).ok).toBe(false);
  });

  it("allows only delegation events after converted", () => {
    const converted = [...determined, ev("blocker_recorded", "human", { blocker_text: "b", blocker_position: 0 }, 3)];
    expect(derive([...converted, grant("resolve", "Claude", 4)]).ok).toBe(true);
    expect(derive([...converted, revoke("resolve", "Claude", 4)]).ok).toBe(false);
    for (const kind of ["accepted", "dismissed", "resolved", "reopened", "investigated", "resolution_reported", "evidence", "recommendation"]) {
      expect(derive([...converted, ev(kind, "human", {}, 4)]).ok, kind).toBe(false);
    }
  });
});

describe("downgrade origin (test 9)", () => {
  const removed = (extra: Record<string, unknown> = {}) =>
    ev("blocker_removed", "human", { blocker_text: "Waiting on the vendor", blocker_position: 0, ...extra }, 2);

  it("requires reason, blocker_text, blocker_position and blocker_source", () => {
    for (const field of ["reason", "blocker_text", "blocker_position", "blocker_source"]) {
      const origin = { ...ORIGIN };
      delete origin[field];
      expect(reasons(fm([raisedHuman()], "active", { flag_origin: origin }))).toContain(`flag_origin.${field}:missing`);
    }
  });

  it("rejects a blocker_source that is not one of the two values", () => {
    expect(reasons(fm([raisedHuman()], "active", { flag_origin: { ...ORIGIN, blocker_source: "maybe" } }))).toContain(
      "flag_origin.blocker_source:invalid_enum_value"
    );
  });

  it("requires from_flag_id exactly when blocker_source is converted_flag", () => {
    const withLink = { ...ORIGIN, blocker_source: "converted_flag", from_flag_id: "flag-0" };
    const noLink = { ...ORIGIN, blocker_source: "converted_flag" };
    const stray = { ...ORIGIN, from_flag_id: "flag-0" };
    expect(validateFlagRecord(fm([raisedHuman()], "active", { flag_origin: withLink })).valid).toBe(true);
    expect(reasons(fm([raisedHuman()], "active", { flag_origin: noLink }))).toContain("flag_origin.from_flag_id:origin_mismatch");
    expect(reasons(fm([raisedHuman()], "active", { flag_origin: stray }))).toContain("flag_origin.from_flag_id:origin_mismatch");
  });

  it("rejects a Flag with an origin that is not raised by a human", () => {
    expect(validateFlagRecord(fm([raisedAi()], "proposed", { flag_origin: ORIGIN })).valid).toBe(false);
  });

  it("makes blocker_removed with differing text or position, or with no origin, Invalid (origin_mismatch)", () => {
    const mismatch = (extra: Record<string, unknown>) => {
      const r = derive([raisedHuman(), removed(extra)], ORIGIN);
      expect(r.ok).toBe(false);
      return r.ok === false ? r.issues : [];
    };
    expect(mismatch({ blocker_text: "Something else" })).toEqual([
      { field: "flag_events[1].blocker_text", reason: "origin_mismatch" },
    ]);
    expect(mismatch({ blocker_position: 3 })).toEqual([
      { field: "flag_events[1].blocker_position", reason: "origin_mismatch" },
    ]);
    expect(mismatch({ blocker_text: "Something else", blocker_position: 3 })).toEqual([
      { field: "flag_events[1].blocker_text", reason: "origin_mismatch" },
      { field: "flag_events[1].blocker_position", reason: "origin_mismatch" },
    ]);
    const none = derive([raisedHuman(), removed()]);
    expect(none.ok).toBe(false);
    if (none.ok === false) expect(none.issues[0].reason).toBe("origin_mismatch");
  });

  it("accepts a matching blocker_removed and clears the condition", () => {
    expect(validateFlagRecord(fm([raisedHuman(), removed()], "active", { flag_origin: ORIGIN })).valid).toBe(true);
  });
});

describe("event order (test 10)", () => {
  it("rejects a decreasing timestamp and accepts equal timestamps", () => {
    expect(derive([raisedHuman(5), ev("investigated", "human", {}, 4)]).ok).toBe(false);
    expect(derive([raisedHuman(5), ev("investigated", "human", {}, 5)]).ok).toBe(true);
  });
});

describe("validator properties (test 11)", () => {
  it("does not mutate its input and returns every issue", () => {
    const input = fm([raisedHuman()], "weird");
    delete input.flag_id;
    input.flag_title = "";
    const copy = JSON.parse(JSON.stringify(input));
    const result = validateFlagRecord(input);
    expect(input).toEqual(copy);
    expect(result.issues).toEqual([
      { field: "flag_id", reason: "missing" },
      { field: "flag_title", reason: "empty" },
      { field: "flag_state", reason: "invalid_enum_value" },
    ]);
  });

  it("reports ambiguous_record when flag_id and project_id are both present", () => {
    const input = fm([raisedHuman()], "active", { project_id: "proj-1" });
    expect(reasons(input)).toContain("project_id:ambiguous_record");
    expect(validateFlagRecord(input).valid).toBe(false);
  });

  it("builds a view from a validated record", () => {
    const parsed = parseFlagRecord(fm([raisedHuman(3), ev("investigated", "human", {}, 4)], "active", { flag_origin: undefined }));
    expect(parsed.valid).toBe(true);
    if (parsed.valid) {
      const view = buildFlagView(parsed.record, "a/b.md");
      expect(view).toMatchObject({ flag_id: "flag-1", project_id: "proj-1", title: "A concern", state: "active", raisedAt: t(3), path: "a/b.md", conditions: [] });
      expect(view.raisedBy).toEqual({ actor: "Kurt", source_kind: "human" });
      expect(view.events).toHaveLength(2);
    }
  });

  it("imports nothing from Obsidian", () => {
    const source = readFileSync(fileURLToPath(new URL("../../src/data/flag-record.ts", import.meta.url)), "utf8");
    expect(source).not.toMatch(/from\s+["']obsidian["']/);
    expect(source).not.toMatch(/require\(["']obsidian["']\)/);
  });
});

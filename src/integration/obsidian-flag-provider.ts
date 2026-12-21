/**
 * ObsidianFlagProvider: the read-only, Obsidian-backed Flags provider (WP18).
 *
 * Implements: docs/specifications/CC_Phase 4_WP18 Flags Provider Specification.md,
 * Section 5, governed by ACP-018 (Flags Durable Record and Read Boundary).
 *
 * Behavior, in brief (see the specification for the full contract):
 * - A Flag candidate is a Markdown file whose cached frontmatter contains the
 *   `flag_id` key, wherever it sits. No folder or filename convention is used.
 * - Duplicates by `flag_id` are excluded before validation and reported with
 *   every path. Every remaining candidate goes through the Flag validator.
 * - A source this provider cannot fully read is never reported as empty: the
 *   result is `complete: false` (or `unreadable` for a named lookup) with a
 *   reason for each cause. Obsidian's cache cannot tell a malformed
 *   frontmatter block from a note with no frontmatter, so a file whose cache
 *   has no frontmatter but whose first section is a `yaml` block or a
 *   `thematicBreak` at line zero is read as raw text and checked lexically for
 *   a top-level `flag_id` key (D-6 amendment).
 * - A Flag whose project does not resolve is reported, never dropped and never
 *   shown under another project.
 * - Read-only. No cache or memory between calls; within one call the
 *   resolution of each distinct project id is remembered, because the
 *   existing project resolver re-scans the vault on every call.
 * - No entitlement judgment: each event's actor and source kind are returned.
 */

import type { Vault, MetadataCache, CachedMetadata } from "obsidian";
import {
  buildFlagView,
  parseFlagRecord,
  type FlagValidationIssue,
  type FlagView,
} from "../data/flag-record";
import type { ResolutionResult } from "./obsidian-project-record-provider";

export interface UnreadableReason {
  reason:
    | "no_metadata_cache"
    | "unparsed_frontmatter"
    | "metadata_read_failed"
    | "raw_read_failed"
    | "vault_unavailable"
    | "permission_unavailable";
  /** Present for the first four reasons, absent for the last two. */
  path?: string;
}

export type UnresolvedFlagRecord =
  | { condition: "invalid"; path: string; issues: FlagValidationIssue[]; project_id?: string }
  | { condition: "duplicate"; flag_id: string; paths: string[]; project_id?: string }
  | {
      condition: "project_unresolved";
      flag_id: string;
      path: string;
      project_id: string;
      project: ResolutionResult;
    };

export interface ProjectFlagsData {
  project: ResolutionResult;
  active: FlagView[];
  /** Present only when `includeClosed` is true. */
  closed?: FlagView[];
  /** Records whose readable project_id equals the requested project. */
  unresolved: UnresolvedFlagRecord[];
  /** One per unresolved record whose project cannot be determined, vault-wide. */
  unattributedCount: number;
}

export type ProjectFlagsResult =
  | ({ complete: true } & ProjectFlagsData)
  | { complete: false; reasons: UnreadableReason[]; partial: ProjectFlagsData };

export interface FlagReportData {
  flags: FlagView[];
  unresolved: UnresolvedFlagRecord[];
}

export type FlagReportResult =
  | ({ complete: true } & FlagReportData)
  | { complete: false; reasons: UnreadableReason[]; partial: FlagReportData };

export type UnconfirmedFlagCandidate =
  | { path: string; status: "valid"; flag: FlagView }
  | { path: string; status: "invalid"; issues: FlagValidationIssue[] };

export type FlagLookupResult =
  | { condition: "found"; flag: FlagView; project: ResolutionResult }
  | { condition: "project_unresolved"; flag: FlagView; project: ResolutionResult }
  | { condition: "missing" }
  | { condition: "invalid"; path: string; issues: FlagValidationIssue[] }
  | { condition: "duplicate"; paths: string[] }
  | { condition: "unreadable"; reasons: UnreadableReason[]; candidates: UnconfirmedFlagCandidate[] };

export interface GetFlagsOptions {
  includeClosed?: boolean;
}

/**
 * Lexical check of the leading frontmatter region of raw note text for a
 * top-level `flag_id` key (optionally quoted). Not a YAML parser: it never
 * repairs or infers a record. The text must begin with an opening `---` line
 * (an initial UTF-8 byte-order mark is ignored; LF and CRLF both work). The
 * region ends at the next `---` line, or at the end of the text if there is
 * none (an unclosed block), so a later top-level-looking `flag_id:` line may
 * give a conservative false positive: reporting an unreadable source is safer
 * than treating a possible Flag as absent.
 */
export function hasTopLevelFlagIdKey(raw: string): boolean {
  const text = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw;
  const lines = text.split(/\r\n|\n/);
  if (lines[0].trimEnd() !== "---") return false;
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.trimEnd() === "---") break;
    if (/^(?:flag_id|"flag_id"|'flag_id')\s*:/.test(line)) return true;
  }
  return false;
}

/**
 * True when a cache with no frontmatter nevertheless shows a possible
 * malformed leading frontmatter block: a `yaml` section beginning at line zero,
 * or a first section that is a `thematicBreak` beginning at line zero (the
 * observed shape of a block with no closing delimiter). Sections that begin
 * later, including after a blank line, are not frontmatter in Obsidian.
 */
function isSuspect(cache: CachedMetadata): boolean {
  const sections = cache.sections;
  if (Array.isArray(sections) === false || sections.length === 0) return false;
  const yamlAtZero = sections.some((s) => s.type === "yaml" && s.position.start.line === 0);
  const first = sections[0];
  const breakAtZero = first.type === "thematicBreak" && first.position.start.line === 0;
  return yamlAtZero || breakAtZero;
}

interface RawCandidate {
  path: string;
  idKey: string;
  frontmatter: Record<string, unknown>;
}

interface ScanOutput {
  complete: boolean;
  reasons: UnreadableReason[];
  candidates: RawCandidate[];
}

type Entry =
  | { kind: "valid"; flag: FlagView }
  | { kind: "invalid"; path: string; issues: FlagValidationIssue[]; project_id?: string }
  | { kind: "duplicate"; flag_id: string; paths: string[]; project_id?: string };

interface Loaded {
  complete: boolean;
  reasons: UnreadableReason[];
  candidates: RawCandidate[];
  entries: Entry[];
  resolve: (project_id: string) => ResolutionResult;
}

interface Classified {
  /** Valid, unique Flags whose project resolved, ordered by raisedAt then flag_id. */
  flags: FlagView[];
  /** Invalid, duplicate and project_unresolved records, ordered by path. */
  unresolved: UnresolvedFlagRecord[];
}

function readableProjectId(frontmatter: Record<string, unknown>): string | undefined {
  const value = frontmatter.flag_project;
  return typeof value === "string" && value.trim().length > 0 ? value : undefined;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function compareFlags(a: FlagView, b: FlagView): number {
  const byTime = new Date(a.raisedAt).getTime() - new Date(b.raisedAt).getTime();
  return byTime === 0 ? compareText(a.flag_id, b.flag_id) : byTime;
}

function unresolvedKey(record: UnresolvedFlagRecord): string {
  return record.condition === "duplicate" ? record.paths[0] : record.path;
}

function isOpen(flag: FlagView): boolean {
  return flag.state === "proposed" || flag.state === "active";
}

export class ObsidianFlagProvider {
  constructor(
    private readonly vault: Vault,
    private readonly metadataCache: MetadataCache,
    private readonly resolveProject: (project_id: string) => ResolutionResult
  ) {}

  /** One project's Flags, from one scan of the whole vault. */
  getFlagsForProject = async (
    project_id: string,
    options?: GetFlagsOptions
  ): Promise<ProjectFlagsResult> => {
    const loaded = await this.load();
    const classified = this.classify(loaded);
    const tied = classified.flags.filter((flag) => flag.project_id === project_id);
    const data: ProjectFlagsData = {
      project: loaded.resolve(project_id),
      active: tied.filter(isOpen),
      unresolved: classified.unresolved.filter((record) => record.project_id === project_id),
      unattributedCount: classified.unresolved.filter((record) => record.project_id === undefined)
        .length,
    };
    if (options?.includeClosed === true) data.closed = tied.filter((flag) => isOpen(flag) === false);
    return loaded.complete
      ? { complete: true, ...data }
      : { complete: false, reasons: loaded.reasons, partial: data };
  };

  /** Whole-vault diagnostic: every project, every state, and every unresolved record. */
  getFlagReport = async (): Promise<FlagReportResult> => {
    const loaded = await this.load();
    const classified = this.classify(loaded);
    const data: FlagReportData = { flags: classified.flags, unresolved: classified.unresolved };
    return loaded.complete
      ? { complete: true, ...data }
      : { complete: false, reasons: loaded.reasons, partial: data };
  };

  /** Named lookup. Missing is produced only here, and only after a complete scan. */
  resolveFlag = async (flag_id: string): Promise<FlagLookupResult> => {
    const loaded = await this.load();
    const matching = loaded.candidates.filter((candidate) => candidate.idKey === flag_id);

    if (loaded.complete === false) {
      const candidates: UnconfirmedFlagCandidate[] = matching.map((candidate) => {
        const parsed = parseFlagRecord(candidate.frontmatter);
        return parsed.valid
          ? { path: candidate.path, status: "valid", flag: buildFlagView(parsed.record, candidate.path) }
          : { path: candidate.path, status: "invalid", issues: parsed.issues };
      });
      return { condition: "unreadable", reasons: loaded.reasons, candidates };
    }

    if (matching.length === 0) return { condition: "missing" };
    if (matching.length > 1) {
      return { condition: "duplicate", paths: matching.map((candidate) => candidate.path) };
    }

    const only = matching[0];
    const parsed = parseFlagRecord(only.frontmatter);
    if (parsed.valid === false) {
      return { condition: "invalid", path: only.path, issues: parsed.issues };
    }
    const flag = buildFlagView(parsed.record, only.path);
    const project = loaded.resolve(flag.project_id);
    return project.condition === "resolved"
      ? { condition: "found", flag, project }
      : { condition: "project_unresolved", flag, project };
  };

  /**
   * One pass over the vault. A file counts as inspected only when its metadata
   * was read and, if its cache suggests a malformed leading frontmatter block,
   * its raw text was read too. Anything else makes the scan incomplete.
   */
  private async scan(): Promise<ScanOutput> {
    const reasons: UnreadableReason[] = [];
    const candidates: RawCandidate[] = [];

    let files;
    try {
      files = this.vault.getMarkdownFiles();
    } catch {
      return { complete: false, reasons: [{ reason: "vault_unavailable" }], candidates };
    }

    for (const file of files) {
      let cache: CachedMetadata | null;
      try {
        cache = this.metadataCache.getFileCache(file);
      } catch {
        reasons.push({ reason: "metadata_read_failed", path: file.path });
        continue;
      }
      if (cache === null) {
        reasons.push({ reason: "no_metadata_cache", path: file.path });
        continue;
      }

      const frontmatter = cache.frontmatter;
      if (frontmatter) {
        if (Object.prototype.hasOwnProperty.call(frontmatter, "flag_id")) {
          candidates.push({
            path: file.path,
            idKey: String(frontmatter.flag_id),
            frontmatter: frontmatter as Record<string, unknown>,
          });
        }
        continue;
      }

      if (isSuspect(cache) === false) continue;

      let raw: string;
      try {
        raw = await this.vault.cachedRead(file);
      } catch {
        reasons.push({ reason: "raw_read_failed", path: file.path });
        continue;
      }
      if (hasTopLevelFlagIdKey(raw)) {
        reasons.push({ reason: "unparsed_frontmatter", path: file.path });
      }
    }

    candidates.sort((a, b) => compareText(a.path, b.path));
    return { complete: reasons.length === 0, reasons, candidates };
  }

  /** Scan, exclude duplicates by flag_id before validation, then validate each survivor. */
  private async load(): Promise<Loaded> {
    const scanned = await this.scan();

    const memo = new Map<string, ResolutionResult>();
    const resolve = (project_id: string): ResolutionResult => {
      const known = memo.get(project_id);
      if (known !== undefined) return known;
      const result = this.resolveProject(project_id);
      memo.set(project_id, result);
      return result;
    };

    const groups = new Map<string, RawCandidate[]>();
    for (const candidate of scanned.candidates) {
      const group = groups.get(candidate.idKey);
      if (group === undefined) groups.set(candidate.idKey, [candidate]);
      else group.push(candidate);
    }

    const entries: Entry[] = [];
    for (const [idKey, group] of groups) {
      if (group.length > 1) {
        const ties = new Set(group.map((candidate) => readableProjectId(candidate.frontmatter)));
        const only = ties.size === 1 ? [...ties][0] : undefined;
        const entry: Entry = {
          kind: "duplicate",
          flag_id: idKey,
          paths: group.map((candidate) => candidate.path),
        };
        if (only !== undefined) entry.project_id = only;
        entries.push(entry);
        continue;
      }
      const candidate = group[0];
      const parsed = parseFlagRecord(candidate.frontmatter);
      if (parsed.valid) {
        entries.push({ kind: "valid", flag: buildFlagView(parsed.record, candidate.path) });
      } else {
        const entry: Entry = { kind: "invalid", path: candidate.path, issues: parsed.issues };
        const tie = readableProjectId(candidate.frontmatter);
        if (tie !== undefined) entry.project_id = tie;
        entries.push(entry);
      }
    }

    return {
      complete: scanned.complete,
      reasons: scanned.reasons,
      candidates: scanned.candidates,
      entries,
      resolve,
    };
  }

  /** Resolve each valid Flag's project; report, never drop, a Flag whose project does not resolve. */
  private classify(loaded: Loaded): Classified {
    const flags: FlagView[] = [];
    const unresolved: UnresolvedFlagRecord[] = [];

    for (const entry of loaded.entries) {
      if (entry.kind === "invalid") {
        const record: UnresolvedFlagRecord = {
          condition: "invalid",
          path: entry.path,
          issues: entry.issues,
        };
        if (entry.project_id !== undefined) record.project_id = entry.project_id;
        unresolved.push(record);
      } else if (entry.kind === "duplicate") {
        const record: UnresolvedFlagRecord = {
          condition: "duplicate",
          flag_id: entry.flag_id,
          paths: entry.paths,
        };
        if (entry.project_id !== undefined) record.project_id = entry.project_id;
        unresolved.push(record);
      } else {
        const project = loaded.resolve(entry.flag.project_id);
        if (project.condition === "resolved") {
          flags.push(entry.flag);
        } else {
          unresolved.push({
            condition: "project_unresolved",
            flag_id: entry.flag.flag_id,
            path: entry.flag.path,
            project_id: entry.flag.project_id,
            project,
          });
        }
      }
    }

    flags.sort(compareFlags);
    unresolved.sort((a, b) => compareText(unresolvedKey(a), unresolvedKey(b)));
    return { flags, unresolved };
  }
}

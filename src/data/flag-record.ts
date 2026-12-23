/**
 * Flag record data layer (WP18).
 *
 * Implements: docs/specifications/CC_Phase 4_WP18 Flags Provider Specification.md,
 * Sections 2 to 4, governed by ACP-018 (Flags Durable Record and Read Boundary).
 *
 * This module is host-independent: it defines the Flag record shape, validates
 * it, and derives a Flag's state from its append-only events. It reads and
 * writes no files and imports nothing from Obsidian, so it can be tested
 * without the Obsidian runtime. The Obsidian-backed provider is a separate
 * module (src/integration/obsidian-flag-provider.ts).
 *
 * Three kinds of check are kept apart (specification Section 0):
 *  1. structure and sequence (required fields, types, legal transitions);
 *  2. the categorical source-kind restrictions ACP-018 itself states;
 *  3. entitlement (whether a person really is the owner, or a delegation was
 *     genuinely authorized). This module never performs entitlement checks.
 */

export const FLAG_STATES = ["proposed", "active", "dismissed", "resolved", "converted"] as const;
export type FlagState = (typeof FLAG_STATES)[number];

export const SOURCE_KINDS = ["human", "ai", "agent", "external_system"] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];

export const FLAG_EVENT_KINDS = [
  "raised",
  "accepted",
  "investigated",
  "evidence",
  "recommendation",
  "dismissed",
  "resolution_reported",
  "resolved",
  "conversion_determined",
  "blocker_recorded",
  "blocker_removed",
  "reopened",
  "delegation_granted",
  "delegation_revoked",
] as const;
export type FlagEventKind = (typeof FLAG_EVENT_KINDS)[number];

/** Conversion and acceptance are not delegable under ACP-018 D-4. */
export const DELEGABLE_TRANSITIONS = ["dismiss", "resolve", "reopen"] as const;
export type DelegableTransition = (typeof DELEGABLE_TRANSITIONS)[number];

export type ConditionName =
  | "conversion_confirmation_outstanding"
  | "downgrade_confirmation_outstanding";

interface FlagEventBase {
  at: string;
  actor: string;
  source_kind: SourceKind;
  refs?: string[];
}

export type FlagEvent =
  | (FlagEventBase & {
      kind: "raised" | "accepted" | "dismissed" | "resolved" | "reopened";
      reason?: string;
    })
  | (FlagEventBase & {
      kind: "investigated" | "evidence" | "recommendation" | "resolution_reported";
      reason: string;
    })
  | (FlagEventBase & { kind: "conversion_determined"; determination: string; reason?: string })
  | (FlagEventBase & {
      kind: "blocker_recorded" | "blocker_removed";
      blocker_text: string;
      blocker_position: number;
      reason?: string;
    })
  | (FlagEventBase & {
      kind: "delegation_granted" | "delegation_revoked";
      delegated: DelegableTransition;
      to: string;
      scope: string;
      authority: string;
      reason?: string;
    });

interface FlagOriginBase {
  kind: "blocker_downgrade";
  blocker_text: string;
  /** Zero-based index in ProjectRecord.blockers when the Flag was raised. */
  blocker_position: number;
  reason: string;
}

export type FlagOrigin =
  | (FlagOriginBase & { blocker_source: "converted_flag"; from_flag_id: string })
  | (FlagOriginBase & { blocker_source: "not_from_flag"; from_flag_id?: never });

/** A Flag record that has passed validation. */
export interface FlagRecord {
  flag_id: string;
  flag_project: string;
  flag_title: string;
  flag_state: FlagState;
  flag_origin?: FlagOrigin;
  flag_events: FlagEvent[];
}

export type FlagIssueReason =
  | "missing"
  | "empty"
  | "invalid_type"
  | "invalid_enum_value"
  | "invalid_timestamp"
  | "state_mismatch"
  | "invalid_first_event"
  | "invalid_transition"
  | "event_order"
  | "source_kind_not_permitted"
  | "delegation_not_recorded"
  | "origin_mismatch"
  | "ambiguous_record";

/** `field` is a path such as `flag_project` or `flag_events[2].kind`. */
export interface FlagValidationIssue {
  field: string;
  reason: FlagIssueReason;
}

export interface FlagValidationResult {
  valid: boolean;
  issues: FlagValidationIssue[];
}

export type FlagParseResult =
  | { valid: true; record: FlagRecord }
  | { valid: false; issues: FlagValidationIssue[] };

export type DeriveResult =
  | { ok: true; state: FlagState; conditions: ConditionName[] }
  | { ok: false; issues: FlagValidationIssue[] };

/** A validated Flag as the provider returns it. */
export interface FlagView {
  flag_id: string;
  project_id: string;
  title: string;
  state: FlagState;
  raisedAt: string;
  raisedBy: { actor: string; source_kind: "human" | "ai" };
  path: string;
  events: FlagEvent[];
  origin?: FlagOrigin;
  conditions: ConditionName[];
}

// ---------------------------------------------------------------------------
// Structural validation helpers
// ---------------------------------------------------------------------------

type Issues = FlagValidationIssue[];
type Obj = Record<string, unknown>;

function isObj(value: unknown): value is Obj {
  return typeof value === "object" && value !== null && Array.isArray(value) === false;
}

function isAbsent(value: unknown): boolean {
  return value === undefined || value === null;
}

function hasKey(obj: Obj, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

/** Same check as project-record.ts: a non-empty string that parses as a date. */
function isValidIsoTimestamp(value: unknown): value is string {
  if (typeof value !== "string" || value.trim().length === 0) return false;
  return Number.isNaN(new Date(value).getTime()) === false;
}

/** missing: absent or null. empty: blank string. invalid_type: not a string. */
function checkString(value: unknown, field: string, issues: Issues): string | undefined {
  if (isAbsent(value)) {
    issues.push({ field, reason: "missing" });
    return undefined;
  }
  if (typeof value !== "string") {
    issues.push({ field, reason: "invalid_type" });
    return undefined;
  }
  if (value.trim().length === 0) {
    issues.push({ field, reason: "empty" });
    return undefined;
  }
  return value;
}

function checkEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string,
  issues: Issues
): T | undefined {
  if (isAbsent(value)) {
    issues.push({ field, reason: "missing" });
    return undefined;
  }
  if (typeof value !== "string") {
    issues.push({ field, reason: "invalid_type" });
    return undefined;
  }
  if ((allowed as readonly string[]).includes(value) === false) {
    issues.push({ field, reason: "invalid_enum_value" });
    return undefined;
  }
  return value as T;
}

function checkPosition(value: unknown, field: string, issues: Issues): number | undefined {
  if (isAbsent(value)) {
    issues.push({ field, reason: "missing" });
    return undefined;
  }
  if (typeof value !== "number" || Number.isInteger(value) === false || value < 0) {
    issues.push({ field, reason: "invalid_type" });
    return undefined;
  }
  return value;
}

function checkTimestamp(value: unknown, field: string, issues: Issues): string | undefined {
  if (isAbsent(value)) {
    issues.push({ field, reason: "missing" });
    return undefined;
  }
  if (isValidIsoTimestamp(value) === false) {
    issues.push({ field, reason: "invalid_timestamp" });
    return undefined;
  }
  return value as string;
}

const REASON_REQUIRED: readonly FlagEventKind[] = [
  "investigated",
  "evidence",
  "recommendation",
  "resolution_reported",
];

function checkEvent(raw: unknown, index: number, issues: Issues): FlagEvent | undefined {
  const base = `flag_events[${index}]`;
  if (isObj(raw) === false) {
    issues.push({ field: base, reason: "invalid_type" });
    return undefined;
  }
  const obj = raw as Obj;
  const before = issues.length;
  const event: Obj = {};

  event.at = checkTimestamp(obj.at, `${base}.at`, issues);
  event.actor = checkString(obj.actor, `${base}.actor`, issues);
  event.source_kind = checkEnum(obj.source_kind, SOURCE_KINDS, `${base}.source_kind`, issues);
  const kind = checkEnum(obj.kind, FLAG_EVENT_KINDS, `${base}.kind`, issues);
  event.kind = kind;

  if (isAbsent(obj.refs) === false) {
    if (Array.isArray(obj.refs) === false) {
      issues.push({ field: `${base}.refs`, reason: "invalid_type" });
    } else {
      const refs: string[] = [];
      (obj.refs as unknown[]).forEach((ref, r) => {
        const value = checkString(ref, `${base}.refs[${r}]`, issues);
        if (value !== undefined) refs.push(value);
      });
      event.refs = refs;
    }
  }

  if (kind !== undefined) {
    if (REASON_REQUIRED.includes(kind)) {
      event.reason = checkString(obj.reason, `${base}.reason`, issues);
    } else if (isAbsent(obj.reason) === false) {
      if (typeof obj.reason === "string") event.reason = obj.reason;
      else issues.push({ field: `${base}.reason`, reason: "invalid_type" });
    }

    if (kind === "conversion_determined") {
      event.determination = checkString(obj.determination, `${base}.determination`, issues);
    } else if (kind === "blocker_recorded" || kind === "blocker_removed") {
      event.blocker_text = checkString(obj.blocker_text, `${base}.blocker_text`, issues);
      event.blocker_position = checkPosition(
        obj.blocker_position,
        `${base}.blocker_position`,
        issues
      );
    } else if (kind === "delegation_granted" || kind === "delegation_revoked") {
      event.delegated = checkEnum(
        obj.delegated,
        DELEGABLE_TRANSITIONS,
        `${base}.delegated`,
        issues
      );
      event.to = checkString(obj.to, `${base}.to`, issues);
      event.scope = checkString(obj.scope, `${base}.scope`, issues);
      event.authority = checkString(obj.authority, `${base}.authority`, issues);
    }
  }

  if (issues.length > before) return undefined;
  return event as unknown as FlagEvent;
}

function checkOrigin(raw: unknown, issues: Issues): FlagOrigin | undefined {
  const field = "flag_origin";
  if (isObj(raw) === false) {
    issues.push({ field, reason: "invalid_type" });
    return undefined;
  }
  const obj = raw as Obj;
  const before = issues.length;
  const origin: Obj = {};

  origin.kind = checkEnum(obj.kind, ["blocker_downgrade"] as const, `${field}.kind`, issues);
  origin.blocker_text = checkString(obj.blocker_text, `${field}.blocker_text`, issues);
  origin.blocker_position = checkPosition(
    obj.blocker_position,
    `${field}.blocker_position`,
    issues
  );
  origin.reason = checkString(obj.reason, `${field}.reason`, issues);
  const source = checkEnum(
    obj.blocker_source,
    ["converted_flag", "not_from_flag"] as const,
    `${field}.blocker_source`,
    issues
  );
  origin.blocker_source = source;

  if (source === "converted_flag") {
    if (isAbsent(obj.from_flag_id)) {
      issues.push({ field: `${field}.from_flag_id`, reason: "origin_mismatch" });
    } else {
      origin.from_flag_id = checkString(obj.from_flag_id, `${field}.from_flag_id`, issues);
    }
  } else if (source === "not_from_flag") {
    if (isAbsent(obj.from_flag_id) === false) {
      issues.push({ field: `${field}.from_flag_id`, reason: "origin_mismatch" });
    }
  }

  if (issues.length > before) return undefined;
  return origin as unknown as FlagOrigin;
}

// ---------------------------------------------------------------------------
// State derivation (specification Section 3)
// ---------------------------------------------------------------------------

/**
 * Derives a Flag's state and outstanding conditions from its ordered events.
 * A pure function: events are authoritative. `origin` is the Flag's
 * `flag_origin` (a replacement Flag for a Blocker downgrade), which decides
 * who may raise the Flag and what `blocker_removed` must match.
 *
 * Returns every issue for the first event that breaks a rule, then stops: a
 * sequence is never repaired and no plausible reading is chosen.
 */
export function deriveFlagState(events: readonly FlagEvent[], origin?: FlagOrigin): DeriveResult {
  if (events.length === 0) {
    return { ok: false, issues: [{ field: "flag_events", reason: "empty" }] };
  }
  const issues: Issues = [];
  const add = (i: number, part: string, reason: FlagIssueReason): void => {
    issues.push({ field: `flag_events[${i}]${part}`, reason });
  };

  let state: FlagState = "active";
  let conversionOutstanding = false;
  let downgradeOutstanding = origin !== undefined;
  const grants = new Set<string>();
  let lastTime = Number.NEGATIVE_INFINITY;

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const before = issues.length;
    const human = ev.source_kind === "human";

    const time = new Date(ev.at).getTime();
    if (time < lastTime) add(i, ".at", "event_order");
    else lastTime = time;

    const needHuman = (): void => {
      if (human === false) add(i, ".source_kind", "source_kind_not_permitted");
    };
    const needHumanOrDelegate = (transition: DelegableTransition): void => {
      if (human === false && grants.has(`${transition}|${ev.actor}`) === false) {
        add(i, ".source_kind", "delegation_not_recorded");
      }
    };
    const conditionOutstanding = (): boolean => conversionOutstanding || downgradeOutstanding;

    if (i === 0) {
      if (ev.kind !== "raised") {
        add(i, ".kind", "invalid_first_event");
      } else if (ev.source_kind !== "human" && ev.source_kind !== "ai") {
        add(i, ".source_kind", "source_kind_not_permitted");
      } else if (origin !== undefined && ev.source_kind !== "human") {
        add(i, ".source_kind", "source_kind_not_permitted");
      } else {
        state = ev.source_kind === "human" ? "active" : "proposed";
      }
      if (issues.length > before) break;
      continue;
    }

    switch (ev.kind) {
      case "raised":
        add(i, ".kind", "invalid_transition");
        break;
      case "accepted":
        if (state !== "proposed") add(i, ".kind", "invalid_transition");
        needHuman();
        if (issues.length === before) state = "active";
        break;
      case "dismissed":
        if (state !== "proposed" && state !== "active") add(i, ".kind", "invalid_transition");
        else if (conditionOutstanding()) add(i, ".kind", "invalid_transition");
        needHumanOrDelegate("dismiss");
        if (issues.length === before) state = "dismissed";
        break;
      case "resolved":
        if (state !== "active" || conditionOutstanding()) add(i, ".kind", "invalid_transition");
        needHumanOrDelegate("resolve");
        if (issues.length === before) state = "resolved";
        break;
      case "reopened":
        if (state !== "resolved" && state !== "dismissed") add(i, ".kind", "invalid_transition");
        needHumanOrDelegate("reopen");
        if (issues.length === before) state = "active";
        break;
      case "investigated":
      case "resolution_reported":
        if (state !== "active") add(i, ".kind", "invalid_transition");
        needHuman();
        break;
      case "evidence":
      case "recommendation":
        if (state === "proposed") {
          if (ev.source_kind !== "human" && ev.source_kind !== "ai") {
            add(i, ".source_kind", "source_kind_not_permitted");
          }
        } else if (state === "active") {
          needHuman();
        } else {
          add(i, ".kind", "invalid_transition");
        }
        break;
      case "conversion_determined":
        if (state !== "active" || conditionOutstanding()) add(i, ".kind", "invalid_transition");
        needHuman();
        if (issues.length === before) conversionOutstanding = true;
        break;
      case "blocker_recorded":
        if (state !== "active" || conversionOutstanding === false) {
          add(i, ".kind", "invalid_transition");
        }
        needHuman();
        if (issues.length === before) {
          state = "converted";
          conversionOutstanding = false;
        }
        break;
      case "blocker_removed":
        if (origin === undefined) {
          add(i, ".kind", "origin_mismatch");
        } else if (state !== "active" || downgradeOutstanding === false) {
          add(i, ".kind", "invalid_transition");
        } else {
          if (ev.blocker_text !== origin.blocker_text) add(i, ".blocker_text", "origin_mismatch");
          if (ev.blocker_position !== origin.blocker_position) {
            add(i, ".blocker_position", "origin_mismatch");
          }
        }
        needHuman();
        if (issues.length === before) downgradeOutstanding = false;
        break;
      case "delegation_granted":
        needHuman();
        if (issues.length === before) grants.add(`${ev.delegated}|${ev.to}`);
        break;
      case "delegation_revoked":
        needHuman();
        if (grants.has(`${ev.delegated}|${ev.to}`) === false) {
          add(i, ".kind", "delegation_not_recorded");
        }
        if (issues.length === before) grants.delete(`${ev.delegated}|${ev.to}`);
        break;
    }

    if (issues.length > before) break;
  }

  if (issues.length > 0) return { ok: false, issues };

  const conditions: ConditionName[] = [];
  if (conversionOutstanding) conditions.push("conversion_confirmation_outstanding");
  if (downgradeOutstanding) conditions.push("downgrade_confirmation_outstanding");
  return { ok: true, state, conditions };
}

// ---------------------------------------------------------------------------
// Validation entry points (specification Section 4)
// ---------------------------------------------------------------------------

/**
 * Parses and validates untrusted frontmatter. Returns every issue found, not
 * only the first. Does not mutate its input. The sequence rules run only when
 * every event, and the origin if present, is structurally valid, so a single
 * bad field does not produce a spray of derived issues; `state_mismatch` is
 * reported only when derivation succeeded.
 */
export function parseFlagRecord(input: unknown): FlagParseResult {
  const issues: Issues = [];
  if (isObj(input) === false) {
    return { valid: false, issues: [{ field: "frontmatter", reason: "invalid_type" }] };
  }
  const fm = input as Obj;

  if (hasKey(fm, "flag_id") && hasKey(fm, "project_id")) {
    issues.push({ field: "project_id", reason: "ambiguous_record" });
  }

  const flag_id = checkString(fm.flag_id, "flag_id", issues);
  const flag_project = checkString(fm.flag_project, "flag_project", issues);
  const flag_title = checkString(fm.flag_title, "flag_title", issues);
  const flag_state = checkEnum(fm.flag_state, FLAG_STATES, "flag_state", issues);

  const structureStart = issues.length;

  let origin: FlagOrigin | undefined;
  if (isAbsent(fm.flag_origin) === false) {
    origin = checkOrigin(fm.flag_origin, issues);
  }

  const events: FlagEvent[] = [];
  const rawEvents = fm.flag_events;
  if (isAbsent(rawEvents)) {
    issues.push({ field: "flag_events", reason: "missing" });
  } else if (Array.isArray(rawEvents) === false) {
    issues.push({ field: "flag_events", reason: "invalid_type" });
  } else if ((rawEvents as unknown[]).length === 0) {
    issues.push({ field: "flag_events", reason: "empty" });
  } else {
    (rawEvents as unknown[]).forEach((raw, index) => {
      const event = checkEvent(raw, index, issues);
      if (event !== undefined) events.push(event);
    });
  }

  if (issues.length === structureStart) {
    const derived = deriveFlagState(events, origin);
    if (derived.ok === false) {
      issues.push(...derived.issues);
    } else if (flag_state !== undefined && flag_state !== derived.state) {
      issues.push({ field: "flag_state", reason: "state_mismatch" });
    }
  }

  if (issues.length > 0) return { valid: false, issues };

  const record: FlagRecord = {
    flag_id: flag_id as string,
    flag_project: flag_project as string,
    flag_title: flag_title as string,
    flag_state: flag_state as FlagState,
    flag_events: events,
  };
  if (origin !== undefined) record.flag_origin = origin;
  return { valid: true, record };
}

export function validateFlagRecord(input: unknown): FlagValidationResult {
  const result = parseFlagRecord(input);
  return result.valid ? { valid: true, issues: [] } : { valid: false, issues: result.issues };
}

/** Builds the provider's view of a validated Flag. */
export function buildFlagView(record: FlagRecord, path: string): FlagView {
  const derived = deriveFlagState(record.flag_events, record.flag_origin);
  const first = record.flag_events[0];
  const view: FlagView = {
    flag_id: record.flag_id,
    project_id: record.flag_project,
    title: record.flag_title,
    state: derived.ok ? derived.state : record.flag_state,
    raisedAt: first.at,
    raisedBy: { actor: first.actor, source_kind: first.source_kind === "ai" ? "ai" : "human" },
    path,
    events: record.flag_events,
    conditions: derived.ok ? derived.conditions : [],
  };
  if (record.flag_origin !== undefined) view.origin = record.flag_origin;
  return view;
}

---
type: implementation-specification
phase: 4
work_package: "WP18 - Flags Provider"
status: Accepted (Kurt, 2026-12-10); D-6 amended (Kurt, 2026-12-12); runtime checks completed (Kurt, 2026-12-19); implemented (2026-12-20 and 2026-12-21). Accepted as a specification and implemented in src/data/flag-record.ts and src/integration/obsidian-flag-provider.ts with tests; not wired to any view and not exercised in live Obsidian.
date: 2026-12-10
decision_authority: Kurt
scope: The Flag record type and validator (host-independent data layer), the read-only Obsidian-backed Flags provider (integration layer) and their automated tests, implementing ACP-018. It does NOT cover any view or navigation, any write path, authorization enforcement, Project History integration, CC Search, Attention, a durable Blocker record, the Where Left Off provider (WP19) or Track B. See Section 0.
governs: new files only (Section 1); no existing source file changes
depends_on:
  - "CC_Working_Notes/CC - Flags Provider Specification Scope 2026-12-08.md (the boundary of this specification)"
  - docs/architecture/ACP-018 - Flags Durable Record and Read Boundary.md
  - docs/specifications/CC_Phase 4_WP14 and WP15 specifications (the provider pattern)
  - docs/specifications/CC_Phase 4_WP17 Project Workspace Specification.md, Section 5.1 (the consumer)
  - src/data/project-record.ts, src/integration/obsidian-project-record-provider.ts and their tests
relates_to: WP17 (consumes this provider); WP19 (independent)
---
# WP18 - Flags Provider

**Status: Accepted (Kurt, 2026-12-10)** after four drafting rounds, each independently reviewed by GPT against the repository. Kurt adopted all twelve rulings D-1 to D-12 as recommended (Section 9). Where this document and the scope note disagree, the scope note governs and this document is wrong. D-6 was amended by Kurt on 2026-12-12 after a runtime test showed that Obsidian's metadata cache cannot distinguish a malformed frontmatter block from a note with no frontmatter (Sections 5, 8 and 9). The runtime checks of Section 8 were completed on 2026-12-19, and Kurt ruled Option A on the one limit they found (the leading-blank-line limit of Section 5). References (D-n) are to those rulings.

## 0. Scope and readiness

This specification implements ACP-018. It adds a Flag record type with its own validator and a read-only provider that serves the Dashboard and the Workspace. It changes no existing file: `ProjectRecord`, `validateProjectRecord()`, `ObsidianProjectRecordProvider`, `getProjectRecords()`, `resolveProjectRecord()` and project discovery are untouched. ACP-018 is settled architecture and is not reopened here; a needed change would raise a new ACP.

**Architecture versus adapter.** The Flag data model and validator are host-independent and import nothing from Obsidian. The provider is an Obsidian adapter (it reads Markdown notes through `Vault` and `MetadataCache`), as `ObsidianProjectRecordProvider` is. Its required behavior is host-independent: it never reports an empty result, a Missing condition or a unique find unless it has established that the relevant source was completely readable (Section 5).

**Three kinds of check, kept apart.**
1. *Structure and sequence*: required fields, types, vocabulary, and whether each event is a legal step from the current state. The validator performs this.
2. *Categorical actor restrictions that ACP-018 itself states*: which source kinds may write which events (for example, an AI never accepts a Flag, never records a conversion determination or a Blocker, and writes nothing to an accepted Flag). The validator preserves these, because a record that contradicts the accepted ACP is not a valid Flag record (Section 3).
3. *Entitlement*: whether a particular human really is the owner, or whether a delegation was genuinely authorized by the owner. This is outside ACP-018 and outside this read-only provider. Neither the validator nor the provider performs it. A record that passes the first two checks is not thereby proved authorized.

**Readiness.** The runtime checks of Section 8 were completed on 2026-12-19, so the Obsidian behavior this specification relies on has been observed, not assumed (Section 8 records what was and was not observed). The rulings settle this specification; they do not themselves start implementation. Nothing here depends on Track B. The provider is not wired to any view in this work package; WP17 and later Dashboard work consume it. Verification is by automated tests (Section 7).

## 1. Files and layout (D-1)
New files only:
- `src/data/flag-record.ts`: the types, constants, `validateFlagRecord()` and `deriveFlagState()`. No Obsidian import.
- `src/integration/obsidian-flag-provider.ts`: `ObsidianFlagProvider`, constructed from `Vault`, `MetadataCache` and an injected project resolver.
- `tests/data/flag-record.test.ts` and `tests/integration/obsidian-flag-provider.test.ts`.

Exactly these four files, mirroring `project-record.ts` and `obsidian-project-record-provider.ts`.

## 2. The Flag record: frontmatter schema (D-2)
A Flag record is a Markdown note whose frontmatter carries these keys. ACP-018 calls its field names indicative and leaves the exact names to this specification; the scope note asks this specification to settle them. All Flag keys carry the prefix `flag_` so they cannot be confused with other notes' generic keys; the project-tie key is never `project_id`. (Ruling D-2a: the prefix is used, including `flag_state` for ACP-018's `state`.)

| Key | Type | Rule |
|---|---|---|
| `flag_id` | string | Required, non-empty, unique. The discovery key. |
| `flag_project` | string | Required, non-empty. The `project_id` of the project the Flag belongs to. |
| `flag_title` | string | Required, non-empty. A short statement of the concern. |
| `flag_state` | enum | Required. One of `proposed`, `active`, `dismissed`, `resolved`, `converted`. This is ACP-018's `state` field: the derived state (Section 3), stored so a person reading the note sees it; it must agree with the events. |
| `flag_origin` | object | Optional. Present only on a replacement Flag raised for a Blocker downgrade (ACP-018 D-6). Fields below. |
| `flag_events` | list of event objects | Required, non-empty. Append-only, in recorded order. |

Other frontmatter keys are ignored, not rejected (as WP14 maps only canonical fields). The note body is free text and is not read by the provider.

**`raised_at` is derived, not stored (D-2b).** The scope note lists `raised_at` among the schema items. This specification decides that no `raised_at` key exists: `raisedAt` is a property the data layer and provider return, taken solely from the `at` of the first (`raised`) event, so two timestamps can never disagree. The raising actor and source kind come from that event in the same way.

**`flag_origin` fields** (ACP-018 D-6: the replacement Flag records the Blocker entry being downgraded, by text and position, a link to the original Flag where the Blocker came from a converted Flag, and the reason):
- `kind`: required, the value `blocker_downgrade`.
- `blocker_text`: required, non-empty string.
- `blocker_position`: required, a non-negative integer, **zero-based**, the index in `ProjectRecord.blockers` as observed when the Flag was raised.
- `reason`: required, non-empty string.
- `blocker_source`: required, exactly one of `converted_flag` (the Blocker came from a Flag that was converted) or `not_from_flag` (it did not). The author must state which, so the link below can never be omitted by accident.
- `from_flag_id`: a non-empty string, the converted Flag the Blocker came from. **Required when `blocker_source` is `converted_flag`; not permitted when it is `not_from_flag`** (ACP-018 D-6: "where the Blocker came from a converted Flag, a link to that original Flag"). The validator checks that the statement and the link agree. It cannot check that the statement is true, and the provider does not check that the referenced Flag exists (Section 5, rule 10).

**Event object.** Fields: `at` (ISO timestamp, required), `actor` (non-empty string, required: who or what acted, naming the AI or Agent where known), `source_kind` (required: `human`, `ai`, `agent` or `external_system`, per ACP-018 D-3 and R749), `kind` (required, from the vocabulary below), `reason` (string, optional unless stated), and `refs` (list of non-empty strings, optional: related Flags, Decisions, Threads or Handovers, R748, R449). Per-kind required fields:
- `conversion_determined`: `determination` (non-empty string).
- `blocker_recorded` and `blocker_removed`: `blocker_text` (non-empty string) and `blocker_position` (non-negative integer, zero-based).
- `delegation_granted` and `delegation_revoked`: `delegated` (exactly one of `dismiss`, `resolve`, `reopen`), `to` (non-empty string, the named actor), `scope` (non-empty string) and `authority` (non-empty string). Conversion and acceptance are not delegable under ACP-018 D-4, so no `delegated` value names them.
- `investigated`, `evidence`, `recommendation`, `resolution_reported`: a non-empty `reason`.

**Event vocabulary** (ACP-018 D-3 in code form): `raised`, `accepted`, `investigated`, `evidence`, `recommendation`, `dismissed`, `resolution_reported`, `resolved`, `conversion_determined`, `blocker_recorded`, `blocker_removed`, `reopened`, `delegation_granted`, `delegation_revoked`.

**What `at` means.** `at` is when the event was recorded in the Flag, not when the underlying matter occurred; the `reason` text may describe earlier happenings. List order is authoritative and `at` must be non-decreasing along it (Section 3, `event_order`). A late-recorded event carries the time it was recorded.

**Editing note for Kurt.** A list of objects in frontmatter is edited in the source (YAML) view of a note, not in Obsidian's Properties panel. AI sessions that write Flags write YAML. The alternative, events kept in the note body, would need asynchronous file reads and a body parser and is not recommended.

## 3. State derivation and event rules (D-3, D-9, D-10, D-11)
`deriveFlagState(events, origin?)` is a pure function of the ordered events and, where the Flag carries one, its structurally valid `flag_origin` (the downgrade rules need it: `blocker_removed` is compared with it, and a Flag that carries one must have been raised by a human); events are authoritative. "Human" below means `source_kind: human`; "non-human" means `ai`, `agent` or `external_system`.

**Start.** The first event must be `raised`, and no later event may be `raised`. The `raised` event must come from a `human` or an `ai` source. A human-raised Flag starts `active`; an AI-raised Flag starts `proposed`. ACP-018 D-4 permits exactly these two ways to raise (the owner or an authorized participant to `active`, an AI to `proposed`). An `agent` or `external_system` `raised` event is Invalid (`source_kind_not_permitted`): the source-kind vocabulary of R749 lets those sources be represented in the record, but the ACP grants them no permission to create a Flag, and absence of a permission is not a permission (D-5). A Flag carrying `flag_origin` must be raised by a human (ACP-018 D-6: the owner raises the replacement Flag).

**Conditions.** Two conditions are derived from the events, not stored:
- *conversion confirmation outstanding*: after `conversion_determined` and before `blocker_recorded`.
- *downgrade confirmation outstanding*: on a Flag with `flag_origin`, from raising until `blocker_removed`.

**Event table.** An event outside its row is Invalid (`invalid_transition`, or `source_kind_not_permitted` / `delegation_not_recorded` as noted).

| Event | From state | Source | Effect |
|---|---|---|---|
| `accepted` | `proposed` | human only | to `active` |
| `dismissed` | `proposed`, `active`; no condition outstanding | human, or non-human with a recorded delegation of `dismiss` | to `dismissed` |
| `resolved` | `active`; no condition outstanding | human, or non-human with a recorded delegation of `resolve` | to `resolved` |
| `reopened` | `resolved`, `dismissed` | human, or non-human with a recorded delegation of `reopen` | to `active` |
| `investigated` | `active` | human only | none |
| `evidence`, `recommendation` | `proposed` (human or `ai`); `active` (human only) | as stated; `agent` and `external_system` may not write them | none |
| `resolution_reported` | `active` | human only | none (never changes state) |
| `conversion_determined` | `active`; no condition outstanding | human only | stays `active`; conversion condition begins |
| `blocker_recorded` | `active`; conversion condition outstanding | human only | to `converted`; condition clears |
| `blocker_removed` | `active`; downgrade condition outstanding; `blocker_text` and `blocker_position` equal the `flag_origin` values | human only | downgrade condition clears |
| `delegation_granted`, `delegation_revoked` | any | human only | none |

Consequences, each tested:
- A non-human source writes nothing to an accepted (`active` or later) Flag except a delegated `dismissed`, `resolved` or `reopened` (ACP-018 D-5). Where AI recommendations about an accepted Flag are held is an open edge that this work package leaves open; the Flag record has no place for them and the validator does not accept them.
- A non-human never accepts, determines a conversion, records or removes a Blocker (ACP-018 D-4, D-5, and ruling (a)).
- **AI, Agent and External System are different.** ACP-018 D-5 grants the Propose-level permissions (create a `proposed` Flag; add `evidence` and `recommendation` to a `proposed` Flag) to "an AI" only. It names no permission for an Agent or an External System, and D-4 names only an AI as raising to `proposed`. This specification therefore gives `agent` and `external_system` no write permission at all, other than a delegated `dismissed`, `resolved` or `reopened` under the delegation rule below (ACP-018 D-4 allows delegation to a named actor without restricting its kind). They cannot raise a Flag and cannot add `evidence` or `recommendation`. ACP-018 D-3 does list Agent and External System among the source kinds a record can name as its raiser, so the ACP is not explicit here; this is the conservative reading, and a record that conflicts with it is Invalid and visible in `unresolved`, never silently lost. Widening it needs Kurt's ruling or an ACP amendment, not a reading.
- **Delegation recorded.** A non-human `dismissed`, `resolved` or `reopened` is valid only if an earlier `delegation_granted` in the same list names that transition in `delegated`, names the event's `actor` in `to` (exact string match), and has not been followed by a `delegation_revoked` with the same `delegated` and `to`. The validator checks that the delegation is recorded; it does not interpret `scope` or `authority` and does not decide whether the grant was itself authorized (D-11). A `delegation_revoked` must match an outstanding grant.
- **Guards (D-10).** While either condition is outstanding, `dismissed`, `resolved` and a second `conversion_determined` are invalid, so a Flag in confirmation never leaves `active` and stays visible as ACP-018 D-6 requires. A second `blocker_recorded` or `blocker_removed` is invalid because its condition has already cleared. After `converted` the Flag is terminal: only `delegation_*` events may follow. ACP-018 defines no event that withdraws a conversion determination, so a determination recorded in error cannot be backed out inside the record; that is stated here as a consequence of the ACP, and any withdrawal event would need an ACP amendment.

**Order.** `at` must be non-decreasing along the list (`event_order`). The validator never repairs or reorders a sequence and never chooses between plausible readings. The sequence rules stop at the first event that breaks one: every issue found for that event is reported, and later events are not evaluated for sequence errors, because their state would rest on a sequence that is no longer trustworthy. An empty event list is Invalid (`empty`).

## 4. The validator (D-4)
`validateFlagRecord(frontmatter)` returns `{ valid: boolean; issues: FlagValidationIssue[] }`, every issue found and not only the first, without mutating its input, in the manner of `validateProjectRecord()` and without importing or changing it. The existing `ValidationIssue` is typed to `ProjectRecord` fields and is not reused; the Flag validator defines its own `FlagValidationIssue = { field: string; reason: ... }`, with `field` a path such as `flag_project` or `flag_events[2].kind`.

**Reason codes and when each applies.**
- `missing`: the key is absent, or its value is null or undefined.
- `empty`: a string that is blank after trimming, or an empty `flag_events` list.
- `invalid_type`: a value of the wrong type (including a non-integer or negative `blocker_position`, and a `flag_events` that is not a list).
- `invalid_enum_value`: a string not in the permitted set (`flag_state`, `source_kind`, `kind`, `delegated`, `flag_origin.kind`).
- `invalid_timestamp`: the `at` is not a non-empty string that parses as a date (the check in `project-record.ts`).
- `state_mismatch`: the stored `flag_state` differs from `deriveFlagState(events)`. The record is Invalid; neither value is preferred.
- `invalid_first_event`, `invalid_transition`, `event_order`: Section 3.
- `source_kind_not_permitted`: a source kind writes an event the table does not permit it (including an `agent` or `external_system` writing `evidence` or `recommendation`), or writes to an accepted Flag outside a delegation.
- `delegation_not_recorded`: Section 3.
- `origin_mismatch`: `blocker_removed` values differ from `flag_origin`, or `blocker_removed` occurs on a Flag with no `flag_origin`; or `flag_origin.blocker_source` and `from_flag_id` disagree (a link absent when `converted_flag`, or present when `not_from_flag`).
- `ambiguous_record`: the frontmatter carries both `flag_id` and `project_id`. The existing project provider, which discovers any note containing `project_id` and cannot be changed, will treat such a note as a `ProjectRecord` candidate. The Flag side rejects it as Invalid and reports it (Section 5), so the note is not silently lost on either side. (D-4)

**Cascade control.** The sequence rules of Section 3 run only when every event, and any present `flag_origin`, is structurally valid. If any event, or the `flag_origin`, fails structure (missing or mistyped fields, unknown vocabulary, bad timestamp), the validator reports the structural issues and does not attempt state derivation, so one bad field does not produce a spray of derived issues. `state_mismatch` is reported only when derivation succeeded.

**Structure and categorical rules, not entitlement.** The validator checks delegation events for their required fields, enforces the source-kind restrictions of Section 3, and checks that a non-human delegated transition has a recorded delegation. It does not decide whether any actor was entitled to act, whether the person recorded as human is the owner, or whether a delegation was authorized (Section 0, kind 3).

## 5. The provider (D-6)
`ObsidianFlagProvider(vault, metadataCache, resolveProject)` where `resolveProject: (project_id: string) => ResolutionResult` is the existing `ObsidianProjectRecordProvider.resolveProjectRecord` (the existing type; nothing about it changes). Read-only: no write, no mutation of any discovered object, and no cache or memory of a previous call; every call re-reads the vault (the WP14 and WP15 rules). All three methods are asynchronous, because detecting a malformed frontmatter block requires raw file reads (D-6 amendment). Within a single call the provider may remember the resolution of each distinct project id it has already asked about, because `resolveProjectRecord` re-scans the vault on each call; that memory is discarded when the call returns.

**Discovery.** A Flag candidate is a Markdown file whose cached frontmatter contains the `flag_id` key, wherever it sits; there is no folder convention.

When cached frontmatter is absent, the provider uses the cached section metadata to identify possible malformed leading frontmatter. A raw file read is required only when the cache has no `frontmatter` and either:
- a `yaml` section begins at line zero (`position.start.line` equal to 0, the lines being 0-based); or
- the first section is a `thematicBreak` beginning at line zero.

For such a suspect file the provider reads the raw text with `vault.cachedRead()` and examines the leading frontmatter region. An initial UTF-8 BOM is ignored for delimiter detection, and both LF and CRLF line endings are supported. The raw text must begin with an opening `---` delimiter; if it does not, the file is not treated as having frontmatter, so an ordinary horizontal rule is not frontmatter. The region runs from the opening delimiter to the closing `---` delimiter, or to the end of the file if there is none.

The lexical check looks for a top-level `flag_id` key (a line that begins with `flag_id:`, allowing optional single or double quotes around the key). It does not parse, repair or infer a YAML record; `flag_id` in the note body, in nested YAML or in a comment is not a top-level key. If the key is found while the cached frontmatter does not expose it, the file is reported as `unparsed_frontmatter` and the scan is incomplete; the file is not treated as a validated candidate. If the raw frontmatter region contains no top-level `flag_id` key, the file is not a Flag candidate. A file whose cache has neither section signal is not raw-read and is not a Flag candidate. A `yaml` section or `thematicBreak` that begins after line zero does not trigger a raw read.

**Limit of the Obsidian adapter (ruling of 2026-12-19, Option A).** Frontmatter is recognized only where Obsidian recognizes it: the opening `---` must be on the first line of the note. A note whose opening `---` is preceded by anything, including a blank line, is not frontmatter in Obsidian (the observed shape is a `thematicBreak` at line 1 or later and no `yaml` section), so it is not a Flag candidate and is not reported. This is a limit of the adapter, not of the Flag record: another host would follow its own parsing rules, and the host-independent layer is unchanged. The existing project provider behaves the same way.

For an unclosed leading `---` delimiter the region extends to the end of the file, so a top-level-looking `flag_id:` line later in the note may produce a conservative false positive. This is intended: an unreadable-source warning is preferable to silently treating a possible Flag as absent.

A raw read that fails is reported as `raw_read_failed` and makes the scan incomplete, because the provider cannot establish whether that file holds a Flag record. A file whose cache exposes `flag_id` is processed normally and is not raw-read.

A note without `flag_id` is not a candidate, including a template; a note that contains `flag_id` is a candidate even if it sits in a templates folder. Duplicates are excluded before validation, by `String(flag_id)`, as WP15 does for projects: every candidate sharing a `flag_id` is reported `duplicate` with all its paths and appears in no view.

**Completeness.** The existing provider skips a file whose `metadataCache.getFileCache(file)` returns null. This provider must not: a file it cannot inspect might be a Flag record. A scan is **complete** only if every Markdown file listed by the vault was inspected under the discovery rules above. Otherwise the result is `complete: false` with one reason per cause:
- `no_metadata_cache` (with the path): `getFileCache` returned null (the Obsidian typing is `CachedMetadata | null`; null means no cache, for example the file is not yet indexed).
- `unparsed_frontmatter` (with the path): the cache has no `frontmatter`, its section metadata indicates possible malformed leading frontmatter, and the raw text holds a top-level `flag_id` key in that region. The record cannot be validated.
- `metadata_read_failed` (with the path): `getFileCache` threw for that file.
- `raw_read_failed` (with the path): a required raw read of a suspect file failed.
- `vault_unavailable`: listing the vault's Markdown files threw.
- `permission_unavailable`: reserved. No permission mechanism exists in this work package, so it is never produced; when one exists it reports through this same outcome (ACP-018 D-7).

A file with a cache and no frontmatter, and without either section signal, is inspected and is simply not a Flag. A suspect file is not inspected until its raw read has succeeded. `complete: true` means every Markdown file was inspected under these rules, not that every Flag found was valid: a readable but invalid record is an `invalid` unresolved record and does not by itself make a scan incomplete. When the scan is complete, no file was skipped for want of a cache or a required raw read, so the unchanged project provider's skip behavior cannot have hidden a project from `resolveProject` during that call, apart from a vault change between the two reads.

**Methods and result types.** The types describe records that `validateFlagRecord()` has accepted; frontmatter is untrusted input until it has. Type and field names are indicative; the shapes and distinctions are binding, and an implementation must not need to invent any of them.
```ts
type ConditionName = "conversion_confirmation_outstanding" | "downgrade_confirmation_outstanding";
type SourceKind = "human" | "ai" | "agent" | "external_system";

type FlagEventKind =
  | "raised" | "accepted" | "investigated" | "evidence" | "recommendation" | "dismissed"
  | "resolution_reported" | "resolved" | "conversion_determined" | "blocker_recorded"
  | "blocker_removed" | "reopened" | "delegation_granted" | "delegation_revoked";

interface FlagEventBase { at: string; actor: string; source_kind: SourceKind; refs?: string[] }
type DelegableTransition = "dismiss" | "resolve" | "reopen";

type FlagEvent =                 // as validated, in recorded order; the fields of Section 2
  | (FlagEventBase & { kind: "raised" | "accepted" | "dismissed" | "resolved" | "reopened"; reason?: string })
  | (FlagEventBase & { kind: "investigated" | "evidence" | "recommendation" | "resolution_reported"; reason: string })
  | (FlagEventBase & { kind: "conversion_determined"; determination: string; reason?: string })
  | (FlagEventBase & { kind: "blocker_recorded" | "blocker_removed";
                       blocker_text: string; blocker_position: number; reason?: string })
  | (FlagEventBase & { kind: "delegation_granted" | "delegation_revoked";
                       delegated: DelegableTransition; to: string; scope: string; authority: string;
                       reason?: string });

interface FlagOriginBase {
  kind: "blocker_downgrade"; blocker_text: string; blocker_position: number; reason: string;
}
type FlagOrigin =
  | (FlagOriginBase & { blocker_source: "converted_flag"; from_flag_id: string })
  | (FlagOriginBase & { blocker_source: "not_from_flag"; from_flag_id?: never });

interface FlagView {
  flag_id: string; project_id: string; title: string;
  state: "proposed" | "active" | "dismissed" | "resolved" | "converted";
  raisedAt: string; raisedBy: { actor: string; source_kind: "human" | "ai" };   // only these two may raise
  path: string; events: FlagEvent[]; origin?: FlagOrigin; conditions: ConditionName[];
}
type FlagIssueReason =           // exactly the codes of Section 4
  | "missing" | "empty" | "invalid_type" | "invalid_enum_value" | "invalid_timestamp"
  | "state_mismatch" | "invalid_first_event" | "invalid_transition" | "event_order"
  | "source_kind_not_permitted" | "delegation_not_recorded" | "origin_mismatch"
  | "ambiguous_record";
interface FlagValidationIssue { field: string; reason: FlagIssueReason }

interface UnreadableReason {
  reason: "no_metadata_cache" | "unparsed_frontmatter" | "metadata_read_failed"
        | "raw_read_failed" | "vault_unavailable" | "permission_unavailable";
  path?: string;        // present for the first four, absent for the last two
}

type UnresolvedFlagRecord =
  | { condition: "invalid"; path: string; issues: FlagValidationIssue[]; project_id?: string }
  | { condition: "duplicate"; flag_id: string; paths: string[]; project_id?: string }
  | { condition: "project_unresolved"; flag_id: string; path: string; project_id: string;
      project: ResolutionResult };
  // project_id on "invalid" and "duplicate": the raw flag_project string. Present only where it
  // is a readable non-empty string, and, for "duplicate", only where every record in the group
  // carries the same value. Absent means the record is unattributed.

interface ProjectFlagsData {
  project: ResolutionResult;              // the existing type, for the requested project id
  active: FlagView[]; closed?: FlagView[];   // closed present only when includeClosed is true
  unresolved: UnresolvedFlagRecord[];     // records whose readable project_id equals the request
  unattributedCount: number;
}
type ProjectFlagsResult =
  | ({ complete: true } & ProjectFlagsData)
  | { complete: false; reasons: UnreadableReason[]; partial: ProjectFlagsData };

interface FlagReportData { flags: FlagView[]; unresolved: UnresolvedFlagRecord[] }
type FlagReportResult =
  | ({ complete: true } & FlagReportData)
  | { complete: false; reasons: UnreadableReason[]; partial: FlagReportData };

type UnconfirmedFlagCandidate =
  | { path: string; status: "valid"; flag: FlagView }
  | { path: string; status: "invalid"; issues: FlagValidationIssue[] };

type FlagLookupResult =
  | { condition: "found"; flag: FlagView; project: ResolutionResult }              // tie resolved
  | { condition: "project_unresolved"; flag: FlagView; project: ResolutionResult } // tie did not
  | { condition: "missing" }
  | { condition: "invalid"; path: string; issues: FlagValidationIssue[] }
  | { condition: "duplicate"; paths: string[] }
  | { condition: "unreadable"; reasons: UnreadableReason[]; candidates: UnconfirmedFlagCandidate[] };

getFlagsForProject(project_id: string, options?: { includeClosed?: boolean }): Promise<ProjectFlagsResult>
getFlagReport(): Promise<FlagReportResult>      // whole vault, all projects, all states
resolveFlag(flag_id: string): Promise<FlagLookupResult>
```
**Counting `unattributedCount`.** The unit is one `UnresolvedFlagRecord`: an invalid file counts once, and a duplicate group counts once however many files it has. A record is *unattributed* when its `project_id` is absent (no readable tie, or a duplicate group whose members carry different ties). `unattributedCount` is the number of unattributed records in the vault, whatever project was requested. A duplicate group whose members all carry the same readable tie is attributed to that project and is listed in its `unresolved`, not counted. On an incomplete scan every figure in `partial`, `unattributedCount` included, is a lower bound over what was inspected and is not established.

**What `unreadable` carries from `resolveFlag`.** After an incomplete scan, `candidates` lists every successfully parsed, inspected file whose `String(flag_id)` equals the requested id, in path order: one entry for a single candidate, several where uniqueness cannot be established, and an empty list where none was found yet (which still does not mean Missing). A possible Flag identified only through raw, unparsed frontmatter is represented by its `unparsed_frontmatter` reason and path; it is not in `candidates`, because its record and identifier have not been validated. A candidate is `valid` (with its `FlagView`) or `invalid` (with its issues; an ambiguous record is `invalid`). Nothing about project ties is evaluated or reported in this result, because it would be built on an unconfirmed set. `found`, `missing`, `invalid`, `duplicate` and `project_unresolved` are returned only after a complete scan.

**Rules.**
1. `active` holds Flags whose derived state is `proposed` or `active`; `closed` (on request) holds `dismissed`, `resolved` and `converted`. A Flag in conversion or downgrade confirmation is always `active` (Section 3) and carries its condition.
2. **Missing** is produced only by `resolveFlag`, and only after a complete scan found no candidate with that `flag_id`. A complete scan with no `proposed` or `active` Flag is an empty `active` view, not Missing.
3. **Incomplete means unconfirmed, everywhere.** `complete: false` makes nothing established: not emptiness, not Missing, not uniqueness (an uninspected file might hold a second record with the same `flag_id`), not the completeness of any list. A consumer must treat it as an unreadable source and never present `partial` as the full set or its emptiness as "no Flags". `partial` exists so a view may show what was found, with a warning. `resolveFlag` on an incomplete scan returns `unreadable`, never `missing`, `found` or `duplicate`.
4. **Ties.** For each valid, unique Flag, `resolveProject(flag_project)` is called. A Flag whose project is missing, invalid or duplicate is `project_unresolved`, never silently dropped and never shown under another project. `getFlagsForProject(P)` lists in `active` or `closed` only valid Flags whose project resolves to P. Its `unresolved` lists the records whose readable `flag_project` equals P, including `project_unresolved` Flags when P itself does not resolve. Records whose project cannot be determined (an unreadable or missing tie, or a duplicate whose records disagree) are in no project's list; `unattributedCount` counts them so a consumer cannot present a clean slate, and `getFlagReport()` lists them in full. (D-6)
5. **`getFlagReport()`** exists because a Flag whose project resolves nowhere would otherwise appear in no project's view. It is a whole-vault diagnostic: every valid, unique, project-resolved Flag in `flags` (all states, ordered as in rule 6) and every unresolved record in `unresolved`. It is a read capability like the others, grants no access, and is not a navigation or presentation concept.
6. **Ordering.** `active` and `closed` and `flags` are ordered by `raisedAt` ascending (oldest first, so a long-deferred Flag is not buried, R114, R120), with `flag_id` lexicographic as the tie-break. `unresolved` is ordered by path (a duplicate by its first path).
7. A note with `ambiguous_record` is `invalid`, listed in `unresolved`, and not a Flag view.
8. Presentation, labels and wording belong to the consumers (WP17 Section 5.1). No view, navigation or `NavigationState` change.
9. **No entitlement judgment.** Each event's actor and source kind are returned in `events` so a consumer can show who did what; the provider does not decide whether an actor was entitled (Section 0).
10. **References are not resolved by a scan.** `refs`, `flag_origin.from_flag_id` and other links are returned as recorded; whether `from_flag_id` names an existing, converted Flag is not checked. ACP-018 D-2 limits Missing to a named lookup, so a consumer that follows a link calls `resolveFlag`.

## 6. What this specification does not change
`ProjectRecord`; `validateProjectRecord()`; `ValidationIssue` as it applies to project records; `ObsidianProjectRecordProvider` and its methods; project discovery; navigation; any view. A canonical Flag record is not a `ProjectRecord` candidate because it has no `project_id` key.

## 7. Acceptance tests
Test doubles follow the existing convention (no mocking library): a fake vault with `getMarkdownFiles()` and an asynchronous `cachedRead()`, and a fake metadata cache that can model `sections` with positions. **The existing fake collapses "no cache" and "no frontmatter" into one case; the new doubles must model them separately** (a file may return `null`, or a cache with `frontmatter` undefined, or a cache with `frontmatter`, or a cache with section metadata only, or throw). The provider tests are asynchronous.

**Data layer (`flag-record.test.ts`)**
1. A valid Flag record validates for each starting path: human-raised (`active`) and AI-raised (`proposed`).
2. Each issue reason is produced and reports its field path, including the `missing` versus `empty` distinction and a negative or fractional `blocker_position`.
3. `deriveFlagState`: every transition of the Section 3 table, each invalid transition, `converted` reached only by `blocker_recorded` after `conversion_determined`, and both conditions.
4. A stored `flag_state` that disagrees with the events is Invalid and neither value is preferred; with a structurally invalid event, no `state_mismatch` is reported.
5. **Source kinds.** For each of `ai`, `agent` and `external_system` separately: `accepted`, `conversion_determined`, `blocker_recorded`, `blocker_removed`, `investigated`, `resolution_reported` and `delegation_granted` are each Invalid. `evidence` and `recommendation` on a `proposed` Flag are valid from `ai` and Invalid from `agent` and `external_system`; on an `active` Flag they are Invalid from all three. The AI cases in detail: an AI `accepted`; an AI `conversion_determined`; an AI `blocker_recorded`; an AI `evidence` or `recommendation` on an `active` Flag; an AI `investigated`; an AI `resolution_reported`; an AI `delegation_granted`: each is Invalid. An AI `evidence` on a `proposed` Flag is valid.
6. **Delegation.** A non-human `dismissed`, `resolved` or `reopened` is valid only with a recorded, unrevoked grant naming that transition and that actor; invalid with none, with the wrong transition, the wrong actor, or after revocation. A `delegated` value of conversion or acceptance is Invalid. A delegation event missing `to`, `scope` or `authority` is Invalid. A well-formed grant is valid whatever the actor string (no entitlement check).
7. **Raising.** A `human`-raised Flag derives `active` and an `ai`-raised Flag derives `proposed`. A `raised` event from `agent` or from `external_system` is Invalid (`source_kind_not_permitted`), tested separately for each. A `flag_origin` Flag raised by `ai` is Invalid.
8. **Guards.** With conversion confirmation outstanding: `dismissed`, `resolved` and a second `conversion_determined` are Invalid, and a Flag that never records the Blocker stays `active` with its condition. With downgrade confirmation outstanding: likewise. A second `blocker_recorded` and a second `blocker_removed` are Invalid. After `converted`, only delegation events are valid.
9. **Downgrade origin.** A `flag_origin` missing `reason`, `blocker_text` or `blocker_position` is Invalid; a `flag_origin` Flag not raised by a human is Invalid; `blocker_removed` with text or position differing from the origin, or on a Flag with no origin, is Invalid (`origin_mismatch`); `blocker_source` missing or not one of its two values is Invalid; `converted_flag` without `from_flag_id` is Invalid; `not_from_flag` with `from_flag_id` is Invalid; each consistent pair is valid.
10. `at` decreasing along the list is Invalid (`event_order`); equal timestamps are valid.
11. The validator does not mutate its input and returns all issues; the data layer imports nothing from Obsidian.

**Provider (`obsidian-flag-provider.test.ts`)**
12. Discovery by `flag_id` only: a Flag in any folder, including a templates folder, is found; a note without `flag_id` is not, including a template.
13. **Isolation.** A canonical Flag record is not returned by the real `ObsidianProjectRecordProvider.getProjectRecords()` and not resolved by `resolveProjectRecord`; a canonical `ProjectRecord` note (with `project_id`, no `flag_id`) is not a Flag. A note carrying both keys is reported by the Flag provider as `ambiguous_record` and is a `ProjectRecord` candidate for the existing provider (the test states this real behavior, and does not claim that provider ignores `project_id`).
14. Duplicates by `flag_id` are excluded before validation and reported with all paths, including a valid record colliding with an invalid one.
15. **Completeness.** With every file inspected and no `proposed` or `active` Flag, the result is `complete: true` with an empty `active`. A null cache, an unparsed frontmatter block (tests 22 and 23), a `getFileCache` that throws, a raw read that rejects, and a vault listing that throws each yield `complete: false` with the matching reason and never an empty `complete: true`. A file with a cache and no frontmatter, and no suspect section signal, does not make the scan incomplete.
16. **Named lookup.** An unknown `flag_id` on a complete scan is `missing`. On an incomplete scan the same lookup is `unreadable`, not `missing`; a lookup that finds one record on an incomplete scan is `unreadable` with that record in `candidates`, not `found`. With several same-id candidates on an incomplete scan, all appear in `candidates` and none is returned as `duplicate`; with an invalid candidate on an incomplete scan it appears as `status: "invalid"`; no project tie is evaluated in an `unreadable` result; a possible Flag found only through unparsed frontmatter appears in `reasons` with its path and not in `candidates`. A project scan never reports Missing. A Flag whose project does not resolve is `project_unresolved` from `resolveFlag`.
17. **Ties.** A Flag tied to a missing, invalid or duplicate project is `project_unresolved` and in no project's `active` or `closed`; `getFlagsForProject(P)` lists only Flags whose project resolves to P and lists P's unresolved records; `unattributedCount` counts one per unattributed record (an invalid file once; a duplicate group once, and attributed, not counted, when all its members share one readable tie; unattributed when their ties differ); on an incomplete scan the `partial` figures are lower bounds; orphan ties and untied records appear in `getFlagReport()`.
18. Active and closed views: `proposed` and `active` in `active`; the other states only with `includeClosed`; a Flag in confirmation stays in `active` and carries its condition.
19. Ordering: by `raisedAt` ascending with `flag_id` as the tie-break, regardless of input order.
20. Read-only and fresh: no mutation of discovered objects; a changed vault state, including a changed raw file, is reflected on the next call; the per-call project memory does not survive between calls.
21. Events and actors are returned for each Flag and no entitlement is judged.

22. **Suspect-file trigger.** A raw read happens only when the cache has no `frontmatter` and either a `yaml` section or the first section, a `thematicBreak`, begins at line zero. Tested: valid cached frontmatter with `flag_id` (no raw read, normal validation); valid cached frontmatter without `flag_id` (no raw read, not a Flag); no frontmatter and no sections (complete, not a Flag); a `yaml` section or `thematicBreak` beginning after line zero (no raw read); a `yaml` section at line zero (raw read); a first `thematicBreak` at line zero (raw read); a leading `thematicBreak` whose raw text is not a frontmatter delimiter (not treated as frontmatter); a note whose opening `---` follows a blank line or other text (a `thematicBreak` at line 1 or later, no `yaml` section): no raw read, not a Flag candidate, scan still complete. Recognized cached Flag records incur no raw read.
23. **Malformed frontmatter.** Closed but malformed frontmatter containing a top-level `flag_id` yields `complete: false` with `unparsed_frontmatter` and the path; closed but malformed frontmatter without `flag_id` is not a Flag and does not make the scan incomplete; an unclosed leading `---` with a top-level `flag_id` later in the file yields `unparsed_frontmatter` (the accepted conservative false positive); a quoted `flag_id` key is recognized; `flag_id` in the note body, in nested YAML or in a comment is not; CRLF and an initial UTF-8 BOM are handled; a named lookup while such a file exists returns `unreadable`, never `missing`.
24. **Failed reads.** A raw read that rejects yields `complete: false` with `raw_read_failed`; a null cache yields `no_metadata_cache`; a `getFileCache` that throws yields `metadata_read_failed`; none is read as an empty source.

**Whole project**
25. `tsc --noEmit` is clean, the build succeeds, and the existing 199 tests still pass unchanged.

## 8. Runtime findings and checks

**Disproved.** The assumption that an unparseable frontmatter block exposes `frontmatterPosition` without `frontmatter` was tested in a throwaway Obsidian vault on 2026-12-12 and does not hold. Five malformed notes (an unclosed list, an unterminated quoted value, bad indentation, a malformed field before `flag_id`, and a missing closing delimiter) each returned neither `frontmatter` nor `frontmatterPosition` from `getFileCache()`. The cache never returned partial frontmatter for them.

**Observed signals.** The closed but malformed notes exposed a `yaml` section. The note with no closing delimiter exposed a first section of type `thematicBreak` and no `yaml` section. A note with no frontmatter exposed neither. Valid frontmatter exposed `frontmatter`, `frontmatterPosition` and a `yaml` section. The provider uses these signals, as defined in Section 5, to choose the files it raw-reads. This is a rule drawn from the tested runtime, not a guarantee that every conceivable parser failure is detectable.

**Confirmed.** A just-created file returned null from `getFileCache()` and had a cache a moment later, so the `no_metadata_cache` path is real.

**Checks completed (Kurt, 2026-12-19).** Eight notes in a throwaway vault: closed but malformed frontmatter, an unclosed block, valid frontmatter, a plain note, a blank line before the opening delimiter (valid and malformed), frontmatter after other text, and a malformed block with Windows line endings.
1. **Section positions: confirmed.** `position.start.line` is 0-based. A frontmatter block, valid or closed but malformed, appears as a `yaml` section at line 0; an unclosed leading block appears as a `thematicBreak` at line 0.
2. **Raw reads: confirmed, with one gap.** `vault.cachedRead()` returned the raw text of the malformed notes, including the broken frontmatter, and Windows line endings arrived intact. A rejected read could not be provoked in Obsidian: reading a just-deleted file was served from cache without error. `raw_read_failed` is therefore covered by the Section 7 tests with a fake that rejects, not by a runtime check. A UTF-8 byte-order mark was not tested in Obsidian; the lexical rule for it is covered by the Section 7 tests.
3. **Leading blank lines: observed, and ruled (Option A).** With a blank line before the opening delimiter, Obsidian does not treat the block as frontmatter, valid or malformed: there is no `yaml` section and the delimiter appears as a `thematicBreak` at line 1. Such a note is not a Flag candidate and is not reported (the limit stated in Section 5). The same holds for a block that follows other text.

The tests of Section 7 cover the lexical rules (CRLF, BOM, quoting, nesting) with test doubles; the checks above confirmed the real Obsidian behavior those doubles assume. No view consumes the provider in this work package, so nothing else can be checked at runtime.

## 9. Rulings

Kurt adopted all twelve rulings, exactly as recommended, on 2026-12-10, with no exceptions. On 2026-12-12 Kurt adopted, without exceptions, the amendment to D-6 recorded below.

| ID | Ruling |
|---|---|
| D-1 | The four-file layout of Section 1. |
| D-2 | The schema of Section 2: event object, vocabulary, events as a YAML list in frontmatter. **D-2a:** the `flag_` key prefix is used, including `flag_state` for ACP-018's `state`. **D-2b:** `raised_at` is derived from the first event and is not stored. |
| D-3 | `flag_state` is stored and validated against the events; events are authoritative. |
| D-4 | A note carrying both `flag_id` and `project_id` is Invalid on the Flag side (`ambiguous_record`). |
| D-5 | Raising: a human to `active`, an AI to `proposed`, no other source. `evidence` and `recommendation`: a human on a `proposed` or `active` Flag; an AI on a `proposed` Flag only; an Agent or External System never. An Agent or External System source writes nothing except a delegated `dismissed`, `resolved` or `reopened` under D-11; its `raised` event is Invalid. ACP-018 D-3 lists those source kinds as nameable raisers but D-4 and D-5 grant them no permission, so this is the conservative reading. |
| D-6 | The provider shape of Section 5: three methods; `getFlagReport()` as the whole-vault diagnostic; `complete: false` with `partial`; `unreadable` from the named lookup; `unattributedCount`; `permission_unavailable` reserved. **Amendment (2026-12-12):** the three methods and their result semantics are unchanged, but each now returns a `Promise` of its result, because detecting a malformed frontmatter block requires raw file reads. Raw reads are limited to the trigger of Section 5 (no cached frontmatter, and a `yaml` section or a first `thematicBreak` beginning at line zero). `raw_read_failed` is added to the unreadable reasons. The incomplete, partial and named-lookup rules remain in force. |
| D-7 | Oldest-first ordering with the `flag_id` tie-break. |
| D-8 | Event list order is authoritative; `at` is the time of recording and must be non-decreasing. |
| D-9 | No entitlement enforcement, but ACP-018's categorical source-kind restrictions are enforced by the validator (Section 0, Section 3). |
| D-10 | Transition guards: while conversion or downgrade confirmation is outstanding, `dismissed`, `resolved` and a repeat determination are invalid, so the Flag stays `active` and visible (the literal reading of ACP-018 D-6). Consequence: ACP-018 has no event to withdraw a determination, so one recorded in error cannot be backed out in the record without an ACP amendment. |
| D-11 | Delegation events are human-only; a non-human `dismissed`, `resolved` or `reopened` requires a recorded, unrevoked delegation for that transition and actor. The record is checked, not the entitlement. ACP-018 does not say in terms who may record a delegation; this follows from owner authority (D-4) and the rule that a delegation is itself recorded. |
| D-12 | Downgrade origin: `reason` required; `blocker_removed` must match the origin's text and position; `blocker_position` zero-based; `blocker_source` (`converted_flag` or `not_from_flag`) required, with `from_flag_id` required exactly when it is `converted_flag`. The validator checks consistency, not truth. |

**Runtime checks.** Completed on 2026-12-19 (Section 8). Kurt ruled Option A on the leading-blank-line limit: the Obsidian adapter recognizes frontmatter only where Obsidian does. D-1 to D-5 and D-7 to D-12 are unchanged, and no amendment to WP17 or to the approved scope note is needed.

## 10. Notes (non-binding)
- Example Flag note frontmatter (illustrative):
```
flag_id: flag-0001
flag_project: proj-0001
flag_title: Parent-meeting workflow scope is unclear
flag_state: active
flag_events:
  - at: 2026-12-09T09:00:00Z
    actor: Kurt
    source_kind: human
    kind: raised
    reason: Scope of the parent-meeting workflow has not been defined
```
- After acceptance and implementation the Documentation Synchronization Protocol applies: Master Implementation Index, File Index, SESSION_START where affected, the Portfolio Map and the Matrix reference check.
- WP19 (Where Left Off) is independent and follows the same pattern.

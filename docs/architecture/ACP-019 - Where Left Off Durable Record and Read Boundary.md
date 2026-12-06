# ACP-019

## Title
Where Left Off: Durable Record, Source and Read Boundary

## Status
**Accepted (Kurt, 2026-12-06).** Drafted against the approved Where Left Off Requirements Inventory, independently reviewed by GPT across two revisions, and accepted by Kurt with all recommended rulings on D-1 to D-9 adopted (Section "Acceptance").

## Date
2026-12-06

## Decision authority
Kurt

## Scope
The source, record form and read boundary of Where Left Off, so that the Dashboard (R766) and the Project Workspace (R309, R323) can present it. It does not change `ProjectRecord`, `resolveProjectRecord()` or navigation, does not specify presentation, and does not define the Handover record type, an AI-generated re-entry briefing, or a project-wide History.

## Depends on
- `CC_Working_Notes/CC - Flags and Where Left Off Source Evidence and Decision Scope 2026-12-02.md` (the questions W-Q1 to W-Q5)
- `CC_Working_Notes/CC - Where Left Off Requirements Inventory 2026-12-02.md` (the approved requirements baseline; the R-numbers below are its)
- ACP-018 (the Flags record, source and read boundary, accepted 2026-12-05; this ACP follows its pattern where the requirements are the same)
- Phase 3 Architecture Record Section A (data ownership: Workspace-layer content is addressed by reference and never embedded in the Project Record)
- ACP-014, ACP-015, ACP-016, WP14 and WP15 (provider pattern)
- Ruling 2B (Where Left Off is not a `ProjectRecord` field; the frozen schema and ownership boundaries are not changed)

## Authority
Kurt's direction of 2026-12-02: Flags and Where Left Off each get their own ACP, drafted against an approved requirements inventory.

## Purpose
No accepted source for Where Left Off existed (evidence note, Section 4.2). The Dashboard and the Workspace could not present it, and R309, R323 and R766 could not be met, until a source was decided. This ACP decides it, within the constraints below.

## Constraints that shaped the decision
1. **No `ProjectRecord` field and no competing copy** (ruling 2B, Phase 3 Section A, R312, R315).
2. **Collision with candidate discovery.** As ACP-018 established, `ObsidianProjectRecordProvider.discoverCandidates()` treats any note whose frontmatter contains the `project_id` key as a `ProjectRecord` candidate. A Where Left Off record must not use a `project_id` key for its project tie, and its discovery must not depend on `project_id`.
3. **Persistent Project State is the primary re-entry mechanism; Handovers and Threads support it** (R383, R385, R413; Document C, Category 28). Where Left Off must not depend on a Handover record type existing first.
4. **CC works without AI** (R376, R377): a human-authored path to Where Left Off must exist.
5. **No manufactured content.** Where Left Off is recorded, not derived from `last_updated`, `next_action`, the AI Progress Estimate or any other field (WP16 Section 2.4 rule 1 applies to the Dashboard's `ProjectRecord`-backed section; this ACP adopts the same position for the recorded source, so that re-entry is not built on invented content, R773, R770).
6. **Distinct from adjacent concepts.** Where Left Off is not Next Action, not a Task, not the user-maintained progress, not the AI estimate and not authoritative status (R108, R483, R484, R665; ACP-015 Section 4).
7. **Deferred capabilities stay deferred.** The AI-generated re-entry briefing (R769, R770), adaptive re-entry depth (R768) and handover-chain features are accepted direction with implementation deferred in Document B; this ACP designs a recorded-facts source only and leaves room for a briefing to build on it later.
8. **Storage independence** (R367, R368, R538, R669): a vault-backed provider in the integration layer is the concrete reader; the data model does not make Obsidian the permanent dependency.

## Decision

### Record form and location (D-1)
**Decision.** Each recorded Where Left Off is its own durable record: one Markdown note per entry in the vault, its frontmatter checked by a schema and validator of its own (neither `validateProjectRecord()` nor the `ProjectRecord` schema is reused or changed), its body free text. Entries form an append-only series per project. A record is discovered by the presence of a `leftoff_id` key (name indicative), by no folder convention, and is owned by the Workspace layer, addressed by reference to its project, never embedded in the `ProjectRecord`.

Considered: (a) one note per entry, adopted: it keeps history (R182 to R184), gives each entry attribution and provenance (R387, R749), and needs no new "Project State" artifact; (b) a single overwritten Where Left Off field in a per-project state note: rejected, because overwriting loses the "what changed" history that R766 asks the Dashboard to answer and the Matrix defines no Project State artifact; (c) a field on `ProjectRecord`: ruled out by ruling 2B and R315; (d) a view derived from History events (R360, R387, R598): rejected for now, because no History design exists and the content would be derived, not recorded (Constraint 5); (e) a pointer to a Handover record: rejected, because no Handover record type exists and Constraint 3 forbids the dependency.

R535 names Handovers but not Where Left Off among the durable records, and R659's object list is not to be frozen as an implementation schema. This ACP therefore adds Where Left Off as a durable record type by decision and does not claim an existing accepted object type.

### Identity and the tie to a project (D-2)
An entry carries a `leftoff_id` (assigned once, immutable, unique) and a project-tie key naming one `ProjectRecord.project_id`, under a key other than `project_id` (Constraint 2; the exact key name is fixed by the implementing specification). The tie is validated at read time: an entry whose tie does not resolve to a resolvable project is reported as an unresolved entry, never silently dropped and never shown under the wrong project. Entries use the ACP-016 pattern for their own conditions: Missing (a link or reference names a specific `leftoff_id` for which no record exists; a general discovery scan cannot report absent IDs, so Missing applies only to a named lookup), Invalid (fails validation), Duplicate (two records share a `leftoff_id`).

### Entry content (D-3)
Minimum content, field names indicative: `leftoff_id`; project tie; a concise statement of where work stopped (R201, R385); `recorded_at`; the actor who recorded it and what kind of source it is (Human, AI, Agent or External System, R749), with the AI or Agent identified where known (R201, R387, R547, R604, R605); a `corrects_leftoff_id` field (name indicative), present only on a correcting entry, naming the specific earlier entry of the same project that it corrects (it may not name itself or form a cycle; a reference to an entry that does not exist is reported as an unresolved reference: if that reference prevents determining the current entry, the result is indeterminate (D-6); if the current entry can still be established reliably, it is returned together with the unresolved-reference warning); and optionally what was accomplished (R201) and references to related records where available, such as Flags, Decisions, Threads, Handovers or Tasks (R135, R449, R748). An entry does not record "what to do next": that is Next Action (`ProjectRecord.next_action`) and Tasks, and an entry may reference them (R483, R484, R665). Where an AI or Agent records an entry, recorded facts are kept distinct from any interpretation or recommendation, which is marked as such (R754, R770).

### What is current, and how entries are corrected (D-4)
Entries are append-only; none is edited or deleted to correct it (R601). A correction is a new entry whose `corrects_leftoff_id` field names the entry it corrects; the relationship is carried by that field and never inferred from the note body. The **current** Where Left Off for a project is the most recently recorded valid entry that no later valid entry corrects, ordered by `recorded_at` with a deterministic tie-break fixed by the implementing specification. Earlier entries stay readable as history and are what supports the Dashboard's "what changed" question (R766), without becoming derived content. A project that is Ongoing or Archived keeps its entries and its current Where Left Off, so re-entry is not a Current-project-only capability (R188, R191).

### Who may record, and AI authority (D-5)
Where Left Off is operational information, not owner-controlled governance. R201 accepts that AI may record session context ("where work stopped, what was accomplished, what should happen next"), but it does not by itself say whether such an entry takes effect without the owner's acceptance; Kurt ruled on that. **Decision:**
- The owner or an authorized project participant may record an entry (the human path required by R376 and R377).
- Where Left Off entries are designated for AI and Agent recording at the **Update** level, an authorized operational update and not a Propose-level suggestion (R249, R359, R543, R741, R742). An AI or Agent records an entry only with explicit write authority for this record type and its permitted project scope; read permission alone never authorizes writing (R541, R697), and an Agent's scope stays narrower by default (R703).
- An AI-recorded entry takes effect as the current entry without waiting for the owner's acceptance, but it is always labeled with its AI or Agent source, is never presented as the owner's statement, and is never represented as authoritative project Status (R605, R754, ACP-015 Section 4). The owner may correct it at any time by a correcting entry (D-4).
- No AI or Agent changes `ProjectRecord`, Next Action, Status or any owner-controlled field by recording an entry (R542, R544).

Rejected: holding AI-recorded entries as `proposed` until the owner accepts them, as AI-proposed Flags are held in ACP-018. A re-entry aid that stays blank or stale until the owner accepts every AI session note would defeat R385 and R766, and Where Left Off, unlike a Flag's classification, is not an owner-controlled decision. Had it been chosen, the record would have needed a state distinguishing a `proposed` entry from a current one.

### Absence, failure and honesty (D-6)
The read result reports three things separately: (1) **whether the source was read successfully**, or is unreadable or permission is unavailable; (2) **the state of the current entry**: *established* (a current entry can be determined reliably), *none recorded* (the source was read successfully, no valid entry exists and no unresolved condition could conceal one), or *indeterminate* (an unresolved condition, such as a duplicate `leftoff_id` or a malformed correcting entry, prevents determining which entry is current); and (3) **any unresolved entry conditions** (D-2), listed whether or not a current entry is established. A current entry may be returned together with unresolved-record warnings when it can still be established reliably. The provider never reports "none recorded" when an unresolved record could be hiding an entry, never fabricates, derives or infers a Where Left Off, and never presents an unreadable source or an unavailable permission as "none recorded" (the Honest Failure foundation, R796's spirit, ACP-016's pattern). An unresolved reference from a correcting entry to a missing entry (D-3) yields *indeterminate* when it prevents determining which entry is current, and otherwise leaves the current entry *established* with a warning.

### Read boundary (D-7)
A read-only provider capability, designed like WP14, WP15 and ACP-018 (discover, deduplicate by `leftoff_id`, validate, no cache, no writes), serves both the Dashboard and the Workspace from one source, so neither keeps a competing copy (R583, R588, Phase 3 Section A). It returns, for a project, the three-part result of D-6 (source read, state of the current entry, unresolved entry conditions), the current entry when one is established, and the earlier entries on request (history). The Dashboard and the Workspace specifications decide presentation, including which of R766's four questions (Where was I, How was I doing this, What changed, What do I do next) the entry supplies and which come from other context (`next_action`, relationships under R135) or from History; R587's ruling (no section-specific Dashboard navigation) is unchanged.

The provider is not an authorization grant. Access respects the caller's project and role permissions (R545, R546, R541, R358, R699, R703); the permission mechanism is outside this ACP, but nothing here implies universal AI or Agent access. If permission is unavailable, the provider reports an unreadable source, never an empty result.

### Independence from Handovers and from AI briefings (D-8)
Where Left Off stands on its own: it does not wait for, and is not stored in, a Handover record (R413: Handovers are supporting context). An entry may reference a Handover or Thread (R407 to R417, R771), and a Handover may reference an entry, but neither depends on the other. The deferred AI-generated re-entry briefing (R769, R770) may later synthesize from entries as authoritative CC records, distinguishing recorded facts from AI interpretation; this ACP neither implements nor withdraws it. Adaptive re-entry depth by elapsed time (R768) is not decided here and is not a staleness decision.

### No write path in CC yet (D-9)
Entries are authored outside CC's own interface for now: by the owner creating new entry notes (existing entries are never edited, D-4), and by AI sessions recording them under R201, R360, R386 and D-5. Any CC-side create or edit capability is separate work (R247 is deferred in the WP17 specification). The provider remains read-only.

## Superseded wording
None. Phase 3 wording is unchanged.

## Mechanism and state
No `NavigationState`, `CurrentObject` or `Depth` change. A new record type, its validator, and a read-only provider capability in the integration layer. `ProjectRecord`, `validateProjectRecord()`, `resolveProjectRecord()`, project discovery and the ACP-018 Flag provider are unchanged. Forked projects and templates do not inherit entries, because an entry is a separate record tied to one project (R624, R637).

## What remains unchanged
The `ProjectRecord` schema, including `next_action` and `progress`; ACP-016's resolution of projects; ACP-018; the R587 ruling; the Dashboard's WP16 content; the WP17 specification's own rules, to which this ACP supplies the Where Left Off source.

## Requirements traceability (binding and governing items of the approved inventory)
| Requirement(s) | Met by |
|---|---|
| R309 (operational context includes Where Left Off), R323 (Where Things Stand supports it) | D-1 to D-7 supply the source; presentation is for the Workspace specification |
| R766 (Dashboard answers Where was I, How was I doing this, What changed, What do I do next) | D-4, D-7 supply the entry and its history; the Dashboard specification decides which of the four questions the entry answers and what comes from other context |
| R383, R385, R388, R773, R413, R765, R767 (persistent state, concise re-entry context, no reconstruction from raw chats) | D-1, D-4, D-8 |
| R201 (AI may record session context), R359, R360, R386 (capabilities) | D-3, D-5 |
| R376, R377 (CC works without AI) | D-5 (human path), D-9 |
| R542, R544 (AI proposals not authoritative; owner governance) | D-5 |
| R108, R483, R484, R665; ACP-015 Section 4 (distinct from Next Action, Tasks, estimate, status) | D-3, Constraint 6 |
| R387, R366, R547, R604, R605, R749, R754, R209 (attribution and provenance) | D-3, D-5 |
| R182, R183, R184, R601 (history preservable, distinct from current state, append-only) | D-1, D-4 |
| R188, R191 (Ongoing and Archived projects) | D-4 |
| R135 (relationships support re-entry) | D-3 references; presentation for the specifications |
| R312, R315, R531, R532, R658, R659, R660, R367, R368, R669 (object model and storage) | D-1, D-2, Constraint 8 |
| R541, R358, R199, R697, R699, R703, R545, R546 (access and scope) | D-7 |
| R583, R588 (Dashboard and Workspace are views over one source) | D-7 |
| R587 (annotated: no section-specific Dashboard navigation) | D-7 leaves it unchanged |
| R769, R770, R768 (AI briefing; adaptive depth) | Deferred and left open by D-8 |
| R407 to R417, R751, R752 (Handover records) | Outside; D-8 keeps independence |
| R549, R598, R600, R745, R748 (permission changes, Agent and AI actions and their authorization context in Project History) | Downstream obligation, not met here: AI-recorded entries carry their own attribution (D-3), and representing them in Project History, with the actor, action, reason or source and authorization context, awaits the History capability |
| R624, R637 (forks and templates do not inherit) | Mechanism and state |

## Implementation boundary
A Where Left Off record type and validator in the data layer; a read-only provider capability in the integration layer; tests. No view changes, no navigation changes, no write path, no Handover record type, no AI briefing, no History system, no staleness rule, no editing capability. The WP17 specification and a Dashboard specification amendment consume the read boundary.

## Open edge
- Holding AI-recorded entries until the owner accepts them (the rejected D-5 alternative; it would need a `proposed` state).
- An AI-generated re-entry briefing and adaptive re-entry depth (R769, R770, R768; deferred).
- The Handover record type and chain features; how a Handover and an entry reference each other.
- Project History representation of AI and Agent recorded entries and their authorization context (R549, R598, R600, R745, R748), awaiting the History capability.
- A separate History Event object type, and whether entries later migrate to it by a recorded, inspectable change (R753).
- A CC-side create and edit capability.
- The deterministic tie-break for entries with equal `recorded_at`.
- Which folder or naming convention, if any, the user adopts for entry notes; discovery is by `leftoff_id`, not by folder.
- Staleness of a Where Left Off (not decided; parked).

## Historical provenance
Document C (Category 28) revised "AI Session" as the primary persistent entity: persistent Project State, not any individual AI's session or memory, is the primary re-entry mechanism. The evidence note and inventory show that no accepted source for Where Left Off existed (searched 2026-12-02; git history and Obsidian vault contents were not searched). ACP-018 settled the parallel question for Flags.

## Acceptance
**Accepted by Kurt, 2026-12-06.** Kurt adopted all recommended rulings: D-1 record form (one durable Markdown note per entry, an append-only series per project), D-2 identity and project tie, D-3 entry content including the correction field, D-4 current entry and corrections, D-5 AI and Agent recording at the Update level with immediate, labeled and correctable effect, D-6 three-part honest read result, D-7 read boundary, D-8 independence from Handovers and AI briefings, and D-9 no CC write path yet. Per the Documentation Synchronization Protocol, this acceptance is accompanied in the same pass by updates to the Master Implementation Index, SESSION_START.md's ACP registry, the Repository File Index and the Portfolio Map. With ACP-018 and this ACP accepted, the WP17 specification can resume from its Round 3 draft; the dependent specifications are annotated as they are revised.

# ACP-018

## Title
Flags: Durable Record, Source and Read Boundary

## Status
**Accepted (Kurt, 2026-12-05).** Drafted against the approved Flags Requirements Inventory, independently reviewed by GPT across nine revisions, and accepted by Kurt with all recommended rulings on D-1 to D-8 adopted (Section "Acceptance").

## Date
2026-12-05

## Decision authority
Kurt

## Scope
The source, record form and read boundary of Flags, so that the Dashboard (R222) and the Project Workspace (R114, R321, R150, R151) can present them. It does not change `ProjectRecord`, `resolveProjectRecord()` or navigation, and it does not specify presentation.

## Depends on
- `CC_Working_Notes/CC - Flags and Where Left Off Source Evidence and Decision Scope 2026-12-02.md` (the questions F-Q1 to F-Q6)
- `CC_Working_Notes/CC - Flags Requirements Inventory 2026-12-02.md` (the approved requirements baseline; the R-numbers below are its)
- Phase 3 Architecture Record Section A (data ownership: the Project Record is the single authoritative source for a project's glance-depth metadata; Workspace-layer content is addressed by reference and never embedded in it)
- ACP-014 (ProjectRecord field set), ACP-015, ACP-016 (resolution taxonomy), WP14 and WP15 (provider pattern)
- Ruling 2B (Flags and Where Left Off are not `ProjectRecord` fields; the frozen schema and ownership boundaries are not changed)

## Authority
Kurt's direction of 2026-12-02: Flags and Where Left Off each get their own ACP, drafted against an approved requirements inventory. The accepted intake-and-disposition model of Matrix R117 to R121 (Document C records how it was reached).

## Purpose
No accepted source for Flags existed (evidence note, Section 3.2). The Dashboard and the Workspace could not present Flags, and R114, R321 and R222 could not be met, until a source was decided. This ACP decides it, within the constraints below.

## Constraints that shaped the decision
1. **No `ProjectRecord` field and no competing copy** (ruling 2B, Phase 3 Section A, R315: the Project Record is the index, not a container).
2. **Collision with candidate discovery.** `ObsidianProjectRecordProvider.discoverCandidates()` treats any note whose frontmatter contains the `project_id` key as a `ProjectRecord` candidate (the provider source comment reads "frontmatter contains the project_id key, nothing else", citing its Section 4). A Flag record that used a `project_id` key would be discovered as a project, then reported as a duplicate or invalid project. The project-tie key of a Flag record must therefore be a different key, and Flag discovery must not depend on `project_id`. The frozen discovery rule is not changed.
3. **Intake model.** Raising, investigating and reclassifying are separate steps; raising never makes a Blocker; the owner keeps authority over disposition (R117 to R121, R263); AI does not automatically classify or independently convert a Flag (R262, R362, R515).
4. **Storage independence.** The core data model must not make Obsidian the permanent architectural dependency (R538, R669); as with `ProjectRecord`, a vault-backed provider in the integration layer is the concrete reader.
5. **CC is optional-AI.** CC must work without AI (R376, R377), so every Flag operation has a human path.

## Decision

### Record form and location (D-1)
Each Flag is its own durable record (R535, R658, R659): one Markdown note per Flag in the vault, its frontmatter checked by a Flag-specific schema and validator (the Flag record has its own schema; `validateProjectRecord()` and the `ProjectRecord` schema are neither reused nor changed), its body free text. A Flag record is discovered by the presence of a `flag_id` key, mirroring how `ProjectRecord`s are discovered, and by no folder convention. It is owned by the Workspace layer and addressed by reference to its project (Phase 3 Section A), never embedded in the `ProjectRecord`. A Flag record is independently discoverable and suitable for indexing. R570 requires CC's own Search to include Flags; this ACP does not implement Search, so R570 is a downstream obligation on the Search capability, not something this decision satisfies.

Rejected: one Flags note per project holding a list (it weakens "own durable records", R535, per-Flag identity, R660, and per-Flag history, R266, and invites concurrent-edit loss); a `flags` field on `ProjectRecord` (ruled out by ruling 2B and R315).

### Identity and the tie to a project (D-2)
A Flag record carries a `flag_id` (assigned once, immutable, unique) and a project-tie key naming one `ProjectRecord.project_id`, under a key other than `project_id` (Constraint 2; the exact key name is fixed by the implementing specification). The tie is validated at read time: a Flag whose tie does not resolve to a resolvable project is reported as an unresolved Flag record, never silently dropped and never shown under the wrong project. Flag records use the ACP-016 pattern for their own conditions: Missing (something, such as an event or a link, refers to a specific `flag_id` for which no record exists; a general discovery scan cannot report absent IDs, so Missing applies only to a named lookup), Invalid (fails validation), Duplicate (two records share a `flag_id`). A stable `flag_id` also lets a future Attention view link to the underlying Flag (R518).

### Record content (D-3)
Minimum content, field names indicative: `flag_id`; project tie; a short title or statement of the concern; `state` (D-4); the actor who raised it and what kind of source it is (Human, AI, Agent or External System, R749; with the owner and other participants as Human actors), the AI or Agent identified where known (R118, R180, R547, R604, R605); `raised_at`; and an ordered list of events. Each event records when, which actor and source kind, what happened (raised, accepted, investigated, evidence, recommendation, dismissed, resolution reported, resolved, conversion determined, Blocker recorded, Blocker removed, reopened, delegation granted, delegation revoked), the reason or determination, and references to related records where available, such as the project, other Flags, Decisions, Threads or Handovers (R266, R181, R598 to R608, R747, R748, R449). Not every event populates every field.

- A `resolution reported` event records a participant's report that a Flag appears resolved. It does not change the Flag's state; the owner's (or a delegate's) confirmation is the separate `resolved` event.
- A delegation event identifies the delegated transition, the named actor, the scope and the authority under which it was granted, so the history can establish what was actually authorized.
- States are derived from events: `converted` is the state reached when a `Blocker recorded` event follows a `conversion determined` event; it is not a third event.
- Events are append-only: corrections add an event and do not rewrite history (R601). Only meaningful events are recorded (R184, R608): investigation and recommendation events are for substantive findings, not every minor activity.
- These events are the Flag's own durable, attributable history (R181, R266). They do not by themselves integrate with the project-wide History or Audit Trail of R598 and R600, which remains a separate obligation. That includes R549: AI and Agent permission changes (the delegation granted and revoked events) and consequential AI actions on Flags must also be represented in Project History when that capability is implemented. This ACP records them in the Flag only and does not implement History integration.
- Events live inside the Flag record for now. R659 lists History Event as a separate object type but no History design exists, and this ACP does not create one. If a History Event type is later accepted, Flag events migrate to it by a recorded, inspectable change (R753).

### States, transitions and who may act (D-4)
States: `proposed`, `active`, `dismissed`, `resolved`, `converted`. "Under investigation" is an event on an `active` Flag, not a state, so that investigation is a recorded step (R121) and a Flag remains visible while it is investigated (R120).

| Transition | Who may do it |
|---|---|
| raise to `active` | the owner or an authorized project participant (R118) |
| raise to `proposed` | an AI (R118, R542) |
| `proposed` to `active` | the owner (R263, R542) |
| `proposed` or `active` to `dismissed` | the owner by default (R263, R120, R181); an explicitly delegated actor, within the scope of the delegation |
| `active` to `resolved` | the owner by default; an explicitly delegated actor, within the scope of the delegation. An authorized participant who is not a delegate may only record a resolution *report* (a `resolution reported` event); the report never changes state and awaits confirmation by the owner or an explicitly delegated actor, whose confirmation is the separate `resolved` event (R263 qualifies authority to *significant* Flags) |
| `active` to `converted` | the owner (or a human explicitly authorized by the owner), in two recorded steps after an investigation (D-6); never automatically, independently or silently by an AI (R119, R121, R262, R265, R362, R515) |
| `resolved` or `dismissed` to `active` (reopen) | the owner by default; an explicitly delegated actor, within the scope of the delegation |

The owner's authority is final and, as R544 allows, may be explicitly delegated for named transitions to named actors. A delegation is itself recorded and defaults to none.

**Rulings adopted.** (a) Dismissal, resolution and reopening may be delegated; conversion to a Blocker is a classification decision that remains with the owner and a human. This is a policy choice, not a Matrix mandate: R262 says AI should not automatically classify a Flag as a Blocker; R362 says AI should not independently convert a Flag into a Blocker; R515 says AI must not silently promote or demote Flags and Blockers; and R544 keeps governance decisions owner-controlled unless explicitly delegated. None of the four categorically forbids an AI conversion that the owner has deliberately delegated, so any later decision to delegate conversion would be a new ruling by Kurt. (b) If conversion is ever delegated, the adopted form is partial delegation: the delegate performs only the expressly delegated part and the owner retains the `Blocker recorded` confirmation, each recorded event identifying the actual actor and the authority under which it acted. (c) A participant's resolution report never changes state.

A `proposed` Flag is visible and labeled as AI-proposed (R114, R120, R180). It is not authoritative until accepted (R542).

### AI authority for Flags (D-5)
Flags are designated at the Propose level (R540, R542). Under that designation an AI may:
- create a `proposed` Flag;
- add `evidence` and `recommendation` events (R514) to a `proposed` Flag, each labeled as AI-authored, non-authoritative, and changing neither the Flag's state nor any disposition (R180, R542, R605).

An AI writes nothing to an accepted Flag (one that is `active` or in a later state). Its recommendations about an accepted Flag are held as proposals for the owner to accept; where held proposals reside is defined by the implementing specification, and this ACP does not invent that mechanism. Unless the owner has delegated a transition to it under D-4, an AI may not accept, dismiss, resolve, reopen or convert a Flag, record a determination, or alter any authoritative field. Raising a Flag directly at the Update level (R543, R200), so that an AI-raised Flag is `active` at once, is not adopted; it would be a separate designation decision by Kurt, and R741 names Execute as a fifth level that the Matrix does not resolve against R540's four.

### Flags and Blockers (D-6)
This ACP does **not** write `ProjectRecord.blockers` and does not create a durable Blocker record. Because the Blocker entry is made separately and by the owner, `converted` must not claim more than has happened.

**Conversion** is two recorded events on the Flag. (1) `conversion determined`: the owner (or a human explicitly authorized by the owner) records the investigation's determination that the Flag materially prevents or impedes progress (R121). The Flag stays `active` and visible, and the read boundary reports **conversion confirmation outstanding**, never `converted`. The two writes are to different records and neither is atomic, so the boundary reports only what the Flag record establishes: the Blocker may already have been entered in `ProjectRecord.blockers`, which makes the condition unconfirmed, not necessarily incomplete in the underlying data. (2) `Blocker recorded`: the owner confirms that the Blocker has been entered in `ProjectRecord.blockers` through the existing owner path; only then does the state become `converted`. There is no automatic coupling (R262, R265), and CC cannot verify the entry itself, so the confirmation is the owner's recorded act. Rejected: `converted` meaning the determination alone, because the Flag would then say `converted` while no Blocker exists.

**Downgrade** (R517), in this order: (1) the owner raises a replacement Flag first, recording as its origin the Blocker entry being downgraded, identified by its text and its position in `ProjectRecord.blockers` (a `string[] | null` with no stable ID, which is why a durable Blocker record remains an open edge) and, where the Blocker came from a converted Flag, a link to that original Flag, together with the reason; (2) the owner then removes the Blocker entry through the same path and records `Blocker removed` on the replacement Flag. Creating the Flag first means a failure cannot silently make the concern disappear. Before removing the entry, the owner confirms that the same entry is still at the recorded position; if the list has changed, the removal stops for renewed identification, because the recorded text and position only reference the entry as observed. Until step 2 is recorded, the read boundary reports **downgrade confirmation outstanding** (the replacement Flag exists; whether the Blocker entry has been removed is unconfirmed, since the removal may already have been made), mirroring conversion.

This settles the part of the Document D open item (Flag-to-Blocker workflow) that this ACP can: the coupling is manual, owner-controlled and recorded. Left open: a durable Blocker record (R535 and Category 51 name Blockers), which is a later decision, and any automation of the coupling.

### Read boundary (D-7)
A read-only provider capability, designed like WP14 and WP15 (discover, deduplicate by `flag_id`, validate, no cache, no writes), serves both the Dashboard and the Workspace from one source, so neither keeps a competing copy (R583, R588, Phase 3 Section A). It returns, for a project: the Flag records that are `proposed` or `active` (the active view); the other states on request, so resolved and dismissed Flags stay out of the active view yet remain reachable through history (R268); the confirmation-outstanding conditions of D-6; and separately the unresolved Flag-record conditions of D-2, so a malformed record is never silently lost (the spirit of R796 and the ACP-016 pattern). The Dashboard and the Workspace specifications decide presentation; they must not present "no active Flags" unless the source was read successfully and found none, and must report an unreadable source as such.

The provider is not an authorization grant. Access to Flag records respects the caller's project and role permissions (R545, R546, R541, R358, R699, R703); the permission mechanism is outside this ACP, but nothing here implies universal AI or Agent access. If permission is unavailable, the provider reports an unreadable source, never an empty result (the Honest Failure foundation; R576, the Search requirement to respect access permissions and provider availability, is cited as supporting precedent only).

### No write path in CC yet (D-8)
Flag records are authored outside CC's own interface for now: by the owner editing notes, and by AI sessions recording them under R386 and the authority of D-5. Any CC-side create or edit capability is separate work (R247 is deferred in the WP17 specification). The provider remains read-only.

## Superseded wording
None. Phase 3 wording is unchanged; Flag records are Workspace-layer content addressed by reference, which Section A already provides for.

## Mechanism and state
No `NavigationState`, `CurrentObject` or `Depth` change. A new record type, its validator, and a read-only provider capability in the integration layer. `ProjectRecord`, `validateProjectRecord()`, `resolveProjectRecord()` and project discovery are unchanged. Forked projects and templates do not inherit Flag records, because a Flag is a separate record tied to one project (R624, R637).

## What remains unchanged
The `ProjectRecord` schema and its `blockers` field; ACP-016's resolution of projects; the R587 ruling (no section-specific Dashboard navigation); the Dashboard's WP16 content; the WP17 specification's own rules, to which this ACP supplies the Flags source.

## Requirements traceability (binding items of the approved inventory)
| Requirement(s) | Met by |
|---|---|
| R111, R258, R310, R512 (Flags distinct from Blockers); R112, R113; R115, R516, R264 | D-4 states; D-6 |
| R118, R261, R361, R204 (raising; AI may raise); R542; R543, R540 | D-4, D-5 |
| R180, R547, R604, R605, R209, R749, R748, R449 (attribution, source kinds, relationships) | D-3 |
| R181 (disposition recordable); R266 (history preserved) | D-3, D-4 |
| R119, R121, R262, R362, R515, R514, R265, R517, R263 | D-4, D-5, D-6 |
| R120 (visible until dispositioned) | D-4 (`proposed` and `active` stay visible), D-7 |
| R114, R513, the unnumbered visibility requirement, R321, R268, R150, R151 | D-7 supplies the source; presentation is for the Dashboard and Workspace specifications |
| R222 (Dashboard surfaces unresolved Flags and Blockers) | D-7 supplies the Flag source; the Blocker source is the existing `ProjectRecord.blockers`; presentation is for the Dashboard specification |
| R267 (active Blockers prominent in the Workspace) | Not met by this ACP: Blocker prominence is a downstream Workspace presentation obligation over `ProjectRecord.blockers`, not supplied by the Flag source |
| R535, R658, R659, R660, R531, R532, R312, R315 | D-1, D-2 |
| R570 (Search includes Flags) | Downstream obligation, not met here: CC Search must include Flag records when Search is implemented; D-1 makes Flags independently discoverable and suitable for indexing only |
| R549 (AI/Agent permission changes and consequential actions represented in Project History), R598, R600 | Downstream obligation, not met here: the Flag records its own events, including delegation grants and revocations (D-3); representing them in Project History awaits the History capability |
| R391 (handoff preserves Flags) | Partly: D-1 and D-3 give durable records that a handoff can reference. That an AI handoff preserves and carries Flags forward is a Handover and session obligation outside this ACP |
| R386 (AI sessions can record Flags) | D-5, D-8 |
| R376, R377 (works without AI) | D-4 (every operation has a human path), D-8 |
| R668, R669, R538 (independence of storage) | Constraint 4 |
| Document D: Flag-to-Blocker workflow | settled by D-6 as far as this ACP can; a durable Blocker record and any automation stay open |

## Implementation boundary
A Flag record type and validator in the data layer; a read-only provider capability in the integration layer; tests. No view changes, no navigation changes, no write path, no Attention, no Notifications, no filtering UI (deferred, Document B), no durable Blocker record, no editing capability. The WP17 specification and a Dashboard specification amendment consume the read boundary.

## Open edge
- Raising Flags at the Update level (not adopted now), and where AI recommendations about an accepted Flag are held (defined by the implementing specification).
- Delegation of conversion to a Blocker (not adopted; if ever adopted, partial delegation applies).
- Project History representation of Flag delegation events and consequential AI actions (R549, R598, R600), awaiting the History capability.
- CC Search including Flags (R570) and the carrying of Flags through AI handoffs (R391): downstream obligations.
- A durable Blocker record and any automatic coupling to `ProjectRecord.blockers`.
- A separate History Event object type and the migration of Flag events.
- A CC-side create and edit capability.
- Which folder or naming convention, if any, the user adopts for Flag notes; discovery is by `flag_id`, not by folder.
- The Flags Attention surface (R518) and filtering and history UI (Document B).

## Historical provenance
Matrix R117 to R121 reached final form through two in-session revisions recorded in Document C (Category 4): the original "Kurt is the authority for determining whether something is a Flag or Blocker" was too broad, and a Flag was reframed as an intake mechanism. The evidence note and inventory show that no accepted source for Flags existed (searched 2026-12-02; git history and Obsidian vault contents were not searched).

## Acceptance
**Accepted by Kurt, 2026-12-05.** Kurt adopted all recommended rulings: D-1 record form, D-2 identity and project tie, D-3 record content, D-4 states and authority (with sub-rulings (a), (b) and (c) above), D-5 AI authority at the Propose level with accepted Flags written by no AI and recommendations held for the owner, D-6 manual, recorded coupling to Blockers, D-7 read boundary, and D-8 no CC write path yet. Per the Documentation Synchronization Protocol, this acceptance is accompanied in the same pass by updates to the Master Implementation Index, SESSION_START.md's ACP registry, the Repository File Index and the Portfolio Map. The WP17 specification remains paused at its Round 3 draft until the Where Left Off source is also decided.

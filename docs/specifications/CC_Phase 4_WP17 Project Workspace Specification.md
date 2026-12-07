---
type: implementation-specification
phase: 4
work_package: "WP17 - Project Workspace"
status: Accepted (Kurt, 2026-12-06). Accepted as a specification; not implementation-ready: implementation waits for Track B and for the ACP-018 and ACP-019 provider work packages (Sections 0 and 5.4).
date: 2026-12-06
decision_authority: Kurt
scope: The Dashboard-to-Workspace action, the Workspace's resolved-record presentation (identity header, Where Things Stand, Purpose/Description/Focus, reference), the presentation rules for the AI Progress Estimate, the Workspace presentation of Flags and Where Left Off from the ACP-018 and ACP-019 read boundaries, movement and context at Workspace depth, and the explicit amendment of WP16 Section 2.7. It does NOT cover the estimate's derivation (Track B), any ProjectRecord schema change, staleness, Attention (R582), the other Workspace sections, or per-type Workspaces. See Section 0.
governs: the Workspace depth of CommandCenterView, a new WorkspaceView, one new NavigationController action, and the amended interaction rules of DashboardView
depends_on:
  - "CC_Working_Notes/CC - Project Workspace Specification Scope 2026-12-01.md (the boundary of this specification)"
  - "CC_Working_Notes/CC - Dashboard-Workspace Boundary Reconciliation - Evidence and Decision Scope 2026-11-14.md, Section 12 (four rulings)"
  - docs/specifications/CC_Phase 4_WP16 Dashboard Core-Content Specification.md
  - docs/specifications/CC_Phase 4_WP15 Dashboard Implementation Specification.md
  - docs/architecture/ACP-007, ACP-014, ACP-015, ACP-016, ACP-017, ACP-018 (Flags), ACP-019 (Where Left Off)
  - src/navigation/navigation-controller.ts, src/navigation/orientation.ts, src/views/dashboard-view.ts, src/navigation/command-center-view.ts
relates_to: Track B (AI Progress Estimate derivation, ACP-015)
---
# WP17 - Project Workspace

**Status: Accepted (Kurt, 2026-12-06).** Written from the approved scope note and independently reviewed by GPT over four drafting rounds, each point checked against the repository; accepted by Kurt with all recommended rulings on D-1 to D-7 adopted (Section 9). Where this document and the scope note disagree, the scope note governs and this document is wrong.

## 0. Scope and readiness

This specification defines how a project's Workspace is entered from its Dashboard and what the Workspace presents, built from the same `ProjectRecord` the Dashboard presents (ruling 2B: no competing copy).

**Implementation readiness (Kurt, 2026-12-01).** WP17 includes the AI Progress Estimate presentation required by ruling 4B, so it is one implementation package that is not implementation-ready until Track B's derivation method and permitted inputs are explicit and acceptance-testable. This specification may be accepted before then. Nothing here defines the derivation.

**This specification does not:**
- define how the estimate is derived, or what inputs it may use (Track B);
- add, rename or derive any `ProjectRecord` field, or alter `ResolutionResult`, `resolveProjectRecord()` or `validateProjectRecord()`;
- define staleness, Attention (R582), or R587's literal wording (ruled not met);
- specify the other Workspace sections (Section 6), per-type Workspaces (R778), scratch space (R780), or Edit Using (R781, R782, R596, R597);
- define or write Flag or Where Left Off records (ACP-018, ACP-019), their providers, their authoring, or any other persisted structure.

## 1. Inputs

The Workspace receives the active project from `NavigationState` (`object.kind === "project"`, `depth === "workspace"`) and obtains the record through the same injected resolver the Dashboard uses (`resolveProjectRecord()`, ACP-016), once per render, with no cached copy. WP1 supplies the project's identity; the record supplies everything shown about it. No second discovery, duplicate-detection or validation implementation is introduced.

## 2. The Dashboard-to-Workspace action (R589, rulings 3A and 3C)

### 2.1 One uniform transition
There is exactly one Dashboard-to-Workspace transition. It carries the project identity and its category (already held in the current project object) and no section-specific destination. There is no section menu or hub on the Dashboard. Section navigation is inside the Workspace (Section 6).

### 2.2 Controller action (D-1)
`NavigationController` gains one action, `openWorkspace()`:
- Precondition: `state.object` is a project object and `state.depth` is `"dashboard"`. Any other state is a caller-contract violation and throws, following the `selectProject` and `goUp` precedent.
- Effect: `state = { object: <the same project object>, depth: "workspace" }`. No `ProjectRecord` lookup is performed and no field of the object changes.
- It is an explicit user-initiated navigation action, of the kind WP15 Section 3.6 constraint 4 permits. That constraint's list names six existing actions (`selectCategory`, `selectProject`, `pageNext`, `pagePrevious`, `goUp`, `goTop`); `openWorkspace` is added to it by this specification. It is never invoked by a render or a resolution outcome.

### 2.3 Dashboard control (D-2)
The resolved Dashboard presents one control that opens the Workspace. Its wording and placement are implementation choices, subject to: it names no section; it is the only interactive element within the resolved Dashboard content (the orientation controls, including `Top`, remain available and unchanged, WP16 Section 2.7), and it is not offered in the Missing, Invalid or Duplicate conditions (there is no resolved record to open a Workspace for).

`DashboardView`'s existing constructor is `(container, controller, resolve)`: it already holds the `NavigationController` and uses only `getState()`. This specification keeps that signature and adds one injected callback, `onOpenWorkspace`, invoked only by the user's activation of the control. `CommandCenterView` supplies the callback, which calls `openWorkspace()` and then the existing state-change coordinator (the pattern `ProjectListView` follows for `selectProject`). The boundary is therefore behavioral, as it is today: `DashboardView` calls no controller action method, and its only outbound action is the callback. A test (Section 8) enforces it.

Considered and not adopted: narrowing the injected dependency to a read-only state accessor so `DashboardView` cannot call an action method at all. That is a larger change, touching WP15's constructor and tests.

### 2.4 Explicit amendment of WP16 Section 2.7
Until this specification is accepted and implemented, WP16 Section 2.7 stays in force. On acceptance, it is amended as follows, and the rest of Section 2.7 is unchanged:

| WP16 text | Amended to |
|---|---|
| "no Dashboard-to-Workspace action (R589 is deferred)" | One Dashboard-to-Workspace action exists (Sections 2.1 to 2.3). |
| "`DashboardView` continues to call no `NavigationController` action method; it reads `getState()` only." | `DashboardView` still calls no `NavigationController` action method and still reads `getState()`; it additionally invokes the injected `onOpenWorkspace` callback, only on the user's activation of the control. |
| "Resolved content is non-interactive" | Unchanged for record content. The control of Section 2.3 is the single exception. |

Also amended: WP16 Section 1's statement that `DashboardView`'s constructor does not change (it gains the fourth parameter, the callback), and WP16 Section 4's disposition of R589 (now specified here). The prohibitions on navigation to Workspace sections from the Dashboard (R587) and on content-driven navigation are unchanged. Per the Documentation Synchronization Protocol, these amendments are recorded as annotations; WP16's original text is not rewritten.

## 3. Workspace presentation of the record

### 3.1 Identity header (R317)
The Workspace presents a header identifying the selected project: its `name` and `status`. The header is present in every Workspace section and does not change when the user moves among sections (R592).

### 3.2 Triad and reference (R150, R151, R318)
Purpose, Description and Focus are shown as three separately labeled, mutually distinguishable elements at every status, never merged or substituted (ACP-014, as WP16 Section 2.3). `repo_reference` is shown at `current` only, as plain text outside Where Things Stand (as WP16 D1). A field not applicable at the record's status is not rendered.

### 3.3 Where Things Stand (R321, R322, R323)
The Workspace has its own Where Things Stand: one operational section covering the current-state picture, with no artificial subdivision (R322). Flags and Blockers are part of it, not a subsection (R321). The binding rules of WP16 Section 2.4 apply here unchanged in substance:
1. Source: record data only (`milestone`, `progress`, `next_action`, `blockers`, `last_updated`), plus the sources decided in Sections 4 and 5. No derived or manufactured content.
2. Retention: the section is retained at every status. At `possible`, `ongoing` and `archived` the record fields do not exist; the section does not fall back to `status` or `focus`, and any empty-state copy is neutral and asserts nothing about the project.
3. `progress` is the user-maintained value, labeled as such, and distinguishable from the AI Progress Estimate.
4. `blockers: null` and `[]` present the same explicit no-blockers state (WP16 D2); a non-empty array lists every blocker. Active Blockers are prominent within Where Things Stand (R267, Section 5.1 rule 6).
5. Fidelity: values are shown as stored; nothing is truncated, reinterpreted or annotated, and no status is derived from `last_updated`.
6. Prominence: Where Things Stand is not visually subordinate to the triad or the reference at statuses where it has content (R321, R322).
Where Left Off and Next Action belong here (R323); Next Action is the record's `next_action` at `planned` and `current`. Where Left Off is presented from the ACP-019 read boundary (Section 5.2), and Flags from the ACP-018 read boundary (Section 5.1).

### 3.4 Read-only entry and exit
Entering or leaving the Workspace writes nothing to any `ProjectRecord` field, including no `last_updated` refresh. This rule concerns entry, exit and presentation; it does not prohibit separately specified editing of CC-managed Workspace information (R247), and it gives the Workspace no write access to `ProjectRecord`.

### 3.5 Unresolved conditions
When the record for the Workspace's project is Missing, Invalid or Duplicate, the Workspace presents that condition with the same taxonomy, minimum information and wording as the Dashboard (ACP-016, WP15 Sections 3.3 to 3.5, WP16 Section 3), from a single shared source of wording, so the two views cannot drift. This can arise only when the project's record changes while the Workspace is open, because the control is offered only for a resolved record (Section 2.3) and sibling paging cannot land on an unresolved record: `getProjectRecords()` returns only deduplicated, validated records, `getProjectSiblings()` returns no previous or next target when the current project is absent from them, and `pageNext` and `pagePrevious` preserve the current depth. No navigation change is required. `Up` and `Top` remain available in every unresolved condition.

### 3.6 Governing rules from Category 18 (R247 to R257)
These bind everything this specification says about editing, AI-written information and external files:
1. Authorized AI may create or update designated operational information, and AI-generated progress remains an estimate (R249, R250). This does not give the Workspace write access to `ProjectRecord` (Section 3.4).
2. AI recommendations never silently change owner-controlled information; the Project Owner keeps authority over project Status and major governance (R251, R252).
3. The Workspace's core access functions never edit source code or manipulate authoritative external project files (R253, R254).
4. CC-managed information and externally managed artifacts are distinguishable in the interface (R256).
5. The access and editing model stays applicable to non-software projects (R257).
Editing and owner override (R247, R248) are not specified by WP17; see Section 6.1 and D-6.

## 4. The AI Progress Estimate (ruling 4B, ACP-015 Sections 4 and 5)

The Workspace's Where Things Stand presents the same single estimate the Dashboard presents. It consumes a result from the Track B derivation contract; the user interface never computes, adjusts or fabricates it.
1. The estimate is explicitly identifiable as AI-generated and as an estimate.
2. The Workspace preserves the four-way distinction of ACP-015 Section 4: user-maintained project information; observable project indicators; AI-generated estimates; authoritative Project Status. Each is separately identifiable. R497 to R499 apply: the estimate is never presented as an observable indicator or as authoritative status, and observable indicators are favored over a single synthetic figure.
3. Honest failure (ACP-015 Section 5): where the contract yields no estimate because information is insufficient, contradictory or inadequate, the Workspace says so plainly. It shows no value, no false precision and no placeholder number. The user-facing wording is an implementation choice subject to this rule and to Section 3.3 rule 2's neutrality.
4. Supporting indicators beside the estimate (D-5) (left to this specification by ruling 4B): WP17 decides that **no supporting indicators are presented beside the estimate in this work package**. Which observable indicators exist depends on the derivation, which is undefined, and presenting unspecified indicators would manufacture content. If the Track B contract defines observable indicators, they enter the Workspace only by an explicit amendment to this specification, labeled as observable indicators and kept distinct from the estimate (R497 to R499). This is a decision of this specification, conditional on Track B only for whether an amendment ever becomes possible.
5. Until Track B defines the contract, this section is specified but cannot be implemented. No placeholder is introduced for it (consistent with WP16 Section 2.8).

## 5. Flags and Where Left Off (sources decided by ACP-018 and ACP-019)

The Flags source (ACP-018, accepted 2026-12-05) and the Where Left Off source (ACP-019, accepted 2026-12-06) are decided. This specification consumes their read-only provider capabilities and specifies only how the Workspace presents what they return. It does not define the records, who writes them, their providers or their authorization.

### 5.1 Flags (R114, R321, R120, R268, R267; ACP-018 D-4, D-6, D-7)
1. **Source.** Only the ACP-018 read boundary. The Workspace keeps no other Flags source and no competing copy.
2. **Active view.** Where Things Stand presents the Flags that are `proposed` or `active`, prominently, as part of that section and not a subsection (R114, R321, the unnumbered requirement that active Flags stay visible, R120). They are not lost among ordinary notes.
3. **Proposed Flags.** A `proposed` Flag is labeled as AI-proposed and is never presented as authoritative; the AI or Agent that raised it is shown where known (R180, R542).
4. **Confirmation outstanding.** Where the read boundary reports conversion confirmation outstanding or downgrade confirmation outstanding (ACP-018 D-6), the Workspace presents that condition plainly. A Flag is never presented as `converted` before its Blocker is confirmed, and remains visible.
5. **Honest absence and failure.** "No active Flags" is shown only when the source was read successfully and found none. An unreadable source is reported as unreadable, never as an empty result. Under ACP-018 D-7 an unavailable permission is reported through that same unreadable-source outcome, and the Workspace does not claim to distinguish it from other unreadable-source conditions. Unresolved Flag-record conditions (Missing, Invalid, Duplicate, or a tie that does not resolve) are presented honestly and not dropped.
6. **Distinct from Blockers; Blocker prominence.** Flags are presented separately from `ProjectRecord.blockers` (R258, R512). Active Blockers, that is a non-empty `blockers` array, are prominent within Where Things Stand (R267); the no-blockers presentation of Section 3.3 rule 4 is unchanged.
7. **Closed Flags.** Resolved, dismissed and converted Flags are outside the active view (R268). Reaching them (searchable, history-accessible) is deferred with the History section (Section 6.1); WP17 neither hides nor removes the records.
8. **Read-only.** The Workspace raises, accepts, dismisses, resolves, converts or edits no Flag. Those acts belong to the authors of the records (ACP-018 D-4, D-8).
9. **Authorization.** The Workspace consumes the provider and grants no access; an unavailable permission is reported through the unreadable-source outcome of rule 5.

### 5.2 Where Left Off (R309, R323; ACP-019 D-4, D-5, D-6, D-7)
1. **Source.** Only the ACP-019 read boundary.
2. **Three-part result.** The Workspace presents the result as the provider reports it. *Established:* the current entry. *None recorded:* a neutral statement that no Where Left Off is recorded, shown only when the source was read successfully and no unresolved condition could conceal an entry. *Indeterminate:* a plain statement that the current Where Left Off cannot be determined. An unreadable source or unavailable permission is reported as such. Unresolved entry conditions are shown alongside an established entry as a warning and are never hidden.
3. **Attribution.** An entry shows when it was recorded and who or what recorded it; an entry recorded by an AI or Agent is labeled with that source and is never presented as the owner's statement or as authoritative project Status (R605, R754, ACP-019 D-5).
4. **As stored.** The entry's content is shown as stored. Any recorded facts, interpretations and recommendations keep the distinctions and labels they carry in the record (ACP-019 D-3; R754, R770). The Workspace does not generate a summary, interpretation or completion of its own, and does not derive content from `last_updated`, `next_action`, `progress`, the estimate or any other field (ACP-019 Constraint 5).
5. **Distinct elements.** Where Left Off, Next Action, `progress` (user-maintained) and the AI Progress Estimate are separate, labeled elements (R483, R484, R665; ACP-015 Section 4).
6. **Placement.** Within Where Things Stand (R323).
7. **Earlier entries.** The history of earlier entries is not presented in WP17; it is deferred with the History section (Section 6.1). The provider returns it on request.
8. **Read-only.** The Workspace records or corrects no entry.

### 5.3 Dashboard obligations are not part of WP17 (D-3)
R222 (the Dashboard surfaces unresolved Flags and Blockers) and R766 (the Dashboard answers Where was I, How was I doing this, What changed, What do I do next) are Dashboard requirements. WP16 did not cover them, and the R587 annotation records that Flags are not established on the Dashboard. The same two read boundaries serve the Dashboard. WP17 specifies the Workspace only.

**Ruling (Kurt, 2026-12-06):** R222 and R766 are recorded as outstanding Dashboard work, to be specified separately (for example in a later work package that amends the Dashboard presentation and WP16), which keeps WP17 within its approved scope. Widening WP17 to include a Dashboard amendment was not adopted. The Dashboard gains no navigation to individual Flags or entries.

### 5.4 Prerequisites and what this specification does not decide (D-7)
The Flags and Where Left Off parts of WP17 consume read capabilities that ACP-018 and ACP-019 define but that do not exist in the code. Each needs its own implementation specification and work package (the pattern of WP14 and WP15: record type and validator, then read-only provider, then tests) before Section 5 can be implemented. **Ruling (Kurt, 2026-12-06):** the two provider work packages must precede WP17 implementation. Although Sections 2 to 4, 6 and 7 do not technically depend on those providers, that independence does not authorize partial or staged WP17 implementation. WP17 remains one implementation package: its implementation begins only when Track B is defined and acceptance-testable and both provider work packages are complete (Section 0).

This specification does not decide the records, their writers, the providers, the authorization mechanism, History integration (R549, R598, R600, R745, R748), CC Search including Flags (R570), AI re-entry briefings (R769, R770), the Handover record type, or any folder convention.

## 6. Sections, navigation and context (R590, R591, R592, R324, R325)

### 6.1 Section set and dispositions (D-4)
Only sections that have an accepted source now are specified: the **identity header** (always present), **Where Things Stand**, and the **triad and reference**. Every other Workspace requirement named in the scope note's Decision B is disposed of by name; none is considered and deferred by implication:

| Requirement | Disposition |
|---|---|
| R152, R319 (technical and project-environment information; Project Context exposing tools, technology, target platform, environment) | Deferred. No `ProjectRecord` field encodes it and no accepted source was found; Document D lists the ecosystem and source-reference detail as open. |
| R320 (Project Context fields domain-agnostic and optional) | Governing rule, bound on any future Project Context section; no section is specified now. |
| R153 (ecosystem and related work), R154 (documents and files for read-only inspection) | Deferred with their sections. |
| R155 (adapt to domain-specific information without changing the core model) | Governing rule; per-type Workspaces (R778) are deferred. |
| R325 (Files, Search, Decisions, Notes, History, Relationships, Seeds), R591 (Files, Tasks, Decisions, AI/Threads, History, Sources) | Deferred by name, each to its own future work package; not rendered as placeholders (as WP16 Section 2.8). |
| Flags history views (resolved, dismissed and converted Flags, R268) and the history of earlier Where Left Off entries | Deferred with the History section: the providers return them on request (ACP-018 D-7, ACP-019 D-7); WP17 presents the active view and the current entry only. |
| R593, R594, R595, R255 (external resources, Thread Reference metadata, external handoff and open) | Deferred with the sections they depend on. |
| Handovers placement (ruling 3C) | Deferred with the sections above. |
| R247, R248 (editing of CC-managed Workspace information; owner override of AI-generated operational information) | Deferred (D-6). WP17 specifies no editing. The read-only entry and exit rule (Section 3.4) is distinct from any later editing, and the Category 18 rules (Section 3.6) bind it. |
| R596, R597, R781, R782 (Edit Using), R780 (scratch space) | Deferred (Document B, Category 63). |

### 6.2 Navigation among sections
Movement among Workspace sections is local to the Workspace. It is transient interface state, not `NavigationState`: it never changes `depth` or `object`, and it keeps no history, cache or cause-tracking (WP15 Section 3.6 constraint 5). The selected section resets to the default (Where Things Stand) when the Workspace is entered and when the project changes. Navigation among sections is user-initiated only.

### 6.3 Context preservation
While the user moves among sections, the project identity header stays, every section reads the same project through the same single resolution, and `NavigationState` is untouched. "Context" here means project identity, category, and Workspace depth.

## 7. Movement at Workspace depth (R784, R156, R162, R326)

These behaviors already exist in `orientation.ts` and `NavigationController` and need no change:
- `Up` at Workspace depth resolves to the same project's Dashboard, preserving object identity (ACP-007, `resolveUp`).
- `<<` and `>>` move to the sibling project within the active category and keep the Workspace depth (`pageNext` and `pagePrevious` preserve `depth`).
- `Top` is unconditionally available and returns to the Gateway.
- The orientation bar already resolves a Workspace destination and label.
Movement is lightweight and reversible: the control enters the Workspace, `Up` returns to the same Dashboard, and neither writes anything (Section 3.4).

## 8. Acceptance tests required before this capability is considered implemented

**Controller**
1. `openWorkspace()` from a project at Dashboard depth sets depth to `"workspace"` and leaves the project object unchanged.
2. `openWorkspace()` called with no object, a category object, or any depth other than `"dashboard"` throws.
3. After `openWorkspace()`, `goUp()` returns to `"dashboard"` with the same object.

**Dashboard**
4. The resolved Dashboard presents exactly one control that opens the Workspace; it names no section; Missing, Invalid and Duplicate presentations contain no such control.
5. Rendering, repeated or not, never invokes `onOpenWorkspace`; only activating the control does, once per activation.
6. Boundary of `DashboardView`, tested with a stubbed `onOpenWorkspace`: a spy on every `NavigationController` action method records zero calls across rendering and across activation of the control, and the stub is invoked exactly once per activation.
6a. Wiring, as an automated integration test: the callback is built where `CommandCenterView` wires it, in a form that can be exercised without Obsidian (for example an extracted function), and activating the control calls a spy on `openWorkspace()` exactly once and leaves the state at Workspace depth for the same project. The runtime check of test 21 additionally verifies the transition in Obsidian; it does not substitute for this test, because a runtime check cannot establish how many controller calls occurred.
7. No other element of the resolved Dashboard content is interactive (the orientation controls are unaffected), and no section-specific destination exists on the Dashboard.

**Workspace presentation**
8. The identity header shows `name` and `status` and remains while sections change.
9. Purpose, Description and Focus are separate, labeled, distinguishable elements at every status; tier fields appear only at their tiers (as WP16 tests 1 to 4).
10. Where Things Stand is present at every status, invents nothing, and does not repeat `status` or `focus`.
11. `blockers: null` and `[]` present the same no-blockers state; a non-empty array lists every blocker.
12. `progress` is labeled user-maintained; the AI Progress Estimate, when present, is labeled AI-generated and an estimate and is distinguishable from the other three categories of ACP-015 Section 4.
13. When no estimate can be produced, the Workspace states so and shows no value or placeholder number.
14. No staleness, recency or age text is rendered from `last_updated`.
15. When the open project's record becomes Missing, Invalid or Duplicate, the Workspace presents that condition with the same wording as the Dashboard, and `Up` and `Top` remain available.
16. Entering and leaving the Workspace writes nothing to any record.
17. With a project open at Workspace depth, `<<` and `>>` offer only sibling projects present in the validated record set, and keep the Workspace depth.
18. Section navigation does not change `NavigationState`, keeps no history, and resets on entry and on project change.
19. Each render resolves the record afresh and no copy is cached.

**Flags and Where Left Off (consuming the ACP-018 and ACP-019 read boundaries)**
- F1. The Flags element shows the `proposed` and `active` Flags returned by the ACP-018 read boundary and no other source, prominently within Where Things Stand and not as a subsection.
- F2. A `proposed` Flag is labeled AI-proposed, with its AI or Agent source shown where known.
- F3. A Flag whose conversion or downgrade confirmation is outstanding is presented as such, never as `converted`, and stays visible.
- F4. "No active Flags" appears only when the source was read successfully and found none; an unreadable source, which includes an unavailable permission under ACP-018 D-7, is reported as unreadable and never as an empty result; unresolved Flag-record conditions are shown.
- F5. Resolved, dismissed and converted Flags are absent from the active view, and nothing deletes or hides their records.
- F6. Flags are presented separately from `ProjectRecord.blockers`; a non-empty `blockers` array is prominent within Where Things Stand.
- F7. For Where Left Off, an established result shows the current entry with its recording time and source label; "none recorded" appears only when the source was read successfully and no unresolved condition could conceal an entry; an indeterminate result is stated as such; unresolved conditions appear alongside an established entry; an unreadable source is reported.
- F8. An AI- or Agent-recorded entry is labeled with its source and not presented as the owner's; entries are shown as stored, with any recorded facts, interpretations and recommendations keeping their labels, and the Workspace adds no summary, interpretation or completion; Where Left Off, Next Action, `progress` and the estimate are separate labeled elements; nothing is derived from `last_updated`, `next_action`, `progress` or the estimate.
- F9. Neither provider is written to, and the Workspace creates, edits, disposes or corrects no Flag or entry (tested with stubs).
- F10. Unless D-3 is ruled (b), the Dashboard shows no Flags or Where Left Off element as a result of WP17 and gains no navigation to individual Flags or entries.
F1 to F10 require the ACP-018 and ACP-019 providers (Section 5.4).

**End to end (WP12 acceptance condition)**
20. Automated: Project List, Dashboard, Workspace, `Up`, the same Dashboard.
21. Runtime check by Kurt in Obsidian of the same path.

Tests 12 and 13 cannot be completed until Track B defines the contract.

## 9. Rulings

Kurt adopted all recommended rulings on 2026-12-06.

| ID | Ruling |
|---|---|
| D-1 | One `openWorkspace()` controller action with the precondition and throw behavior of Section 2.2. |
| D-2 | One Dashboard control, resolved state only, with `onOpenWorkspace` added to `DashboardView`'s existing constructor; the controller injection is unchanged. |
| D-3 | Dashboard obligations R222 and R766 (Section 5.3) are outstanding Dashboard work, specified separately; WP17 is not widened. |
| D-4 | Workspace sections now limited to the header, Where Things Stand (with Flags and Where Left Off, Section 5), and the triad and reference; every other requirement is disposed of by name in Section 6.1. |
| D-5 | No supporting indicators beside the estimate in WP17; a later amendment only if Track B defines observable indicators (Section 4, item 4). |
| D-6 | R247 and R248 (editing, owner override) deferred; WP17 specifies no editing (Section 6.1). |
| D-7 | Sequencing (Section 5.4): the ACP-018 and ACP-019 provider work packages precede WP17 implementation, which stays one package and begins only when Track B is defined and both providers are complete. |

WP17 remains one implementation package. It waits for Track B and for both provider work packages, and no part of it is implemented separately (Sections 0 and 5.4).

## 10. Non-goals and notes (non-binding)

- No visual specification: layout, typography, color, iconography, exact copy and control placement are implementation choices, except where a binding rule is stated.
- Expected touch set: `src/navigation/navigation-controller.ts`, `src/views/dashboard-view.ts`, `src/navigation/command-center-view.ts`, a new `src/views/workspace-view.ts`, and their tests. WP16 forbade touching the controller and `CommandCenterView` for its own scope; WP17 is authorized to, within this list only.
- The Workspace container must be suppressed by `enterNewProject()` like the other persistent containers.
- On acceptance, the Documentation Synchronization Protocol was applied to the Master Implementation Index, the Repository File Index, SESSION_START and the Portfolio Map, and WP16 was annotated as Section 2.4 sets out (its original text is unchanged). On implementation, the same pass applies again.

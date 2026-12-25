---
type: master-index
phase: 4
status: living document — updated as each new WP closes
date: 2026-09-16
last_updated: 2026-12-08
---

# Phase 4 — Master Implementation Index

**Read this second, immediately after `SESSION_START.md` and before beginning or continuing any Phase 4 work package (the full reading order is in `docs/indexes/CC_Repository File Index.md`, Section 1).** It is the table of contents for all implementation work: what exists, what governs it, what depends on what, and what is still open.

**Current governing documents, in order of authority:**

1. Phase 3 Architecture Record (frozen historical record)
2. Phase 4 WP specifications
3. This Master Implementation Index (includes the Phase 4 ACP registry)
4. `docs/indexes/CC_Repository File Index.md` — the complete, living map of every authoritative file in the repository
5. Implementation Notes
6. Clean revised Phase 4 Matrix, including Step 65 incorporations
7. UI Architecture Specification (living document, actively reconciled against the Matrix)
8. Accepted ACP standalone records (`docs/architecture/ACP-*.md`)

These are maintained consistently with `SESSION_START.md` Section 7.

**Rule inherited from Phase 3, unchanged in Phase 4:** any implementation-discovered conflict with a frozen decision is raised as a new ACP, never silently resolved. ACP numbering is continuous across Phase 3 and Phase 4 (Phase 3 closed at ACP-007; Phase 4 begins at ACP-008).

---

## Work Package Log

### WP10 — Implementation Foundation

- **Purpose:** define the implementation environment (target platform, technology stack, repository structure, data persistence strategy, development workflow) required to build the frozen Phase 3 architecture. Establishes environment, not application content.
- **Governing Phase 3 sections:** all of Phase 3 (this WP defines *how* the whole record gets built, not one section of it).
- **Files created:** `Phase 4 - WP10 Implementation Foundation Specification.md` (specification document only; no source files — this WP predates any code).
- **ACPs referenced:** ACP-008 (Metadata Cache timing vs. the "never cached" derivation rule) — raised and resolved within this WP.
- **Dependencies:** none upstream (first Phase 4 package). Everything else in Phase 4 depends on this WP's environment decisions.
- **Status:** Closed — approved and frozen.
- **Integrated commit (human repository integration):** ecf36b1

### WP11 — Project Record Data Layer

- **Purpose:** implement the `ProjectRecord` type and its tiered validation rules — the data layer every screen and the AI observation surface will eventually read from. First item in WP10's defined dependency order.
- **Governing Phase 3 sections:** Section B (Final Data Model) in full; also implements the ACP-003 extension (`last_updated` required from `planned` onward) and the ACP-002 stable-identity requirement (`project_id`).
- **Files created:**
  - `src/data/project-record.ts` — `ProjectRecord` type, `ProjectStatus`/`ProgressValue` enums, `validateProjectRecord()`, `hasNoBlockers()`
  - `tests/data/project-record.test.ts` — 26 tests, covering every tier boundary and field rule
  - Repository infrastructure (not tied to this WP specifically, but introduced alongside it): `package.json`, `package-lock.json`, `tsconfig.json`, `manifest.json`, `esbuild.config.mjs`, `.gitignore`, `README.md`
- **ACPs referenced:** none raised. No new decision was required — every validation rule traces directly to an existing Section B rule.
- **Dependencies:** WP10 (environment/stack decisions). Depended on by: every future WP that reads or writes a Project Record (WP12 orientation element, WP13 Gateway and Project List implementation, and later Dashboard, Workspace, and AI observation work).
- **Status:** Closed. Verified — 26/26 tests passing, `tsc --noEmit --strict` clean, both confirmed by actual execution, not asserted.
- **Integrated commit (human repository integration):** 48b6413
- **Documentation status:** `docs/architecture/` contains the Phase 1 Assessment, Phase 3 Architecture Record, Phase 2 UI Architecture Specification (v1.0), and Phase 4 ACP decision records. WP10's requirement that documentation live alongside implementation is satisfied.

### WP12 — Persistent Orientation Element

- **Purpose:** implement the persistent orientation element defined by Phase 3 Section C — sibling-resolution and object-based paging logic, `Up`/`Top` availability and destination logic, center label content resolution, and the Obsidian-runtime rendering, interaction, and coordination layer (Step 5, delivered as Slices 1–8B).
- **Governing Phase 3 sections:** Section C (Final Navigation Model) in full; also implements ACP-004 (object-based paging, not screen-based) and ACP-007 (the `Up` component and Workspace→Dashboard behavior).
- **Files created:**
  - `src/navigation/orientation.ts` — current-object/project sibling paging, paging/up/top resolution, label resolution, and the `CurrentObject`/`NavigationDestination`/`Depth` types (Steps 1–4)
  - `src/navigation/navigation-controller.ts` — `NavigationController`, `NavigationState`, `NavigationAvailability`, `ProjectRecordProvider` (Slices 2–4)
  - `src/navigation/orientation-bar.ts` — `OrientationBarComponent` (Slices 4–5, coordination updated at Slice 7)
  - `src/navigation/navigation-inspector.ts` — `NavigationInspector`, a passive diagnostic view (Slice 6)
  - `src/navigation/command-center-view.ts` — `CommandCenterView`, `COMMAND_CENTER_VIEW_TYPE` (Slice 7)
  - `src/main.ts` — plugin scaffold, view registration, command/activation (Slices 1, 8A, 8B)
  - Corresponding test files: `tests/navigation/orientation.test.ts`, `tests/navigation/navigation-controller.test.ts`
  - Full per-step/per-slice breakdown, including individual commit hashes: `docs/implementation/CC_Phase 4_WP12 Implementation Notes.md`
- **ACPs referenced:** ACP-004 (withdrawn — corrected by the object-based paging rule), ACP-007 (accepted — added the `Up` component).
- **Dependencies:** WP10 (environment), WP11 (`ProjectRecord`/`ProjectStatus` types, read-only). Depended on by: WP13's Gateway-centered root navigation and Project List implementation.
- **Status:** Closed (Kurt, 2026-11-13). The orientation and navigation foundation is implemented and verified on `main` at commit `018a8ac`: `tsc --noEmit` clean and 199/199 tests passing, with Slice 9A (user verification) passed and the orientation label reviewed by Kurt in Obsidian. Slice 9B was retired without being executed, because its procedure predates ACP-009, ACP-010, ACP-012 and ACP-017 (see the notice at the top of `docs/verification/WP12 Step 5 - Slice 9B Framework Verification Protocol.md`). Existing automated tests cover the applicable navigation behavior under the accepted architecture; the two Section 5 rendering checks (5.1 and 5.2) have no automated equivalent. Kurt explicitly waived the original Baseline Freeze requirement that both Slice 9A and Slice 9B pass; this disposition does not declare a separate Baseline Freeze event. The `goUp()` Workspace → Dashboard step is not a WP12 task: it is carried as a Workspace acceptance condition (see Project Workspace under Outstanding Items). *Historical record: before closure this entry read "Code-complete through Slice 8B. Not yet closed — Slice 9A complete and passing; Slice 9B and the Baseline Freeze not yet executed", with the `goUp()` enabled-path gap awaiting a disposition decision.*
- **Integrated commits (human repository integration):** see `docs/implementation/CC_Phase 4_WP12 Implementation Notes.md` for the complete per-step/per-slice commit history (13 commits total, Step 1 through Slice 8B).

### WP13 — Gateway Root Navigation and New Project Entry Point

- **Purpose:** establish Gateway as the authoritative Command Center root navigation surface, provide the six authoritative Gateway destinations, establish the New Project workflow entry point, and retire the former Category Screen once the ACP-011 retirement boundary was satisfied.
- **Governing architecture:** ACP-011, ACP-012, ACP-013, and the UI Architecture Specification's Entry → Gateway → Project List → Project Dashboard → Project Workspace hierarchy.
- **Files created / implemented:**
  - `src/views/gateway-view.ts` — Gateway root surface with the six authoritative destinations defined by ACP-011
  - `src/views/project-list-view.ts` — existing Project List mechanism used by the status-mapped Gateway destinations
  - `src/views/new-project-view.ts` — New Project workflow entry-point shell governed by ACP-013
  - `src/navigation/command-center-view.ts` — Gateway and Project List construction/mounting coordination
  - Category Screen implementation and test removed after the ACP-011 retirement trigger was satisfied
  - `docs/architecture/ACP-013 — New Project Representation and Navigation Lifecycle.md` — accepted New Project lifecycle decision record
- **ACPs referenced:** ACP-011, ACP-012, ACP-013.
- **Dependencies:** WP12 navigation foundation and WP11 Project Record/status model. Gateway uses the existing Project List mechanism rather than introducing a second status/navigation model.
- **Status:** Gateway root navigation and the New Project entry-point shell are implemented. Automated verification has passed. Full New Project workflow/content remains future work.
- **Integrated implementation commits:** Gateway `631ad97`; New Project entry point `849fc7a`; Category Screen retirement `12725f3`.

### WP14 — Obsidian ProjectRecordProvider

- **Purpose:** replace the stub `ProjectRecordProvider` with a real, read-only, Obsidian-backed implementation, and establish `purpose`/`description` as universal-tier `ProjectRecord` fields per ACP-014.
- **Governing architecture:** ACP-014, and Phase 3's `ProjectRecord` data model as extended by it.
- **Files created / implemented:**
  - `src/integration/obsidian-project-record-provider.ts` — real Obsidian frontmatter/MetadataCache-backed `ProjectRecordProvider`, with validation and duplicate-`project_id` exclusion
  - `src/data/project-record.ts` — `purpose`/`description` added as required universal-tier fields, validated by `validateProjectRecord()`
  - `docs/specifications/CC_Phase 4_WP14 Obsidian ProjectRecordProvider Specification.md` — governing specification
  - `docs/architecture/ACP-014 — Purpose and Description Metadata Representation.md` — accepted Purpose/Description metadata decision record
- **ACPs referenced:** ACP-014.
- **Dependencies:** WP11 `ProjectRecord` data model; WP13's Gateway and Project List, which consume this provider in place of the earlier stub. Depended on by: Project Dashboard, Project Workspace, and any future work reading live `ProjectRecord` data.
- **Status:** Implemented and verified on live `main`. `tsc --noEmit` clean; full test suite passing, including `project-record.test.ts` and `obsidian-project-record-provider.test.ts`.
- **Integrated implementation commits:** ACP-014 acceptance/implementation `19457a0`; provider implementation `606f954`.

### WP15 — Project Dashboard: ProjectRecord Resolution and Presentation

- **Purpose:** implement Dashboard's resolution of a requested `project_id` (Missing/Invalid/Duplicate, per ACP-016) and Dashboard's presentation of each condition. Scoped to this "Track A" only — AI Progress Estimate (ACP-015, "Track B") is a separate, still-unresolved Dashboard dependency, named but not specified by this work package.
- **Governing architecture:** ACP-016 (primary), Phase 3 Architecture Record Section D (Project Dashboard, WP5) and Section E (AI Observation Boundary, as an acceptance constraint, not altered).
- **Specification:** `docs/specifications/CC_Phase 4_WP15 Dashboard Implementation Specification.md` — accepted 2026-10-02, after four drafting rounds each independently reviewed against the live repository and ACP-016's text.
- **Implemented mechanism:** `resolveProjectRecord(project_id)` on `ObsidianProjectRecordProvider`, returning a `ResolutionResult` (exported from the provider module) of `resolved`, `missing`, `invalid` (with the candidate path and the complete issues array), or `duplicate` (with every colliding path). It reuses the existing `discoverCandidates()`/`excludeDuplicateIds()` private methods rather than re-implementing discovery or duplicate detection, preserves the duplicate-before-validity ordering (an otherwise-valid candidate sharing an ID with an invalid one resolves to `duplicate`, not `resolved`), and keeps no cache. `getProjectRecords()`'s existing contract and all its passing tests are unaffected.
- **ACPs referenced:** ACP-016 (implemented by this WP); ACP-015 (named as a related, non-blocking dependency — see the specification's `relates_to`).
- **Dependencies:** WP14's provider (extended, not replaced); WP11's already-exported `ValidationIssue`/`ValidationResult` types, confirmed suitable for this use without modification. Depended on by: the AI observation surface, if/when Section E's invalid-absence observation is implemented, since it will need the same diagnostic data this WP exposes.
- **Implementation:** `src/integration/obsidian-project-record-provider.ts` (`resolveProjectRecord()`, `ResolutionResult`); `src/views/dashboard-view.ts` (new — unresolved-state presentation for Missing, Invalid, and Duplicate; it takes an injected resolver, reads but never mutates `NavigationController` state, has no `onStateChange` dependency, and keeps no resolution history); `src/navigation/command-center-view.ts` (wiring — the Dashboard container is constructed at the composition root, rendered by the existing `onStateChange` coordinator, and suppressed/restored with the other persistent containers during the New Project swap, since New Project sits outside `NavigationState` per ACP-013). Tests: the six WP15 §6 acceptance tests in `tests/integration/obsidian-project-record-provider.test.ts`, and `tests/views/dashboard-view.test.ts`.
- **Status:** Implemented (2026-10-07). Verified by actual execution: `tsc --noEmit` clean, build succeeds, 161/161 tests passing. No test exercises `CommandCenterView` itself, so the wiring was verified by type-checking, review, and a manual run inside Obsidian (2026-10-08, all five Gateway categories reaching the Dashboard placeholder), not by an automated test. At the time of WP15, the Dashboard view's `resolved` branch was a deliberately deferred placeholder; WP16 has since replaced it (see the WP16 entry).
- **Explicitly out of scope / not yet decided:** normal (resolved) Dashboard content per Phase 3 Section D, which remains later Dashboard work; AI Progress Estimate's derivation (Track B, separate). Unresolved-state layout, copy, and component structure were implementation choices within WP15 §3.6, not architectural locks.

### WP16 — Project Dashboard: Core Content (Resolved-State Presentation)

- **Purpose:** specify the Dashboard's resolved-state presentation from the existing `ProjectRecord` only (replacing WP15's deferred "Dashboard content pending." placeholder), and refine the Invalid presentation so Section E's invalid-absence acceptance conditions can be demonstrated.
- **Governing architecture:** the approved scope document `CC_Working_Notes/CC — Dashboard Core-Content Specification Scope 2026-10-09.md`; Phase 3 Section D (Project Dashboard) and Section E (AI Observation Boundary, unaltered); ACP-014 (Purpose and Description); ACP-016 (dual acceptance constraint, invalid-absence side); ACP-015 (Track B, named and deferred).
- **Specification:** `docs/specifications/CC_Phase 4_WP16 Dashboard Core-Content Specification.md` — accepted 2026-10-10 after three rounds of independent review.
- **Specified mechanism:** `DashboardView`'s resolved and Invalid branches only. Content is tiered by status: identity, a distinct Purpose/Description/Focus triad, a Where Things Stand section derived only from `milestone`, `progress`, `next_action`, `blockers`, and `last_updated` and retained at every status, and `repo_reference` at `current` as plain text. The Invalid presentation distinguishes absence from malformation and names the tier rule from a fixed field-to-tier map, with no change to `ResolutionResult`. No change to the provider, `CurrentObject`, `NavigationController`, `orientation.ts`, or `CommandCenterView`.
- **Dependencies:** WP15 (`DashboardView`, `resolveProjectRecord()`, unchanged); WP11's `ProjectRecord` and `validateProjectRecord()` (unchanged).
- **Status:** Implemented. Specification accepted 2026-10-10. Step 1 (the refined Invalid presentation, WP16 §3) is on `main` in commit `9574983`; Step 2 (the resolved-state presentation, WP16 §2) is on `main` in commit `d287dec`, together with the Gateway layout and UI pass 1 (see the next entry). Verified by execution on the pushed `main`: `tsc --noEmit` clean, build succeeds, 183/183 tests passing, including the WP16 acceptance tests and the style guards in `tests/views/dashboard-view.test.ts`. No test exercises `CommandCenterView` itself; Kurt reviewed the screens in Obsidian after UI pass 1 and reported that the UI looks and works much better. The readiness prerequisite was cleared on 2026-10-10 (WP16 Section 9). Two decisions remain open for Kurt at closure; see Outstanding Items. *(Update: Blockers was resolved by Kurt's ruling of 2026-10-31; staleness remains open.)*
- **Explicitly deferred:** Attention (R582), navigation to Workspace sections (R587), the Dashboard-to-Workspace action (R589), the AI Progress Estimate and its placeholder (R802, Track B), Section E staleness, non-status adaptation (R584), the AI-maintained side of R586, and the Dashboard/Workspace boundary questions (R316, R318/R151, R587 against the hub rule, R783).

### WP17 — Project Workspace (specification accepted; implementation pending)

- **Purpose:** specify the Dashboard-to-Workspace action and the Project Workspace's presentation from the same `ProjectRecord` as the Dashboard, together with the Workspace presentation of the AI Progress Estimate, Flags and Where Left Off.
- **Governing architecture:** the approved scope note `CC_Working_Notes/CC - Project Workspace Specification Scope 2026-12-01.md`; the four Dashboard/Workspace boundary rulings (`CC_Working_Notes/` boundary reconciliation note, Section 12); ACP-007, ACP-014 to ACP-017; ACP-018 (Flags) and ACP-019 (Where Left Off).
- **Specification:** `docs/specifications/CC_Phase 4_WP17 Project Workspace Specification.md` — accepted 2026-12-06 after four drafting rounds, each independently reviewed by GPT.
- **Specified mechanism:** one `openWorkspace()` controller action; one Dashboard control wired by an injected `onOpenWorkspace` callback; a Workspace view presenting an identity header, the Purpose/Description/Focus triad and reference, and Where Things Stand (record fields, the estimate's presentation, Flags and Where Left Off from the ACP-018 and ACP-019 read boundaries); WP16 Section 2.7 amended by annotation.
- **Dependencies:** WP16; ACP-015 (the estimate; Track B); the ACP-018 and ACP-019 provider work packages (WP18 implemented 2026-12-21; WP19 scope approved 2026-12-24, specification not yet drafted).
- **Status:** Specification accepted (2026-12-06). Implementation has not begun and is blocked. WP17 is one implementation package that begins only when Track B's derivation contract is explicit and acceptance-testable and both provider work packages are complete; no part of it is implemented separately.
- **Explicitly out of scope:** the estimate's derivation (Track B), `ProjectRecord` schema changes, staleness, Attention (R582), the other Workspace sections, per-type Workspaces, editing (R247, R248), and the Dashboard presentation of Flags and Where Left Off (R222, R766).

### WP18 — Flags Provider (specification accepted; implemented, not yet wired to a view)

- **Purpose:** specify the Flag record type and validator (host-independent) and the read-only Obsidian-backed Flags provider that ACP-018 requires, so the Dashboard and the Workspace can read Flags without ever presenting an unreadable source as empty.
- **Governing architecture:** ACP-018; the approved scope note `CC_Working_Notes/CC - Flags Provider Specification Scope 2026-12-08.md`; the WP14 and WP15 provider pattern.
- **Specification:** `docs/specifications/CC_Phase 4_WP18 Flags Provider Specification.md` — accepted 2026-12-10 after four drafting rounds, each independently reviewed by GPT. Kurt adopted all twelve rulings (D-1 to D-12) as recommended, and on 2026-12-12 adopted an amendment to D-6.
- **Specified mechanism:** new files only (`src/data/flag-record.ts`, `src/integration/obsidian-flag-provider.ts` and a test file for each). One Markdown note per Flag, discovered by a `flag_id` key, with `flag_`-prefixed keys and an append-only event list in frontmatter; the state is derived from the events and checked against the stored `flag_state`; ACP-018's source-kind restrictions are enforced and entitlement is not. An asynchronous read-only provider (D-6 amendment, 2026-12-12: detecting malformed frontmatter requires raw file reads, limited to files whose section metadata suggests it) with `getFlagsForProject()`, `getFlagReport()` and `resolveFlag()`: an unreadable source yields `complete: false` or `unreadable`, never an empty or Missing result, and Flags whose project does not resolve are reported, never dropped. No existing source file changes.
- **Dependencies:** ACP-018; WP11's `ProjectRecord` and `validateProjectRecord()` and the WP14/WP15 provider (all unchanged); consumed by WP17.
- **Status:** Specification accepted (2026-12-10); D-6 amended (2026-12-12); Obsidian runtime checks completed (2026-12-19, specification Section 8). Implemented on `main` (data layer, commit `7fa88d0`, 2026-12-20; provider, commit `9361aff`, 2026-12-21): `tsc --noEmit` clean and 306/306 tests passing (the existing 199 plus 107 new). Not wired to any view and not exercised in live Obsidian; both belong to the Dashboard and WP17 work.
- **Explicitly out of scope:** views and navigation, any write path, authorization enforcement, Project History integration, CC Search, Attention, a durable Blocker record, WP19 (Where Left Off provider) and Track B.

### UI pass 1 — Layout and readability (not a work package; recorded 2026-10-20)

> **Historical state:** the Orientation Bar order recorded in this pass was superseded by UI pass 2 below. The original record is retained unchanged.


- **Purpose:** correct the layout and readability of the screens after Kurt's review in Obsidian found the persistent pieces laid out side by side, unstyled orientation controls, a diagnostic box on every screen, and unreadable project-list rows. Layout and readability only; no behavior, navigation, or architecture change.
- **Governing sources:** UI Architecture Specification v1.0 (the orientation element is "a header positioned at the top of the screen," and nothing else is persistent); the Gateway Implementation Specification (the six destinations and their order, and the layout recorded in its Section 3.1).
- **Delivered (commit `d287dec`, with WP16 Step 2):** `CommandCenterView`'s root is one vertical column; `OrientationBarComponent` is a compact header strip in the specified order (`<<`, label, `>>`, `Up`, `Top`) whose label truncates instead of overflowing; the Gateway is a centered three-by-two grid; `ProjectListView` rows use Obsidian theme variables, show a readable name over a muted focus line, and never shrink below their text; the Navigation Inspector is hidden by default through `SHOW_DIAGNOSTIC_INSPECTOR = false` in `command-center-view.ts` (the component and its tests are unchanged).
- **Verification:** `tsc --noEmit` clean, build succeeds, 183/183 tests on `main`. The root layout and the hidden inspector live in `CommandCenterView`, which has no unit test; they were verified by Kurt's review in Obsidian.
- **Not covered:** the New Project screen, which is a separate flow and was not changed.


### UI pass 2 — Orientation Bar refinement (recorded 2026-10-27)

- **Purpose:** refine the Orientation Bar's control order and spacing after review. This was a visual-only adjustment; the button set, disabled states, and click behavior were unchanged.
- **Delivered (commit `46257cff2080deac1924f2ae5cb0815af5fb9aa0`):** control order is `[<<] [Up] label [Top] [>>]`, superseding UI pass 1's earlier header-strip order. All four buttons use padding `0.55rem 1.1rem`, font size `1.05rem`, and minimum width `3.25rem`.
- **Verification:** TypeScript clean; 184/184 tests passing.
- **Historical note:** UI pass 1's original order remains recorded above as the state delivered at that time. This entry records the later replacement; the earlier record is not rewritten.

### UI pass 3 — Entry and Gateway sizing (recorded 2026-10-28)

- **Purpose:** improve the visual scale and usability of the Entry button and Gateway destinations. No navigation or architectural behavior changed.
- **Delivered (commit `b48c22d5016c9694d4c0a12ce7d9390eabfe8aa9`):**
  - Entry button: padding `4.5rem 3.8rem`, font size `clamp(1.8rem, 3.2vw, 2.4rem)`, minimum width `340px`, maximum width `90%`.
  - Gateway: six equal buttons in a three-by-two grid; columns `15rem` (previously `11rem`), gap `1.8rem`, button padding `2rem 1.25rem`, font size `1.15rem`, minimum height `110px`.
- **Verification:** TypeScript clean; build succeeds; 185/185 tests passing. Kurt reviewed both screens in Obsidian. The Entry button has no automated test.

### Navigation change — Up returns to the Project List (ACP-017; not a work package; recorded 2026-11-11)

- **Purpose:** give a direct route from an individual project back to the Project List it was opened from. Navigation behavior only.
- **Governing sources:** ACP-017 (accepted 2026-11-11); ACP-007 (extended, not withdrawn); Phase 3 Section C (annotated).
- **Delivered (commit `40bd854c8d24e8f64aaa566b9772688e91607149`):** `resolveUp` returns the Project List destination (`{depth: "list", object: {kind: "category", category}}`) for a project at Dashboard depth, using the category the project was opened from. Workspace → Dashboard is unchanged; the Project List and Gateway stay disabled. `Top`, `<<`/`>>` and `goUp()`'s logic are unchanged (controller comments and its error message were updated).
- **Verification:** `tsc --noEmit` clean, 193/193 tests (the Dashboard-disabled tests were replaced; new unit and controller tests cover every category, the originating drawer, `Up` disabled at the Project List, `Top`, reopening a project after going up, and paging followed by `Up`; one misleading controller test title was corrected). Runtime verification: Dashboard → Project List behavior was also confirmed in Obsidian.
- **Not covered:** the Workspace → Dashboard step remains unreachable through any controller action and is verified only by the `resolveUp` unit tests.

### Orientation label — project names and Gateway gate names (not a work package; recorded 2026-11-13)

- **Purpose:** complete the WP12 center label: show the project's name (the WP12 Orientation Element Specification says the label uses `ProjectRecord.name` when a project is the current object), and show the Gateway gate the user entered rather than the raw status word.
- **Governing sources:** WP12 Orientation Element Specification (center label content); ACP-011 (Gateway destination-to-status mapping); Kurt's decision (2026-11-12) that the label shows the gate entered, capitalized. No ACP: no frozen or accepted text fixes the label wording.
- **Delivered (commit `018a8ac`):** `OrientationBarComponent` takes a read-only `resolveProjectName` function, supplied by `CommandCenterView` from `provider.resolveProjectRecord()`; only a resolved record supplies a name. For a missing, invalid or duplicate record the label falls back to the stable `project_id` — a deliberate choice, since the specification is silent on that case and no name is fabricated. `resolveLabel()` remains a pure formatter. `GATE_NAME` in `src/navigation/orientation.ts` maps each ProjectStatus to its gate name (Current, Planning, Ideas, Ongoing, Archive); a test checks it against the Gateway destination labels. Navigation state is unchanged: no destination is stored, and no object kind or depth is added.
- **Verification:** `tsc --noEmit` clean, 199/199 tests. Kurt reviewed the labels in Obsidian.
- **Not covered:** `CommandCenterView` has no automated test; its wiring is verified by type-checking, review and the Obsidian run. The label adds one uncached provider scan per render at project depth.
- **New Project:** outside `NavigationState` (ACP-013) with the orientation bar hidden; unaffected.

### Portfolio Map — Repository-root reference aid (verified locally, 2026-10-31)

- **Role:** visual navigation and reference aid only. The Canvas does not establish architecture, replace authoritative documentation, or alter the required reading sequence.
- **Update:** the existing Canvas was updated locally. Existing card colors, horizontal positions, and widths were preserved; the update added/adjusted the planned navigation references and connections.
- **Verification:** 19 cards; 18 connections; 28 links checked; all links resolve; no card overlaps; IDs and connections are valid.
- **Output SHA-256:** `3d130379fdfc9acbbc126dd0706cad2145dc0b170c1c13fbf2af4ab6871e00b5`.
- **Repository status:** verified in the local vault/repository, but not yet committed or pushed to `main`. This is an integration step, not an outstanding implementation or verification defect.
- **Later state (2026-11-19):** the Map has since been committed, expanded and kept current at Kurt's standing instruction (2026-11-18). As of this date it has 29 cards and 28 connections, links every Markdown document under `docs/` and `CC_Working_Notes/`, shows WP12 as closed and the Dashboard–Workspace reconciliation as current work, and points to the roadmap currently being worked from. Empty files are deleted when found. The 2026-10-31 figures and the "not yet committed" statement above are historical.
- **Maintenance (2026-11-21):** per Kurt's instruction, the Map is maintained in the same synchronization pass as `SESSION_START.md` and the indexes (`SESSION_START.md` Section 5, "Portfolio Map maintenance"). AI collaborators use it as a quick reference; the Main repository remains the sole source of truth. The Role statement above (a reference aid, not an architectural authority) is unchanged.


---

## Dependency Graph (current)

```text
WP10 — Implementation Foundation
  ↓
WP11 — Project Record Data Layer
  ↓
WP12 — Persistent Orientation Element
  ↓
WP13 — Gateway Root Navigation + New Project Entry Point
  ↓
WP14 — Obsidian ProjectRecordProvider
  ↓
Project List
  ↓
WP15 — Dashboard ProjectRecord Resolution and Presentation (implemented)
  ↓
WP16 — Dashboard Core Content (implemented)
  ↓
Project Dashboard (remaining deferred content: Track B, Attention, navigation)
  ↓
Project Workspace
  ↓
AI observation surface
```

WP12 is closed (see its entry above). Before closure it was code-complete through Slice 8B with Slice 9B and the Baseline Freeze disposition outstanding; that earlier state never blocked the already-implemented WP13 Gateway and New Project work.

WP13 establishes the Gateway/root-navigation layer and New Project entry point. WP14 replaces the stub provider consumed by that layer with a real, read-only Obsidian-backed provider. The full New Project workflow/content, Project Dashboard, Project Workspace, and AI observation surface remain downstream work.

**ACP-015**, accepted 2026-09-30, is an architecture-only decision (no work package, no code) and is not a node in this dependency graph. It governs a Dashboard/Workspace prerequisite: it is a named blocking dependency for any future Dashboard or Workspace work package that implements the "AI Progress Estimate" requirement, and it is tracked as such under Outstanding Items below rather than in this graph.

**ACP-016**, accepted 2026-10-01, is likewise an architecture-only decision (no work package, no code) and is not a node in this dependency graph. It governs a second, independent Dashboard prerequisite — the Missing/Invalid/Duplicate resolution taxonomy and its data-layer/presentation requirements — tracked under Outstanding Items below. ACP-015 and ACP-016 are both blocking dependencies for the same future Dashboard work package but resolve different questions; neither supersedes or depends on the other.

---

## ACP Registry (Phase 4 portion — continues Phase 3's numbering)

| ACP | Raised in | Status | Resolution |
|---|---|---|---|
| ACP-008 | WP10 | Resolved — Accepted | Obsidian's Metadata Cache treated as platform-level read mechanism, not an application-level cache; Phase 3's "never cached" rule governs Command Center's own behavior only. |
| ACP-009 | WP11 | Resolved — Accepted and Implemented | `ProjectRecord.status` is aligned with the Phase 4 five-value project-status vocabulary: `possible \| planned \| current \| ongoing \| archived`. The Phase 3 `completed` value is retired. No automatic migration is required; no existing `completed` project records were found. Phase 3's historical Architecture Record remains unchanged. Ongoing/Archived do not create a new mandatory metadata tier, and existing project information is preserved across status transitions. |
| ACP-010 | WP12 | Resolved — Accepted | Category-level sibling paging is retired after Gateway introduction. The six Gateway destinations form a fixed navigation grid, not an ordered sibling sequence. Project-level sibling paging remains valid at Dashboard and Workspace depth. |
| ACP-011 | WP13 | Resolved — Accepted | Establishes the Gateway destination-to-view mapping: Current, Planning, Ongoing, and Archive resolve through the existing Project List mechanism using their corresponding ProjectStatus values; Ideas exposes `possible`-status ProjectRecords through that mechanism while remaining capable of containing pre-formal Idea content that is not a ProjectRecord; New Project resolves to a distinct workflow entry point. Establishes the Category Screen retirement trigger: eligible once Gateway provides equivalent access to all four status-mapped views and Ideas exposes `possible`-status records per this ACP. |
| ACP-012 | WP13 | Resolved — Accepted | Renames the existing navigation root depth from `Depth: "category"` to `Depth: "gateway"`, reflecting Gateway's replacement of the former Category Screen as the root navigation surface. Pure semantic rename — no additional navigation depth introduced; `CurrentObject.kind: "category"` and all other frozen navigation/status decisions (ACP-009, ACP-010, ACP-011) remain unchanged. |
| ACP-013 | WP13 | Resolved — Accepted | Establishes the representation and navigation lifecycle of the New Project entry point. New Project is a distinct workflow entry rather than a ProjectStatus or `NavigationState` destination. The initial implementation provides the workflow entry-point shell; the complete New Project fields/content and submission behavior remain future work. |
| ACP-014 | WP14 | Resolved — Accepted and Implemented | Establishes `purpose` and `description` as universal-tier `ProjectRecord` fields, required at every status alongside `project_id`, `name`, `status`, and `focus`. Implementation (data model, validator, provider mapping, test fixtures) is complete and independently verified on live `main`. |
| ACP-015 | Dashboard/Workspace reconciliation (no WP; architecture-only) | Resolved — Accepted | Establishes "AI Progress Estimate" (required by P4-R323 for Workspace and P4-R802 for Dashboard) as a distinct, non-authoritative AI-output category — separate from Phase 3 Section E's two existing AI observation types (staleness, invalid absence) rather than an addition to them, and separate from the user-maintained `ProjectRecord.progress` field. Must be labeled as an estimate, must never become authoritative Project Status, must remain subordinate to observable indicators per Category 35's P4-R496–499, and must fail honestly rather than fabricate a value when available information is insufficient. Reconciles P4-R323/P4-R802 with Section E and with Category 35/18's previously unconnected AI-estimate safeguards. Deliberately leaves the exact derivation method and permitted inputs to the Dashboard/Workspace implementation specifications; any specification that includes the estimate must define them explicitly and acceptance-testably before implementation begins, while a specification that explicitly excludes it is not blocked by that requirement (SESSION_START.md ruling, 2026-10-10). Phase 3 Section E was annotated to reflect this ACP on 2026-10-10; its original wording is unchanged. |
| ACP-016 | Dashboard reconciliation (no WP; architecture-only) | Resolved — Accepted | Resolves P4-R797/P4-R798 (Dashboard presentation of a missing/invalid ProjectRecord), OPEN since before Step 65. Establishes a three-way resolution taxonomy for a requested `project_id` — Missing (no identifiable resource), Invalid (one resource, fails validity), Duplicate identity (more than one resource, a relational uniqueness failure distinct from either) — describing the underlying data condition, not merely Dashboard's ability to produce a record. Assigns resolution ownership to the provider/data layer; `CurrentObject` is unchanged and carries no resolution state; no historical/cause information is required by the resolution mechanism. Requires the data layer to expose per-`project_id` resolution condition plus sufficient diagnostic detail for Invalid and Duplicate (interface/mechanism not chosen). Requires Dashboard to present an honest, explicit unresolved state distinguishing all three conditions with condition-specific diagnostics (visual layout and interaction behavior not chosen). Confirms no amendment to Phase 3 Section E; identifies that Section E's existing invalid-absence observation capability is currently unimplementable under the provider's exclude-and-warn behavior, and makes unblocking it an explicit acceptance constraint on the eventual Dashboard implementation specification, alongside P4-R797/P4-R798 themselves. |
| ACP-017 | WP12 navigation (no WP; architecture-only) | Resolved — Accepted | Extends `Up` (ACP-007): for a project at Dashboard depth, `Up` returns to the Project List of the category the project was opened from (navigation context carried by the project `CurrentObject`; no navigation history, no new state, not a lookup of the project's current status). Workspace → Dashboard is unchanged; `Up` stays disabled at the Project List and Gateway; `Top`, sibling paging (`<<`/`>>`) and the depth model are unchanged. Supersedes Phase 3 Section C's "no return to Project List or Category" statement and the Project Dashboard row of its disabled-state table, for the Project Dashboard only. Phase 3 Section C was annotated to reflect this ACP on 2026-11-11; its original wording is unchanged. |
| ACP-018 | Flags (no WP; architecture-only) | Resolved — Accepted | Establishes the source, record form and read boundary of Flags (P4-R114, R321, R222; no accepted source existed). Each Flag is its own durable Markdown record, discovered by a `flag_id` key, with its own schema and validator and a project-tie key that is not `project_id`, so the existing `ProjectRecord` discovery is not disturbed; there is no `ProjectRecord` field and no change to the frozen schema. Records carry an append-only, attributable event history; the states are proposed, active, dismissed, resolved and converted. The owner holds authority, delegable for dismissal, resolution and reopening but not for conversion to a Blocker. AI at the Propose level creates proposed Flags and writes nothing to accepted Flags. Flag-to-Blocker conversion and downgrade are manual, owner-controlled and recorded in two steps, with no automatic coupling to `ProjectRecord.blockers`. One read-only provider capability serves the Dashboard and the Workspace, is not an authorization grant, and never presents an unreadable source as empty. Downstream obligations: CC Search (R570), Project History integration (R549), Blocker prominence (R267). A durable Blocker record is left open. No Phase 3 wording is superseded. |
| ACP-019 | Where Left Off (no WP; architecture-only) | Resolved — Accepted | Establishes the source, record form and read boundary of Where Left Off (P4-R309, R323, R766; no accepted source existed). Each recorded Where Left Off is its own durable Markdown record, one note per entry in an append-only series per project, discovered by a `leftoff_id` key, with its own schema and validator and a project-tie key that is not `project_id`; there is no `ProjectRecord` field and no change to the frozen schema. Entries are never edited or deleted: a correction is a new entry whose `corrects_leftoff_id` field names the entry it corrects, and the current entry is the latest valid one that nothing corrects. The owner or an authorized participant may record an entry; AI and Agent recording is designated at the Update level with explicit write authority, takes effect immediately, is always labeled with its AI or Agent source, and is correctable by the owner. The read result reports whether the source was read, whether the current entry is established, none recorded or indeterminate, and any unresolved conditions, and never presents an unreadable source as empty. One read-only provider serves the Dashboard and the Workspace and is not an authorization grant. Where Left Off does not depend on a Handover record type, and the AI-generated re-entry briefing stays deferred. Downstream obligations: Project History integration (R549, R598, R600, R745, R748). No Phase 3 wording is superseded. |

*(ACP-001 through ACP-007 belong to Phase 3 and are recorded in full in the Phase 3 Architecture Record's own registry — not duplicated here to avoid two sources of truth for the same resolutions. This table only tracks ACPs raised during Phase 4 implementation work. Full Phase 4 ACP decision records are maintained separately under `docs/architecture/ACP-*.md`.)*

---

## Outstanding Items (not ACPs — pending actions)

> The Portfolio Map update is implemented and locally verified (2026-10-31). Its remaining local Git integration is recorded in the Portfolio Map entry above; it is not an open implementation item.


- **WP12 closure:** Resolved (2026-11-13). WP12 is closed; see its entry above. Slice 9B was retired without execution, and Kurt waived the Baseline Freeze requirement that both Slice 9A and Slice 9B pass; no separate Baseline Freeze event was declared. The one carried item, the Workspace → Dashboard step of `Up`, is recorded as an acceptance condition under Project Workspace below.
- **New Project:** implement the complete workflow/content beyond the current ACP-013 entry-point shell.
- **Ideas:** define and implement the future pre-formal Ideas representation and its relationship to the existing `possible`-status Project List.
- **Project Dashboard:** WP15 (ACP-016's "Track A" — ProjectRecord resolution/presentation) is implemented: `resolveProjectRecord()`, Dashboard's unresolved-state rendering, and the six required acceptance tests are in place. Remaining before Dashboard is fully implemented: (a) WP16 (accepted 2026-10-10) is implemented: the resolved-state core content and the refined Invalid presentation are on `main`, and the remaining Dashboard work is what WP16 explicitly defers: Attention (R582), navigation to Workspace sections (R587), the Dashboard-to-Workspace action (R589), and staleness; (b) ACP-015's "Track B" — AI Progress Estimate's derivation method and inputs remain unresolved, likely requiring its own evidence-first decision process before it can be specified at all. Track A and Track B are independent; Track A did not wait on Track B. Specification and implementation of the resolved-state core content: `docs/specifications/CC_Phase 4_WP16 Dashboard Core-Content Specification.md`, bounded by `CC_Working_Notes/CC — Dashboard Core-Content Specification Scope 2026-10-09.md`.
- **WP16 closure — decisions for Kurt:** (1) Blockers — **resolved by Kurt's ruling (2026-10-31).** WP16 decision D2 governs the Dashboard's presentation of `blockers` for Planned and Current projects: `blockers: null` and `blockers: []` are each presented as an explicit "No blockers." statement, and a non-empty array displays its blocker entries. `null` and `[]` remain distinct values in the `ProjectRecord`; they are not normalized or rewritten. UI Architecture Specification v1.0 Section 6 ("shown only when present"; absence should "read as calm") is unchanged and now carries a clarification recording D2. The Dashboard implementation already follows D2. `hasNoBlockers()` in `src/data/project-record.ts` keeps its intentional record-level behavior (true only for an explicit `null`, not the Dashboard's presentation state) and requires no code change; no production code calls it. (2) Staleness. The same UI specification requires a stale dashboard to be visually distinguishable from a current one; WP16 defers staleness because Phase 3 leaves the threshold undefined. Staleness remains unresolved and needs its own decision.
- **Documentation — Document D (Steps 43–49):** Resolved (2026-10-13). P4-R797 and P4-R798 are annotated in place as resolved by ACP-016 and WP15; their original wording is preserved.
- **Documentation — WP15 specification frontmatter:** Resolved (2026-10-13). The `work_package` value is quoted so the frontmatter is valid YAML, and the ACP-015 filename reference is corrected; scope is unchanged.
- **Core evolution and older-record compatibility:** P4-R729 (Foundation) requires core evolution to support older records that lack subsequently introduced fields or structures; P4-R730 (Foundation) requires structural data migrations to be explicit, deterministic, and inspectable; P4-R731 (Foundation) expects significant migrations to preserve a record of what was changed and why. The current `ObsidianProjectRecordProvider` deliberately applies strict validation with no defaults, no inference, and no repair (WP14 specification §5) and excludes any candidate that fails validation. That behavior is intentional and remains in force; it is distinct from the core's longer-term compatibility obligation, for which no accepted ACP or specification yet defines how it is to be satisfied (Matrix Document B, Category 58, defers only migration tooling, Core versioning, and compatibility matrices). Open design questions: which layer owns migration policy, when migration occurs, how original data is protected or recovered, and how migration outcomes are inspected. This is a general architectural conformance item. It is not a request to repair, migrate, or special-case any particular example project or record, and no implementation is implied.
- **Project Workspace:** implement the downstream workspace surface. Also subject to ACP-015's AI Progress Estimate definition requirement (P4-R323). **Acceptance condition carried from WP12 (Kurt, 2026-11-13):** when the Workspace-entry action exists, verify end to end, by automated test and a runtime check in Obsidian, Project List → Dashboard → Workspace → `Up` → the same Dashboard. Until then the Workspace → Dashboard step of `Up` is covered only by the `resolveUp` unit tests. **Specification:** WP17, accepted 2026-12-06; implementation waits for Track B and for the ACP-018 and ACP-019 provider work packages.
- **Dashboard presentation of Flags and Where Left Off (R222, R766):** outstanding Dashboard work that WP16 did not cover and WP17 does not include (Kurt's ruling, 2026-12-06). To be specified separately once the ACP-018 and ACP-019 providers exist; it must not introduce section-specific Dashboard navigation (R587 ruling).
- **Flags provider (ACP-018):** implementation specification and work package for the Flag record type, validator and read-only provider; a prerequisite of WP17 implementation. Work package WP18; its specification scope note was approved by Kurt on 2026-12-08 (`CC_Working_Notes/CC - Flags Provider Specification Scope 2026-12-08.md`); the specification (`docs/specifications/CC_Phase 4_WP18 Flags Provider Specification.md`) was accepted by Kurt on 2026-12-10 after four drafting rounds, each independently reviewed by GPT. Implemented on 2026-12-20 and 2026-12-21 (commits `7fa88d0` and `9361aff`; 306/306 tests); the Obsidian runtime checks were completed on 2026-12-19 (specification Section 8); D-6 was amended on 2026-12-12 (asynchronous methods; raw reads limited to files whose section metadata suggests malformed leading frontmatter); WP19 is independent.
- **Where Left Off provider (ACP-019):** implementation specification and work package for the entry record type, validator and read-only provider; a prerequisite of WP17 implementation. Work package WP19 (numbering approved by Kurt on 2026-12-08), independent of WP18 and undertaken in either order; its specification scope note was approved by Kurt on 2026-12-24 (`CC_Working_Notes/CC - Where Left Off Provider Specification Scope 2026-12-24.md`); the specification is the next step.
- **Dashboard/Workspace requirement reconciliation:** the later Dashboard/Workspace architecture (Categories 43, 44, 50, and 63, and Phase 3, under which the architecture must never force a user through Workspace just to check status) is the governing model. Older Matrix requirements phrase project access in terms of a "Project Workspace" that predates that split and must be reconciled against it. To be tracked as one reconciliation, in two groups. *Navigation:* P4-R149, P4-R161, and P4-R316 say selecting a project opens its Project Workspace. Under the governing model, selection leads to the Dashboard and Workspace is reached from it (P4-R589), so read literally these three requirements conflict with the accepted architecture, because they imply that selection bypasses the Dashboard. They must be interpreted against the governing model, not applied as written. *Information access:* P4-R150 (identity and operational state in one primary view), P4-R151, and P4-R318 (Purpose, Description, Focus, and related fields accessible from the "primary workspace") require interpretation against the Dashboard's role, not automatic replacement. The remaining boundary questions (P4-R587 against Phase 3's navigation-hub rule, and P4-R783) are recorded in `CC_Working_Notes/CC — Dashboard Core-Content Specification Scope 2026-10-09.md` §6. "Dashboard" in Categories 15–16 means the Home Screen (the Gateway), not the Project Dashboard. Traceability to the original requirement IDs is preserved; the historical Matrix text is not rewritten and accepted decisions are not reopened; the ACP process applies if a new architectural decision is required. This must be settled before the Workspace specification; it does not gate WP16 implementation. *Conflict 1 ruled (Kurt, 2026-11-15): Option 1A, Interpret, extended to the exit statements P4-R156, P4-R162 and P4-R326. Annotations were applied (2026-11-15) to P4-R149, P4-R161, P4-R316, the unnumbered Category 8 Foundation bullet and those three exit statements, with the original wording unchanged and no ACP. Conflicts 2 and 4 remain open. Evidence and rulings: `CC_Working_Notes/CC — Dashboard-Workspace Boundary Reconciliation — Evidence and Decision Scope 2026-11-14.md`.* *Conflict 3 ruled (Kurt, 2026-11-16): Option 3A with 3C. Phase 3's single, uniform Dashboard-to-Workspace transition stands, and no section menu or navigation hub is introduced. P4-R587's literal wording of direct navigation from the Dashboard to individual resources is not met, and section-specific links would need a separate ACP. WP16 §2.7 stays in force until the Dashboard-to-Workspace action (R589) is specified, and that specification will amend §2.7 explicitly. P4-R587 was annotated (2026-11-16), with the original wording unchanged and no ACP. As of this record Conflicts 2 and 4 remain open. Evidence and rulings: `CC_Working_Notes/CC — Dashboard-Workspace Boundary Reconciliation — Evidence and Decision Scope 2026-11-14.md`.* *Conflict 2 ruled (Kurt, 2026-11-26): Option 2B. The Dashboard and the Workspace both present project information backed by the same ProjectRecord, with no competing copy; the Workspace has a project identity header and its own Where Things Stand (R317, R321 to R323) and keeps the access obligations of R150, R151 and R318; WP6's "reads project_id only from WP1" is read as identifying WP1 as the authoritative source of the project's identity, choosing the source reading over the field reading, with no new data ownership or write permission and no ACP. Conflict 4 ruled (Kurt, 2026-11-26): Option 4B. One AI Progress Estimate and one derivation contract (Track B, still undefined); the Dashboard displays it (R802) identified as AI-generated and as an estimate, and the Workspace's Where Things Stand presents the same estimate (R323) preserving the four-way distinction of ACP-015 section 4; whether and how supporting indicators are shown beside it is left to the Workspace specification; R783 is read as concerning responsibilities. All four conflicts are now ruled, and this supersedes the earlier statement that Conflicts 2 and 4 remain open. Annotations were applied (2026-11-30) to P4-R150, R151, R318, R322, R323 and R783 (Conflict 2) and to P4-R323, R783 and R802 (Conflict 4), with the original wording unchanged. The rulings establish boundaries; they do not define the Workspace layout, the sources of Flags and Where Left Off, or the estimate's implementation. The Workspace specification may now be derived from the four rulings. Evidence and rulings: `CC_Working_Notes/CC — Dashboard-Workspace Boundary Reconciliation — Evidence and Decision Scope 2026-11-14.md`.*
- **Project Workspace specification (WP17) scope:** approved by Kurt (2026-12-01); scope note `CC_Working_Notes/CC - Project Workspace Specification Scope 2026-12-01.md`. Kurt ruled (2026-12-01) that WP17 is one implementation package that includes the AI Progress Estimate presentation required by ruling 4B, and that its implementation does not begin until Track B's derivation method and permitted inputs are explicit and acceptance-testable; the specification itself may be drafted and accepted before then.
- **Flags and Where Left Off sources (WP17 prerequisite):** the evidence and decision-scope note `CC_Working_Notes/CC - Flags and Where Left Off Source Evidence and Decision Scope 2026-12-02.md` and the two requirements inventories (`CC_Working_Notes/CC - Flags Requirements Inventory 2026-12-02.md` and `CC_Working_Notes/CC - Where Left Off Requirements Inventory 2026-12-02.md`) were approved by Kurt (2026-12-02). The evidence note is approved as to its scope only; each inventory is approved as the requirements reference and review baseline for its ACP and decides no record design. No accepted source, record type or implementation for Flags or for Where Left Off was found in the repository sources searched (git history and the Obsidian vault contents were not searched). Two separate ACPs follow, Flags first. The inventories also record that R222 (Flags) and R766 (Where Left Off) are Dashboard display needs that no current work package covers. ACP-018 (Flags) was accepted by Kurt on 2026-12-05, so the Flags source is decided; ACP-019 (Where Left Off) was accepted by Kurt on 2026-12-06, so that source is decided too. The WP17 specification was accepted by Kurt on 2026-12-06; nothing is implemented.
- **AI observation surface:** implement the downstream AI observation/collaboration surface.
- **Phase 3 Section E reconciliation:** Resolved (2026-10-10). A current-state annotation per ACP-015 was added directly beneath the Section E heading in the Phase 3 Architecture Record. Section E's original wording is unchanged, per the historical-preservation rule.

---

## How to Use This Index

Before starting any new work package: read this index top to bottom, confirm the dependency graph shows your target WP's prerequisites as Closed or otherwise explicitly available for the intended work, then read the specific Phase 3 section(s), Phase 4 specification(s), and accepted ACP record(s) your WP governs before writing anything.

After implementing a work package: update this index to reflect what actually exists, what the work package itself built, what it depends on, what now depends on it, and what remains open. Add any new ACPs to the registry above. Update the corresponding Portfolio Map card in the same pass (`SESSION_START.md` Section 5, "Portfolio Map maintenance").

**Standing rule:** whenever a new ACP is accepted, update this index and `SESSION_START.md`'s ACP registry (Section 16) together, in the same pass as the ACP document itself — not as separate, later follow-ups. This index has twice fallen out of sync with an already-accepted, already-implemented decision (WP14/ACP-014, then again briefly with ACP-015) because the index update was treated as a deferred step rather than part of accepting the ACP.

**Historical preservation rule:** implementation history remains historical. Do not rewrite older Implementation Notes, the frozen Phase 3 Architecture Record, or other historical records merely to make them match the current architecture. Current-state reconciliation belongs in this index and in the appropriate current governing document. If a historical document contains a current implementation instruction that has become stale, correct that instruction only when its role requires it; do not rewrite historical facts.

This index does not restate Phase 3, WP specifications, ACP decision records, or the UI Architecture Specification — it points to where each decision lives and confirms what has actually been built against them. If this index and the underlying files ever disagree, the underlying authoritative files are authoritative; that disagreement itself should be corrected here, not treated as a reason to trust this index over the actual repository state.
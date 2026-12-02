---
type: working-note
status: APPROVED by Kurt, 2026-12-01 (Revision 3, after two rounds of independent review by GPT). Scope boundary only; decides no architecture.
date: 2026-12-01
authority: Kurt (decisions); this note is not authoritative
baseline: Command_Center main at 5afe605c7208db44e99b1a9ae2f0ec2b9ff6eb9f (source last changed in 018a8ac; tsc clean, 199/199 tests, re-run 2026-12-01)
work_package: WP17 (next free Phase 4 number; no WP17 exists in the repository; not to be confused with Phase 3's WP6, the Workspace Entry Point)
---

# Command Center - Project Workspace Specification: Scope and Source Requirements

## 1. Purpose

Bound the next work package: the Project Workspace specification. It follows the WP15 and WP16 precedent: this scope note first, then drafting rounds each independently reviewed against the live repository, then acceptance, then implementation.

This note records which accepted requirements the specification covers, which it defers, and which questions it must decide explicitly rather than by implication. It is the scope boundary, not the specification.

## 2. Governing sources

- Phase 3 Architecture Record: Section A (hierarchy, data ownership), Section C (navigation, `Up`), Section D (WP5 Dashboard, WP6 Workspace Entry Point). Original wording is never rewritten; annotations only.
- UI Architecture Specification v1.0, Sections 1 to 3 (Section 3 lists workspace navigation as dynamic, scoped to the open project, and excludes global switchers).
- Phase 4 Matrix, Document A: Category 8 (R149-R156), Category 24 (R316-R326), Category 43/44 (R578-R592), Category 50 (R655-R656), Category 63 (R774-R784), R802; also Category 4 (R114, active Flags prominence), Category 18 (R247-R257, editing and permissions), Category 19 (R258-R268, Flags and Blockers) and Category 35 (R497-R499, observable indicators against AI estimates). Documents B, C and D as read in full.
- ACP-007 and ACP-017 (`Up`), ACP-014 (Purpose and Description), ACP-015 (AI Progress Estimate), ACP-016 (resolution).
- WP15 and WP16 specifications (WP16 Section 2.7 in particular).
- Boundary reconciliation note dated 2026-11-14: Section 12 (four rulings), Section 3 (three readings of WP6), Section 13 (extra evidence).

## 3. Boundaries already ruled (not reopened)

1. Selecting a project opens the Dashboard; the Workspace is reached from it. `Up`: Workspace to its Dashboard (ACP-007), Dashboard to its Project List (ACP-017).
2. Option 2B: Dashboard and Workspace present information backed by the same ProjectRecord, with no competing copy. The Workspace has an identity header (R317) and its own Where Things Stand (R322, R323, R321), and keeps the access obligations of R150, R151 and R318. WP6's "reads project_id only from WP1" is read as naming WP1 the source of identity. Flags and Where Left Off are not ProjectRecord fields; the specification decides their sources without changing the frozen schema or ownership boundaries.
3. Options 3A and 3C: one single, uniform Dashboard-to-Workspace transition carrying the project identity and no section-specific destination; no section menu or hub; section navigation is inside the Workspace. R587's literal wording is not met. WP16 Section 2.7 stays in force until the Dashboard-to-Workspace action (R589) is specified, and that specification must amend Section 2.7 explicitly. Placement of the remaining resources, including Handovers, is left to the Workspace specification.
4. Option 4B: one AI Progress Estimate and one derivation contract (Track B, undefined). The Workspace shows the same estimate and preserves the four-way distinction of ACP-015 Section 4; the honest-failure rule (Section 5) carries forward; whether supporting indicators appear beside it is left to the specification.

The rulings set boundaries. They do not define the Workspace layout, the sources of Flags and Where Left Off, or the estimate's derivation.

## 4. Requirement dispositions

| Requirement | Disposition |
|---|---|
| R317 | In scope: identity header clearly identifying the selected project. |
| R150, R151, R318 | In scope: access to Purpose, Description, Focus; Status, Milestone, Progress; Next Action; Flags and Blockers, as ruled in 2B. |
| R321, R322 | In scope: Where Things Stand as one operational section, Flags and Blockers part of it, no artificial subdivision. |
| R323 | In scope: Where Left Off, Next Action and the AI Progress Estimate. Per ruling 4B the Workspace presents the estimate; Track B remains a prerequisite to implementation readiness (Decision A). |
| R497, R498, R499 | In scope as constraints on the estimate: observable indicators distinguished from the estimate, the estimate labelled as an estimate, observable indicators favored over a single synthetic score. |
| R589, R784 | In scope: the single Dashboard-to-Workspace action; lightweight and reversible movement. |
| R156, R162, R326 | In scope as already ruled (return to the project's Dashboard via `Up`); the specification must make it testable. |
| R590, R591, R324 | In scope: deeper access without overloading the Dashboard, without displaying everything at once, and navigation among Workspace sections. Which sections the specification names is Decision B. |
| R592 | In scope: project context preserved while moving among Workspace sections. What "context" means here must be stated by the specification. |
| R593, R594, R595, R255 | Explicit include-or-defer by name (Decision B): navigation between CC artifacts and external resources, Thread Reference metadata, handoff to external applications, an external open mechanism. |
| R247, R248 | Editing of CC-managed Workspace information and the owner's override of AI-generated operational information are not covered by the entry/exit rule (Section 5, item 1). Whether WP17 specifies any editing is part of Decision B. |
| R114, R258-R268, and the unnumbered Category 19 requirement that active Flags stay visible | Governing rules for Flags and Blockers, carried into Decision C. |
| R249, R250, R251, R252, R253, R254, R256, R257 | Governing rules, carried into Section 5 (items 7 to 10). They bind whatever the specification says about editing, AI-written information and external files. |
| R152, R153, R154, R155, R319, R320, R325 | Needs a ruling on how much to name. Document D (Category 8) records the Workspace layout, ecosystem, folder map and source-reference detail as still open; Document B (Category 63) defers per-project-type Workspaces. The specification either decides or defers each item by name. |
| R778, R780, R781, R782 | Expected deferred. Document B (Category 63) defers per-type Workspace implementations, scratch-space behavior and the full Edit Using mechanism. To be confirmed in review. |
| R774-R776, R779, R783 | Governing rules, not features: Dashboard orients, Workspace is for work; showing a ProjectRecord value on both is not duplication of responsibility (2B). |
| R655, R656 | Governing rules. |
| R802 | Dashboard side: not this work package (Dashboard estimate waits on Track B). |
| R582 (Attention) | Out of scope; ProjectRecord has no Attention concept. |
| R587 | Out of scope: ruled not met (3A with 3C). Section-specific links would need a separate ACP. |

## 5. Binding rules carried into the specification

1. Entry/exit read-only behavior: entering or leaving the Workspace writes nothing to any ProjectRecord field, including no `last_updated` refresh (Phase 3 WP6). This does not prohibit separately specified editing of CC-managed Workspace information (R247), and it does not give the Workspace write access to ProjectRecord.
2. Navigation changes come only from explicit user actions; a render or resolution outcome never causes a navigation-state change (SESSION_START Section 15). The new Dashboard-to-Workspace action will be the first controller action to reach Workspace depth.
3. No change to the frozen ProjectRecord schema; no competing copy of ProjectRecord data.
4. The Dashboard stays free of section-specific entry points; any Dashboard element invoking the transition carries no section-specific destination.
5. Anything shown that is AI-generated must stay distinguishable from user-maintained information, observable indicators and authoritative Project Status (ACP-015 Section 4). Failure to produce an estimate is shown honestly, never fabricated.
6. The WP16 Section 2.7 amendment is explicit: it names what changes in "no Dashboard-to-Workspace action" and in "`DashboardView` calls no `NavigationController` action method," and leaves the rest of Section 2.7 intact.
7. AI and owner-controlled information (R249-R252): authorized AI may create or update designated operational information, and AI-generated progress remains an estimate; AI recommendations to change owner-controlled information are never silently applied; the Project Owner keeps authority over project Status and major governance.
8. No source-code or external-file editing (R253, R254): the Workspace's core access functions never edit source code or manipulate authoritative external project files.
9. CC-managed information and externally managed artifacts are distinguishable in the UI (R256).
10. The access and editing model stays applicable to non-software projects (R257).
11. Historical records are annotated, never rewritten. An ACP is raised only if accepted architecture must change.

## 6. Decisions the specification (and Kurt) must make explicitly

**Decision A - the AI Progress Estimate.** Ruling 4B requires the Workspace to present the same estimate, with ACP-015's safeguards carried forward by this specification; WP16's exclusion of the Dashboard estimate does not override that later ruling. So WP17 includes the estimate's presentation, honest-failure behavior and the four-way distinction. SESSION_START (ruling of 2026-10-10) and ACP-015 then make Track B's derivation method and permitted inputs, explicit and acceptance-testable, a prerequisite to WP17's implementation readiness. The specification can be drafted and accepted before Track B, but must not be treated as implementation-ready until then. Only condition (a) of the readiness rule remains open; condition (b), the Phase 3 Section E annotation, was cleared on 2026-10-10. The accepted rule applies to a work package that includes the estimate, and keeps Track B separate from work that does not depend on it. **Ruling (Kurt, 2026-12-01):** WP17 is one implementation package. Its implementation does not begin until Track B's derivation method and permitted inputs are explicit and acceptance-testable. Selected parts of an unready WP17 are not implemented as a "staged" WP17. A separately scoped and authorized package that explicitly excludes the estimate remains possible only through a new decision by Kurt.

**Decision B - section set.** Which Workspace sections the specification names (R325 lists Files, Search, Decisions, Notes, History, Relationships, Seeds; R591 lists Files, Tasks, Decisions, AI/Threads, History, Sources) and which it defers; where Handovers go (3C); and, by name, R593, R594, R595, R255 (external resources, Thread Reference metadata, external handoff and open) and R247, R248 (editing and override), with R596 and R597 (Edit Using) expected deferred.

**Decision C - sources.** For Flags and for Where Left Off: where the data comes from, how it is associated with the selected project, and how it is presented, without a schema change. Active Flags must be prominent in the Workspace so they are unlikely to be overlooked or indefinitely deferred (R114, Category 4), and must remain visible rather than disappearing into ordinary notes (unnumbered Category 19 requirement, KEEP-Phase4); this is the Flags counterpart of R267. Governing rules (Category 19) that bind whatever source is chosen: a Flag is not a Blocker (R258-R260); authorized AI may raise Flags but must not classify one as a Blocker automatically (R261, R262); the Project Owner decides the disposition of significant Flags and Blockers (R263); a Flag may stay open and may be converted to a Blocker (R264, R265); significant history is preserved (R266); active Blockers are prominent in the Workspace (R267); resolved or dismissed Flags do not clutter the active Workspace but remain searchable and reachable through history (R268). Constraints from the repository: Document D leaves the Flags-to-Blockers mechanics open; Document B defers Flags filtering UI and AI-generated re-entry briefings. If a source needs a new persisted structure or ownership change, that raises the ACP question and the specification must stop and say so.

**Decision D - entry action.** Which Dashboard element or elements invoke the transition (3A allows more than one, none section-specific); the controller action; what is carried (project identity and the category context, per ACP-017's navigation context).

**Decision E - movement at Workspace depth.** Behavior of `<<` and `>>` (Phase 3 Section C: project siblings within the active category), `Up`, and `Top`; what "context preserved" means for R592; the orientation label at Workspace depth.

**Decision F - presentation.** Identity header content; empty-state presentation for statuses lacking operational fields (`possible`, `ongoing`, `archived`), following WP16's pattern; reuse of the WP16 D2 "No blockers" presentation; which parts are binding and which are implementation choices (following WP15 Section 3.6).

## 7. Out of scope unless Kurt says otherwise

Track B derivation; ProjectRecord schema changes; staleness; Attention (R582); R587's literal wording; per-type Workspaces; Edit Using and scratch space; visual theming; the file naming convention draft and the Decision Log question (pending decisions, not part of this work); syncing CC_AI_Studio and CC_Test_Lab documentation.

## 8. Acceptance conditions carried

- WP12 condition (Kurt, 2026-11-13): once the Workspace-entry action exists, verify by automated test and a runtime check in Obsidian: Project List, Dashboard, Workspace, `Up`, the same Dashboard.
- Track B's derivation contract, explicit and acceptance-testable, before WP17 is treated as implementation-ready (Decision A).
- The explicit WP16 Section 2.7 amendment (Section 5, item 6).
- On acceptance, the same-pass synchronization: the specification itself, the Master Implementation Index, the Repository File Index, SESSION_START where affected, and the Portfolio Map.

## 9. Process

The scope note was reviewed independently by GPT against the live repository (two rounds) and approved by Kurt on 2026-12-01. Next: specification drafting rounds, each independently reviewed against the live repo. Then Kurt's acceptance, implementation (after Track B, per Decision A), and a Codex audit after its allowance resets on 2026-12-11.

## 10. Verification note

Checked by Claude against the repository at the baseline commit: HEAD and working tree; source and tests unchanged since 018a8ac; `tsc --noEmit` clean and 199/199 tests passing; all four rulings recorded in the boundary note and Master Index; the Matrix annotations on the requirements in Section 4; no controller method reaches Workspace depth; no WP17 anywhere in the repository. Rounds 1 and 2 review by GPT: its points were checked against the repository text (4B ruling text, SESSION_START readiness paragraph, R247, R248, R255, R258-R268, R497-R499, R593-R597, R114, R249-R254, R256, R257, the unnumbered Category 19 requirement, the readiness-rule text and the cleared condition (b), and their categories) and adopted; Decision A was changed from a recommendation to exclude the estimate to inclusion with Track B as a readiness prerequisite, and then ruled by Kurt. GPT also checked the Matrix, SESSION_START and boundary-note text against main at 5afe605. Documents not read in full when this note was drafted: the Master Implementation Index body above its status tail, boundary note Sections 1, 2 and 4 to 11, ACP-007, WP16 beyond Section 2.7; the specification drafting rounds must read them against the exact repository text.

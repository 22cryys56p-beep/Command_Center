---
type: working-note
status: Verbatim record of a read-only audit by Copilot. Not authoritative and not edited. Claude's verification of it is in "CC - Repository Audit Draft 2026-12-19.md".
date: 2026-12-19
authority: Kurt (decisions); this note records what Copilot reported
baseline: Command_Center main at commit 491f021e48723e07b282bb1f5b3f9e3fff92b310, compared with the Codex audit of 2026-11-11 (commit 27ba74f) and the Near-Term Roadmap of 2026-11-12
---

# Copilot Audit - Full Report 2026-12-19

Kept exactly as Copilot returned it (its working narration is omitted). Verification notes: the report's "193/193 tests" finding in Section 5 is not a defect (see Finding 2 of the audit draft); its stale-passage finding in Section 5 is confirmed as lag (Finding 1).

## 1. Overall Assessment

The repository is on `main` at commit `491f021e48723e07b282bb1f5b3f9e3fff92b310`; `27ba74f` is confirmed as an ancestor. The worktree was clean.

Compared with the 2026-11-11 audit, the project has moved materially beyond Dashboard core implementation:

- Gateway, real ProjectRecord provider, Project List, Dashboard core, New Project shell, and ACP-017 `Up` behavior are implemented.
- ACP-018 and ACP-019 are accepted architecture decisions.
- WP17 is a complete accepted specification.
- WP18 is a complete accepted specification.
- Workspace and both provider implementations remain unimplemented.
- The implementation sequence is now governed by Track B and the WP18/WP19 provider prerequisites.

The 2026-11-11 audit stated that Dashboard and provider work was in place and Workspace was next. That remains the broad state, but the accepted scope has expanded to include Flags and Where Left Off before Workspace implementation.

## 2. What Is Now Implemented

**Working code**

- Plugin activation and single-view leaf reuse:
  - `main.ts`
- Gateway:
  - `gateway-view.ts`
  - Its six destinations are fixed by `GATEWAY_DESTINATIONS`.
- Project List:
  - `project-list-view.ts`
- Dashboard:
  - `dashboard-view.ts`
  - Implements resolved records, Missing/Invalid/Duplicate presentation, status-tier fields, blockers, and invalid wording.
- New Project shell:
  - `new-project-view.ts`
  - Includes Cancel, Submit, status selector, form extension region, and expansion-region extension point.
  - It deliberately contains no real provider or creation behavior.
- View coordination:
  - `command-center-view.ts`
  - Mounts Entry, Gateway, Project List, and Dashboard.
  - Implements New Project view suppression/restoration.
- Navigation:
  - `navigation-controller.ts`
  - `orientation.ts`
  - `orientation-bar.ts`
  - `navigation-inspector.ts`
  - `Depth` still includes `"workspace"`; no controller action produces it.
- Project data and provider:
  - `project-record.ts`
  - `obsidian-project-record-provider.ts`

**Tests**

The repository contains nine test files:

- `project-record.test.ts`
- `obsidian-project-record-provider.test.ts`
- `navigation-controller.test.ts`
- `orientation.test.ts`
- `orientation-bar.test.ts`
- `gateway-view.test.ts`
- `project-list-view.test.ts`
- `dashboard-view.test.ts`
- `new-project-view.test.ts`

**Accepted architecture/specification only**

- ACP-018, Flags:
  - `ACP-018 - Flags Durable Record and Read Boundary.md`
- ACP-019, Where Left Off:
  - `ACP-019 - Where Left Off Durable Record and Read Boundary.md`
- WP17 Workspace specification:
  - `CC_Phase 4_WP17 Project Workspace Specification.md`
- WP18 Flags provider specification:
  - `CC_Phase 4_WP18 Flags Provider Specification.md`
- Track B remains unresolved.
- No `src/data/flag-record.ts`, `src/integration/obsidian-flag-provider.ts`, Where Left Off provider, Workspace view, or Workspace navigation action exists.

## 3. Reconciliation With the 2026-11-12 Roadmap

| Roadmap step | Status | Evidence |
|---|---|---|
| 1. Dashboard/Workspace boundary reconciliation | Done, changed in scope | The reconciliation is recorded and WP17 has been accepted: `CC_Phase 4_WP17 Project Workspace Specification.md`. Its Section 0 says it defines the Dashboard-to-Workspace action. |
| 2. Dashboard deferred decisions | Partly done | Blockers and Dashboard core content are implemented. Staleness remains unresolved; Track B remains unresolved. WP16 states staleness remains deferred and WP17 says implementation waits for Track B: `CC_Phase 4_WP16 Dashboard Core-Content Specification.md`, `CC_Phase 4_WP17 Project Workspace Specification.md`. |
| 3. Workspace implementation specification | Done | WP17 was accepted 2026-12-06; implementation remains pending. |
| 4. Workspace implementation | Not done | No Workspace view or `openWorkspace()` action exists. `command-center-view.ts` has no Workspace mount. `navigation-controller.ts` has no action that produces `"workspace"` depth. |
| 5. Complete deferred Dashboard capabilities | Partly done | Core resolved and unresolved Dashboard content is implemented. Attention, staleness, AI estimate derivation/presentation implementation, and Dashboard Flags/Where Left Off presentation remain outstanding. |
| 6. New Project creation/persistence | Not done | `new-project-view.ts` states that no provider is supplied and “intake fields are not yet defined.” |
| 7. Future capability tracks | Changed, but still future | ACP-018/019 and WP17/WP18 add Flags and Where Left Off as immediate prerequisites. Ideas, Sources, Threads, Decisions, Tasks, History, Search, AI observation, and durable Blockers remain outside the implementation. |

## 4. Remaining Substantive Work

- Complete Kurt’s three WP18 runtime checks:
  - Section positions and 0-based lines.
  - `vault.cachedRead()` behavior and failed reads.
  - Leading blank lines before frontmatter delimiters.
  - `CC_Phase 4_WP18 Flags Provider Specification.md`
- Implement WP18: four intended files and tests.
- Specify and implement WP19 for Where Left Off.
- Define Track B: AI Progress Estimate derivation method and permitted inputs.
- Specify and implement Dashboard Flags and Where Left Off presentation.
- Implement WP17 as one package, including the Dashboard control, Workspace view, estimate presentation, Flags, Where Left Off, and end-to-end navigation.
- Implement the Dashboard-to-Workspace action and verify Project List → Dashboard → Workspace → `Up` → Dashboard.
- Resolve staleness and implement it.
- Implement Attention and downstream navigation only through later accepted work packages.
- Implement New Project creation/persistence.
- Implement broader Ideas, History, Search, durable Blockers, and AI/agent capability.

## 5. Findings Requiring Follow-Up

### Real documentation contradictions

1. `CC_Phase 4_Master Implementation Index.md` contains internally contradictory WP17 status text.

- It states: “**Specification:** ... WP17 ... — accepted 2026-12-06.”
- It also states later: “**Specification drafting is the next step; no WP17 specification exists yet.”  
- It also identifies an acceptance date of 2026-12-07.

The first and second passages directly conflict. The 2026-12-06 versus 2026-12-07 dates also conflict with the WP17 and implementation-sequence documents.

2. Test-count claims conflict across current documents.

- The Master Index says: “193/193 tests.”
- `CC_Phase 4_WP18 Flags Provider Specification.md` states: “the existing 199 tests.”

This is document drift unless the latter is an estimated future baseline. It was not executable verified here.

### Lag, not architectural conflict

- `CC_Phase 4_Master Implementation Index.md` retains some earlier unresolved-scope prose even while later accepted sections supersede it.
- WP17’s post-acceptance implementation status is consistently marked pending, matching the implementation sequence.
- ACP-018 and WP18 make a conservative ruling that Agents and External Systems cannot raise or write proposed Flags; ACP-018 does not explicitly settle that edge. This is an openly stated omission/interpretation, not a contradiction: `CC_Phase 4_WP18 Flags Provider Specification.md`.

## 6. Recommended Next Sequence

This is evidence-based sequence, not an architectural ruling:

1. **Complete WP18 runtime checks and implement WP18.** It is the first executable provider work package and has a complete accepted specification.
2. **Specify and implement WP19.** It is independent of WP18 and is the other prerequisite to WP17.
3. **Resolve and implement Track B only after preparing its evidence-first derivation decision.** It is explicitly required before WP17 implementation.
4. **Specify and implement the Dashboard amendment for R222 and R766.** It must consume both providers and must not add section-specific navigation.
5. **Implement WP17 as one package.** The action, Workspace view, estimate presentation, Flags, Where Left Off, and end-to-end acceptance test must not be staged.
6. **Complete remaining Dashboard deferred work and New Project persistence through separate accepted work packages.**

This follows `CC - Implementation Sequence 2026-12-06.md`.

**Could not verify:** suite pass/failure counts, Obsidian runtime behavior, WP18 implementation, WP19 implementation, Workspace runtime behavior, and whether there are uncommitted local changes outside Git status. No build or test suite was run.

---
type: working-note
status: DRAFT, not authoritative. A factual state-of-repository report intended as the basis of the next roadmap. Kurt decides whether it is accepted.
date: 2026-12-19
authority: Kurt (decisions); this note records evidence only and contains no ruling
baseline: Command_Center main at commit 491f021, compared with the Codex audit of 2026-11-11 (commit 27ba74f) and the Near-Term Roadmap of 2026-11-12
---

# Current Repository State - Audit Draft 2026-12-19

## 1. How this draft was produced
- The repository was audited read-only by Copilot, on the local clone, at commit `491f021`. Its full report is kept unedited in `Copilot Audit - Full report 2026-12-19.md`.
- Claude then checked the report against the repository text and ran mechanical checks on the same commit. Where this draft and the Copilot report differ, this draft records Claude's verification.
- The Codex audit that earlier audits relied on was not available for this one.

## 2. Overall assessment
- Since 2026-11-11 the project has moved from "Dashboard core is implemented, Workspace is next" to a larger accepted scope. Flags and Where Left Off are now accepted architecture (ACP-018, ACP-019), and WP17 (Workspace) and WP18 (Flags provider) are accepted specifications.
- Production code changed only slightly after the 2026-11-11 audit: the orientation and navigation slice, commit `018a8ac` (2026-11-12), touched five files under `src/` and `tests/` and raised the test count from 193 to 199. `src/` and `tests/` have been unchanged since that commit; the work since then is architecture, specification, indexes and tooling.
- Workspace, the Flags provider and the Where Left Off provider are not implemented. WP17 implementation is blocked on Track B and on both provider work packages.

## 3. What exists
**Implemented and tested (13 production TypeScript files, 9 test files)**
- Plugin activation and single-view leaf reuse (`main.ts`).
- Gateway, Project List, Dashboard and the New Project shell (the shell has no provider and no persistence).
- View coordination (`command-center-view.ts`).
- Navigation: controller, orientation, orientation bar and inspector. The `workspace` depth exists in the types, but no controller action produces it.
- Project data and the read-only Obsidian project provider (`project-record.ts`, `obsidian-project-record-provider.ts`).

**Accepted architecture or specification only (no code)**
- ACP-018 (Flags) and ACP-019 (Where Left Off).
- WP17 Project Workspace specification (accepted 2026-12-06).
- WP18 Flags Provider specification (accepted 2026-12-10; D-6 amended 2026-12-12).
- The generated Matrix reference (`docs/indexes/matrix-reference/`, built by `scripts/build-matrix-reference.mjs`), which is tooling and documentation.
- Not present: `src/data/flag-record.ts`, `src/integration/obsidian-flag-provider.ts`, any Where Left Off provider, any Workspace view, any `openWorkspace()` action.

## 4. Mechanical checks (Claude, on commit 491f021)
- `tsc --noEmit`: clean.
- Tests: 199 of 199 pass (9 files).
- `node scripts/build-matrix-reference.mjs --check`: up to date (6 reference files).
- `Portfolio Map.canvas`: 31 cards, 30 connections; every link in the Map resolves.
- `docs/indexes/CC_Repository File Index.md` names every Markdown document under `docs/` and `CC_Working_Notes/`, except that it covers the Matrix folders by folder and the generated Matrix reference separately.
- The current WP17 and WP18 entries in `SESSION_START.md`, the Master Implementation Index and the Map agree. The Master Implementation Index nevertheless contained a stale outstanding-items passage about WP17 (Finding 1).

## 5. Reconciliation with the Near-Term Roadmap of 2026-11-12
| Step | Status | Evidence |
|---|---|---|
| 1. Dashboard/Workspace boundary reconciliation | Done | Recorded in the reconciliation note of 2026-11-14 and in the accepted WP17 specification. |
| 2. Dashboard deferred decisions | Partly done | Blockers and Dashboard core content are implemented. Staleness is unresolved. Track B (the AI Progress Estimate's derivation contract) is unresolved. |
| 3. Workspace implementation specification | Done | WP17 accepted 2026-12-06. |
| 4. Workspace implementation | Not done | No Workspace view or action exists; WP17 is blocked on Track B and the two providers. |
| 5. Complete deferred Dashboard capabilities | Partly done | Attention, staleness, estimate presentation, and Dashboard presentation of Flags and Where Left Off (R222, R766) remain outstanding. |
| 6. New Project creation/persistence | Not done | The shell states that no provider is supplied and intake fields are not yet defined. |
| 7. Future capability tracks | Future | Ideas, Sources, Threads, Decisions, Tasks, History, Search, broader AI/agent capability and durable Blockers remain outside the code. Flags and Where Left Off were added as immediate prerequisites of WP17. |

## 6. Remaining work and what blocks it
- **WP18 runtime checks (Kurt), as at the audited commit:** section positions with 0-based lines; `vault.cachedRead()` behavior and failed reads; leading blank lines before the opening delimiter. These were completed on 2026-12-19 (Section 9).
- **WP18 implementation:** four new files and tests, specified.
- **WP19 (Where Left Off provider):** no scope note and no specification yet; independent of WP18.
- **Track B:** unresolved; gates WP17 implementation only.
- **Dashboard amendment (R222, R766):** needs its own specification after both providers exist; it must add no section-specific Dashboard navigation.
- **WP17 implementation:** one package, begins when Track B is explicit and both providers are complete.
- **Other deferred work:** staleness, Attention, downstream navigation, New Project persistence, the broader tracks.
- **Pending decisions for Kurt:** the file naming convention draft (four questions); whether to delete `Decisions/Decision Log.md`.
- **Parked:** syncing the documentation of CC_AI_Studio and CC_Test_Lab, which are derived copies.

## 7. Findings
**Finding 1 - stale passage in the Master Implementation Index (lag, not an architectural conflict).** An outstanding-items passage in `docs/indexes/CC_Phase 4_Master Implementation Index.md` still reads "Specification drafting is the next step; no WP17 specification exists yet," and later says the WP17 specification "was accepted by Kurt on 2026-12-07." The WP17 specification itself, the index's own WP17 entry and `SESSION_START.md` all give 2026-12-06. The passage predates acceptance and carries the wrong date.

**Finding 2 - the Copilot report's test-count discrepancy is not a defect.** It reports "193/193 tests" in the Master Index against "199" in the WP18 specification. The 193 figure is a historical verification line from an earlier Dashboard slice; the entry for the orientation and navigation slice, closed on 2026-11-13 at commit `018a8ac`, records 199 of 199, and 199 is the current count.

**Recorded open edges (not defects).** These are boundaries the accepted records state openly. The ACPs leave them unsettled; the accepted WP18 specification settles its own behavior (D-5, D-10), and none of those rulings is reopened:
- ACP-018 does not say whether an Agent or External System source may raise a Flag. WP18 takes the conservative reading (they may not), ruled as D-5.
- ACP-018 has no event that withdraws a conversion determination, so one recorded in error cannot be backed out inside the record (WP18 D-10).
- Where AI recommendations about an already accepted Flag are held is left open by ACP-018 and by WP18.

## 8. Not verified
- Obsidian runtime behavior at the audited commit; Section 9 records what Kurt's later checks established and what remains unverified.
- Any implementation of WP18, WP19 or Workspace; none exists.
- Whether any local, uncommitted changes exist outside Git status.
- `CommandCenterView` has no automated test; its wiring is verified by type-checking and by use in Obsidian, as the Master Implementation Index already records.

## 9. Evidence added after the audited commit (2026-12-19)
- **WP18 runtime checks completed (Kurt).** Section positions are 0-based (a frontmatter block is a `yaml` section at line 0; an unclosed one is a `thematicBreak` at line 0). `vault.cachedRead()` returns the raw text of malformed notes with CRLF intact. A blank line before the opening `---` means Obsidian does not see frontmatter; Kurt ruled Option A (a documented limit of the Obsidian adapter). Recorded in WP18 Section 8.
- **Still not verified at runtime:** a rejected raw read (not reproducible in Obsidian; covered by unit tests with a rejecting fake) and a byte-order mark (not tested in Obsidian; covered by unit tests).
- **Finding 1 corrected.** The stale WP17 passage in the Master Implementation Index was corrected in the same synchronization pass that recorded these results.
- **Dependency note.** The Dashboard amendment (R222, R766) does not gate WP17 implementation; WP17 waits for Track B and both providers (WP17 Sections 5.3 and 5.4; Implementation Sequence 2026-12-06). Copilot's sequence placed the amendment before WP17 as a working order, not as a dependency.

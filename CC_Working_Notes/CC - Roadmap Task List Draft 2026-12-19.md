---
type: working-note
status: DRAFT, not authoritative. A summarized task list drawn from the audit of 2026-12-19. Kurt decides whether it becomes the active roadmap; until then the Near-Term Roadmap of 2026-11-12 and the Implementation Sequence of 2026-12-06 stand.
date: 2026-12-19
authority: Kurt (decisions); this note lists tasks and dependencies and makes no ruling
baseline: Command_Center main at commit 491f021
---

# Roadmap Task List - Draft 2026-12-19

Sources: `CC - Repository Audit Draft 2026-12-19.md`, `Copilot Audit - Full report 2026-12-19.md` and `CC - Implementation Sequence 2026-12-06.md`. The order below follows the Implementation Sequence note. Items without a dependency between them can run in either order.

## Do now (no dependencies)
- **Kurt: three Obsidian runtime checks for WP18** (specification Section 8): section positions are 0-based, `vault.cachedRead()` returns raw text and a failed read is reported, and leading blank lines before the opening `---` are handled. Gates WP18 implementation only.
- **WP19 (Where Left Off provider):** write the scope note, then the specification through the usual rounds, rulings and placement. Independent of WP18.
- **Track B:** start the evidence-first decision on the AI Progress Estimate's derivation method and permitted inputs. It gates WP17 only and may be the longest item.

## Next (after the checks)
- **WP18 implementation:** `src/data/flag-record.ts`, `src/integration/obsidian-flag-provider.ts` and their tests. Done when `tsc --noEmit` is clean, the build succeeds and the existing 199 tests plus the new tests pass.
- **WP19 implementation:** after its specification is accepted.

## Then
- **Dashboard amendment for R222 and R766:** its own specification, after both providers exist. Consumes both providers. Adds no section-specific Dashboard navigation.
- **WP17 implementation, as one package:** the Dashboard-to-Workspace action, the Workspace view, the estimate presentation, Flags and Where Left Off presentation, and the end-to-end check Project List to Dashboard to Workspace, then `Up`, back to the same Dashboard. Begins only when Track B is explicit and acceptance-testable and both providers are complete. No staged or partial implementation.

## Later
- **Dashboard deferred work:** staleness (parked), Attention (R582), approved downstream navigation. Each through its own bounded specification.
- **New Project creation and persistence:** a separate write-capable work package.
- **Future tracks:** Ideas, Sources, Threads, Decisions, Tasks, History, Search, a durable Blocker record, CC Search for Flags, an AI re-entry briefing, broader AI and agent capability, older-record compatibility.

## Open edges recorded in the accepted specifications (decisions, not defects)
- Whether Agent and External System sources may raise Flags (WP18 D-5 takes the conservative reading: they may not).
- No event withdraws a conversion determination (WP18 D-10).
- Where AI recommendations about an accepted Flag are held.

## Housekeeping
- Fix the stale WP17 passage in the Master Implementation Index (it still says no WP17 specification exists and gives 2026-12-07 as the acceptance date).
- Pending decisions for Kurt: the file naming convention draft (four questions); whether to delete `Decisions/Decision Log.md`.
- Parked: syncing the documentation of CC_AI_Studio and CC_Test_Lab (derived copies).
- If this list is adopted as the active roadmap, point the Portfolio Map at it.

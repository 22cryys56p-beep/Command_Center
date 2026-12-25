---
type: working-note
status: Active roadmap. Adopted by Kurt on 2026-12-20 as the roadmap currently worked from; it supersedes the Near-Term Roadmap of 2026-11-12. Its dependencies follow the Implementation Sequence of 2026-12-06 and the accepted specifications.
date: 2026-12-20 (adopted); first drawn up 2026-12-19
authority: Kurt (decisions); this note lists tasks and dependencies and makes no ruling
baseline: Command_Center main at commit 63018ed
---

# Near-Term Roadmap - 2026-12-20

Sources: `CC - Repository Audit Draft 2026-12-19.md`, `Copilot Audit - Full report 2026-12-19.md` and `CC - Implementation Sequence 2026-12-06.md`. The order below follows the Implementation Sequence note. Items without a dependency between them can run in either order.

## Done
- **2026-12-19, WP18 Obsidian runtime checks (Kurt).** Section positions are 0-based; `vault.cachedRead()` returns the raw text of malformed notes with CRLF intact; a blank line before the opening `---` means Obsidian does not see frontmatter, documented as a limit of the Obsidian adapter (Option A). A rejected raw read could not be provoked in Obsidian and a byte-order mark was not tested there; both are covered by unit tests in the specification. WP18 implementation is no longer blocked.
- **2026-12-19, stale WP17 passage in the Master Implementation Index corrected** (it said no WP17 specification existed and gave 2026-12-07 as the acceptance date).
- **2026-12-20 and 2026-12-21, WP18 implemented** (commits `7fa88d0` and `9361aff`): `src/data/flag-record.ts` and `src/integration/obsidian-flag-provider.ts` with their tests. `tsc --noEmit` is clean, the build succeeds, and 306 of 306 tests pass (the existing 199 plus 107 new). Not wired to any view and not yet exercised in live Obsidian; both belong to the Dashboard and WP17 work.

## Do now (no dependencies)
- **WP19 (Where Left Off provider):** the scope note was approved by Kurt on 2026-12-24 (`CC - Where Left Off Provider Specification Scope 2026-12-24.md`). Next: the specification through the usual rounds, rulings and placement. Independent of WP18.
- **Track B:** start the evidence-first decision on the AI Progress Estimate's derivation method and permitted inputs. It gates WP17 only and may be the longest item.

## Next
- **WP19 implementation:** after its specification is accepted.

## After both providers are complete (two separate branches; neither gates the other)
- **Dashboard amendment for R222 and R766:** its own specification and implementation. Needs both providers. Adds no section-specific Dashboard navigation. It is not a prerequisite for WP17 (WP17 Sections 5.3 and 5.4; Implementation Sequence 2026-12-06). Copilot's report placed it before WP17 as a working order, not as a dependency.
- **WP17 implementation, as one package:** the Dashboard-to-Workspace action, the Workspace view, the estimate presentation, Flags and Where Left Off presentation, and the end-to-end check Project List to Dashboard to Workspace, then `Up`, back to the same Dashboard. Needs both providers and Track B (explicit and acceptance-testable). It does not wait for the Dashboard amendment. No staged or partial implementation.

## Later
- **Dashboard deferred work:** staleness (parked), Attention (R582), approved downstream navigation. Each through its own bounded specification.
- **New Project creation and persistence:** a separate write-capable work package.
- **Future tracks:** Ideas, Sources, Threads, Decisions, Tasks, History, Search, a durable Blocker record, CC Search for Flags, an AI re-entry briefing, broader AI and agent capability, older-record compatibility.

## Open edges recorded in the accepted specifications (decisions, not defects)
- Whether Agent and External System sources may raise Flags (WP18 D-5 takes the conservative reading: they may not).
- No event withdraws a conversion determination (WP18 D-10).
- Where AI recommendations about an accepted Flag are held.

## Housekeeping
- Pending decisions for Kurt: the file naming convention draft (four questions); whether to delete `Decisions/Decision Log.md`.
- Parked: syncing the documentation of CC_AI_Studio and CC_Test_Lab (derived copies).

---
type: working-note
status: Working note, not authoritative. A sequencing aid that supplements the Near-Term Roadmap of 2026-11-12; Kurt decides whether it replaces any part of it.
date: 2026-12-06
authority: Kurt (decisions); this note records the order of work that follows from accepted decisions
baseline: Command_Center main after the acceptance of ACP-018, ACP-019 and the WP17 specification
---

# Implementation Sequence After WP17 Acceptance

## Where things stand
- WP17 (Project Workspace) specification: accepted 2026-12-06. Not implemented.
- ACP-018 (Flags) and ACP-019 (Where Left Off): accepted 2026-12-05 and 2026-12-06. Not implemented: no record types, validators or providers exist in the code.
- Track B (the AI Progress Estimate's derivation method and permitted inputs): unresolved.
- Dashboard presentation of Flags and Where Left Off (R222, R766): outstanding Dashboard work, not covered by WP16 or WP17.

## The rule that governs the order
WP17 is one implementation package. It begins only when Track B's derivation contract is explicit and acceptance-testable and both provider work packages are complete. No part of WP17 is implemented separately, even where it does not technically depend on the providers.

## Work items and their dependencies
| Item | Depends on | Notes |
|---|---|---|
| A. Flags provider work package (ACP-018): implementation specification, record type and validator, read-only provider, tests | ACP-018 only | Follows the WP14 and WP15 pattern. Independent of Track B and of item B. |
| B. Where Left Off provider work package (ACP-019): the same steps | ACP-019 only | Independent of Track B and of item A. |
| C. Track B: the estimate's derivation contract | Its own evidence-first decision process | Gates WP17 only; it does not gate items A, B or D. |
| D. Dashboard amendment for R222 and R766 | Items A and B (it consumes both providers) | Amends WP16 by annotation; adds no section-specific Dashboard navigation (R587 ruling). Needs its own specification. |
| E. WP17 implementation | Items A, B and C | One package: the Dashboard-to-Workspace action, WorkspaceView, the estimate, Flags and Where Left Off presentation, tests, and the end-to-end WP12 acceptance check. |

## A possible order (for Kurt's decision)
1. Items A and B in either order, or one after the other, since each is independent and tests against its own ACP.
2. Item C, started at any time because it does not wait for A or B, and may be the longest.
3. Item D after A and B.
4. Item E when C is complete.

## Not part of this sequence
Staleness (parked); Attention (R582); the file naming convention draft and the Decision Log question (pending decisions); Codex's audit, appropriate after its allowance resets on 2026-12-11; syncing CC_AI_Studio and CC_Test_Lab documentation (parked); a durable Blocker record, a History capability, CC Search for Flags and an AI re-entry briefing (all deferred downstream obligations recorded in the ACPs and the WP17 specification).

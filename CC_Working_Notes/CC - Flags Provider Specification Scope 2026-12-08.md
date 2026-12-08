---
type: working-note
status: Scope APPROVED by Kurt, 2026-12-08 (after independent review by GPT over three revisions). Approval covers this note's scope and the work-package numbering only; it does not approve the specification. Decides no architecture.
date: 2026-12-08
authority: Kurt (decisions); this note is a scope boundary, not the specification
baseline: Command_Center main at 486c298
work_package: WP18 (Flags provider); the Where Left Off provider is WP19. The two are independent and may be undertaken in either order. Numbering approved by Kurt, 2026-12-08.
---

# Flags Provider: Specification Scope


## 1. Purpose

Bound the implementation specification for the Flags provider: one of the two provider work packages that WP17 requires (the other, the Where Left Off provider, is independent and may be undertaken before or after this one) (WP17 specification, Section 5.4; Implementation Sequence note, items A and B). It follows the WP14 and WP15 precedent: this scope note, then drafting rounds each independently reviewed against the live repository, then acceptance, then implementation.

This note records what the specification covers, what it defers, and the questions it must decide explicitly. It is the boundary, not the specification.

## 2. Governing sources

- ACP-018 (accepted 2026-12-05): the record form, identity, content, states, authority, read boundary and implementation boundary. The specification implements it and may not change it; any needed change raises a new ACP.
- The approved Flags Requirements Inventory (the review baseline) and the generated Matrix reference topic page for Flags and Blockers.
- WP14 and WP15 and the live code: `src/data/project-record.ts` (`ValidationIssue`, `ValidationResult`, `validateProjectRecord()`), `src/integration/obsidian-project-record-provider.ts` (`ResolutionResult`, discovery through `metadataCache` frontmatter, deduplication before validation, no cache, read-only), and the tests under `tests/data` and `tests/integration`.
- WP17 specification Section 5.1 (what the Workspace will consume) and the Implementation Sequence note.

## 3. Settled by ACP-018 (not reopened)

One Markdown note per Flag; discovery by a `flag_id` key and no folder convention; a project-tie key that is not `project_id`; a Flag-specific schema and validator that neither reuses nor changes `validateProjectRecord()`; the Missing, Invalid and Duplicate conditions for Flag records (Missing only for a named lookup); the states `proposed`, `active`, `dismissed`, `resolved`, `converted` and the event vocabulary; append-only events with `converted` derived from a `Blocker recorded` event following `conversion determined`; one read-only provider capability serving the Dashboard and the Workspace; the active view (`proposed` and `active`) with other states on request; the confirmation-outstanding conditions; unresolved Flag-record conditions reported separately; permission unavailability reported through the unreadable-source outcome; no write path; no `ProjectRecord` change.

## 4. Likely scope (to verify)

- A Flag record type and validator in the data layer (a new file beside `project-record.ts`).
- A read-only Flags provider in the integration layer (a new file beside the existing provider), constructed like it from the Obsidian `Vault` and `MetadataCache`.
- Tests mirroring the WP14 and WP15 style.
- The proof that a canonical Flag record (one carrying `flag_id` and the project-tie key and no `project_id`) is never discovered as a `ProjectRecord` candidate, and that a canonical `ProjectRecord` note (one carrying `project_id` and no `flag_id`) is never discovered as a Flag; and a decision, with tests, on a note that carries both `flag_id` and `project_id`. The existing provider discovers a `ProjectRecord` candidate whenever frontmatter contains `project_id`, with no check for `flag_id`, and it cannot be changed (ACP-018), so a dual-key note will be a `ProjectRecord` candidate there; the Flag side must decide what it reports (for example that the Flag validator rejects it). The tests show the normal separation and the dual-key behavior without claiming the project provider ignores `project_id`.
- The proof that the existing provider, `getProjectRecords()` and `resolveProjectRecord()` are unchanged.

## 5. Out of scope

Any view or navigation change; any write, create or edit path; the Dashboard and Workspace presentation (WP17 and the later Dashboard work); the authorization mechanism; Project History integration; CC Search; Attention; a durable Blocker record; the Where Left Off provider (WP19); Track B.

## 6. Questions the specification must decide explicitly

1. **Schema keys.** The exact frontmatter keys: the `flag_id` key, the project-tie key (it must not be `project_id`), the `state` key, the actor and source-kind keys, `raised_at`, and the representation of the ordered event list in YAML frontmatter, including the shape of one event and its validated fields.
2. **State.** ACP-018 lists a `state` field and also says states are derived from events, so the events are authoritative. Is `state` stored and validated against the events, or derived at read time only? If stored, it represents the derived state and the validator checks it against the event history; what the validator reports when they disagree (the intended direction is an Invalid record, never the provider choosing whichever value looks more plausible) is for the specification to fix.
3. **Validator.** The required fields, the permitted values, the timestamp validation (reusing the pattern of `ValidationIssue`), and how issues are reported, without importing or modifying `validateProjectRecord()`.
4. **Result types.** The provider's result for a project, analogous to `ResolutionResult`: the active view, the other states on request, the confirmation-outstanding conditions (conversion and downgrade), the unresolved Flag-record conditions, and the unreadable-source outcome. Which conditions the provider can actually detect in the Obsidian vault (for example metadata not yet available) and report as unreadable. The existing provider obtains frontmatter through `metadataCache.getFileCache(file)` and silently skips any file with no cache (`cache?.frontmatter`, then `continue`); the Flags provider must not inherit that behavior, because a file it cannot inspect might be a Flag record.
5. **Discovery and isolation.** How Flag notes are found through `metadataCache`; what happens to a note that carries both `flag_id` and `project_id`; and the test that keeps Flag notes out of `ProjectRecord` discovery.
6. **Ties to projects.** How the provider checks a Flag's project tie: through an injected resolver (for example `resolveProjectRecord`) or otherwise, and what is reported when the project is missing, invalid or duplicate.
7. **Duplicates.** Deduplication by `flag_id` before validation, following WP15's duplicate-before-validity ordering, and the reported condition.
8. **Ordering.** A deterministic order for Flags in the active view, with a tie-break, so that presentation is stable.
9. **Delegation and permission data.** The validator checks the structure of delegation events (the required actor, source kind, delegated transition or permission, scope and authority). It does not decide whether an actor was entitled to perform a transition: authorization enforcement is outside ACP-018 and outside this read-only provider. The specification states that boundary and fixes what the validator checks.
10. **File layout and tests.** File names, exports, fixtures, and the acceptance tests that prove each condition.

## 7. Binding rules carried into the specification

Read-only and no cache: every call re-reads the vault. No write. No change to `ProjectRecord`, `ValidationIssue` as it applies to project records, `resolveProjectRecord()`, `getProjectRecords()` or project discovery. Honest failure: never present an unreadable source as empty. An empty active view is reported only after a complete scan has established that every relevant record was examined; a scan that cannot establish that, because of missing metadata, unavailable access or a read failure, yields the unreadable-source outcome. Record validation (structure and consistency) is separate from authorization enforcement, which this provider neither performs nor invents. No Flags concept added to `NavigationState`. The ACP's open edges stay open (the Update level, held AI recommendations, History events, a durable Blocker record).

## 8. Acceptance conditions

- Automated tests for every condition in Section 6, and `tsc --noEmit` clean with the existing 199 tests still passing.
- A test showing a canonical Flag record is not discovered as a `ProjectRecord` candidate and a canonical `ProjectRecord` note (carrying `project_id` and no `flag_id`) is not discovered as a Flag, and tests fixing the dual-key behavior (Section 4).
- Tests that preserve these distinctions: Missing applies only to a named lookup of a `flag_id`; a successful complete scan with no `proposed` or `active` Flags is an empty active view and not a Missing condition; a Flag whose project tie does not resolve to a resolvable project is reported as an unresolved Flag record and never silently dropped; a file whose metadata cannot be inspected never yields an empty result.
- On acceptance and implementation, the same-pass synchronization: the specification, the Master Implementation Index, the File Index, SESSION_START where affected, the Portfolio Map, and the Matrix reference check.

## 9. Process

This note was reviewed independently by GPT against the live repository and approved by Kurt on 2026-12-08. Next, the specification is drafted in rounds, each reviewed against the repository and the ACP, then accepted, implemented and verified. The Where Left Off provider (WP19) follows the same pattern and is scoped separately.

## 10. Verification note

Checked by Claude against `main` at 486c298: the provider and data-layer structure and exports named above, `discoverCandidates()` (discovery by the `project_id` key alone; a file with no metadata cache is skipped), the test layout, and that ACP-018 and the WP17 specification are present. Not checked in detail: the existing provider tests' fixtures and style, which the specification drafting must read.

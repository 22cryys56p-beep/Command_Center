---
type: working-note
status: APPROVED by Kurt, 2026-12-02, as the requirements reference for the Flags ACP (after independent review by GPT). Approval does not decide a record design or resolve the open questions identified here. Decides nothing.
date: 2026-12-02
authority: Kurt (decisions); this inventory is a reading of Matrix A, not authoritative
baseline: Command_Center main at 11ba102f45fcca8b278be8babc05382ad5a5c15a
serves: the Flags ACP; follows the approved evidence and decision-scope note "CC - Flags and Where Left Off Source Evidence and Decision Scope 2026-12-02.md"
---

# Flags Requirements Inventory

## 1. Purpose and method

Built so the Flags ACP and its reviews check against one complete list of accepted requirements instead of discovering them one round at a time. It records what each requirement says, its tier, and how it bears on the ACP. It designs nothing.

**Method.** (1) Every row of whole Matrix A Categories 4, 19, 36 and 51 was read in full (50 rows). (2) All 652 rows of Matrix A were then scanned by keyword (flag, blocker, attention, escalat, dismiss, disposition, durable record, history event, concern, inconsistency), and the rows found outside those four categories were read. (3) The AI-authority framework rows (R540 to R544), Category 11 and Category 18 were read because Flags depend on them. (4) After GPT's review, the cross-cutting rules of Section I were added (AI authority, provenance, history, record structure and Dashboard boundaries), each checked against its Matrix A text. (5) Documents B, C and D were scanned for Flag, Blocker and Attention items.

**Limit.** A keyword scan can miss a requirement that uses none of those words, for example a general history, provenance or AI-authority rule that applies to Flags without naming them. The reviewer should check the rest of Matrix A for such rows. Tiers are as the Matrix marks them (Foundation, Phase4); "(final)" marks wording Kurt finalized.

**Dispositions.** *Binding*: the ACP's design must satisfy it. *Governing*: a rule the design must respect, not a feature of its own. *Open*: the Matrix leaves it partly or wholly undecided; the ACP must decide or defer it by name. *Deferred*: accepted direction whose implementation is deferred. *Context*: relevant background; no design consequence. *Outside*: not this ACP.

## 2. Settled history of the concept

Document C (Category 4) records how R117 to R121 reached their final form. The original R117 ("Kurt is the authority for determining whether something is a Flag or Blocker") was too broad: Kurt does not have the technical background to make that call unassisted. The final set, reflected in Document A, treats a Flag as an *intake mechanism*: any participant or AI may raise one, raising it does not itself establish Blocker status, and Kurt retains authority over what happens to it. Document C also removes "Flagging automatically makes something a Blocker" and "CC automatically reclassifies Flags/Blockers" (reclassification requires human or technical assessment, not automatic system behavior). Only the final R117 to R121 stand; the intermediate wording is superseded.

## 3. Inventory

### A. The concept and its separation from Blockers
| R | Tier | Requirement (as marked in Matrix A) | Disposition |
|---|---|---|---|
| R111 (final), R258, R310, R512 | Foundation | Flags and Blockers are separate concepts, distinct classifications, distinct project information. | Binding |
| R112 (final), R259 | Foundation | A Flag is an issue, concern, question or condition requiring attention but not currently preventing progress. | Binding |
| R113 (final), R260 | Foundation | A Blocker is an issue currently preventing or materially impeding progress. | Binding |
| R109 | Foundation | Project operational state must represent blockers where applicable. | Governing (today met by `ProjectRecord.blockers`; see F-Q4 of the evidence note) |
| R110 | Foundation | Operational state may change without changing identity or status. | Governing |
| R115, R516, R264 | Foundation | A Flag may be resolved without becoming a Blocker; may stay open without becoming one. | Binding |

### B. Raising a Flag and the AI's role
| R | Tier | Requirement | Disposition |
|---|---|---|---|
| R118 (final) | Foundation | Any authorized project participant or AI may raise a Flag when an issue, concern, inconsistency, risk or question warrants attention. | Binding |
| R261, R361, R204 | Foundation, Foundation, Phase4 | Authorized AI may raise Flags based on its observations. | Binding |
| R386 | Foundation | AI sessions should be able to record meaningful work, decisions, Flags and next actions. | Binding capability requirement; the mechanism and applicable authority remain governed by R249 and R540 to R543. It does not itself establish a write path or blanket AI write authority. |
| R542 | Foundation | AI proposals of changes, Tasks, Flags or Decisions do not become authoritative automatically. | Binding |
| R543, R540 | Foundation | AI may directly update designated operational records when authorized; distinct authority levels (Read, Propose, Update, Govern). | Governing; which level applies to Flags is Open |
| R180 | Phase4 | An AI-raised Flag should be attributable to the AI that raised it when known. | Binding |
| "AI provenance should be preserved for meaningful contributions" (Cat 11, unnumbered, Foundation); R763 | Foundation | Preserve provenance (and confidence where appropriate) of AI contributions and AI-generated Attention. | Governing |
| R500 | Foundation | AI may identify patterns, risks, stale Flags and similar conditions during Reviews. | Context (Reviews are outside this ACP) |

### C. Classification, reclassification and disposition
| R | Tier | Requirement | Disposition |
|---|---|---|---|
| R117 (final), R544 | Foundation | Kurt retains final authority over project-level status and operational decisions; authoritative status and governance stay owner-controlled unless delegated. | Governing |
| R119 (final) | Foundation | Raising a Flag does not itself determine whether it is a Blocker. | Binding |
| R121 (final) | Foundation | A Flag may be reclassified as a Blocker when investigation determines it materially prevents or impedes progress. | Binding |
| R116, R265 | Foundation | A Flag may become a Blocker if circumstances change; it should be capable of conversion when circumstances warrant. | Binding; the mechanics are Open (Document D) |
| R262, R362, R515 | Foundation | AI does not automatically classify a Flag as a Blocker, does not independently convert one, and does not silently promote or demote. | Binding |
| R514 | Foundation | AI may recommend escalation of a Flag to a Blocker when evidence supports it. | Binding |
| R517 | Foundation | A Blocker may be downgraded to a Flag when investigation shows it does not prevent progress. | Binding; the mechanics are Open |
| R263 | Foundation | Project Owner determines the disposition of significant Flags and Blockers. | Binding |
| R120 (final) | Foundation | A Flag stays visible until resolved, explicitly dismissed, reclassified or otherwise intentionally dispositioned. | Binding |
| R181 | Phase4 | Kurt's disposition of a Flag should be recordable. | Binding |
| Document C removals | | "Flagging automatically makes something a Blocker" and "CC automatically reclassifies Flags/Blockers" are removed. | Governing |
| Document D (Steps 1 to 7, Category 4) | | "Exact reclassification/acceptance workflow for Flags to Blockers (P4-R120's disposition mechanics)" is open. | Open |

### D. History and provenance
| R | Tier | Requirement | Disposition |
|---|---|---|---|
| R266 | Foundation | Significant Flag/Blocker history should be preserved. | Binding |
| R182, R183, R184 | Foundation | Significant project-state changes preservable as history; current state, notes, decisions and history stay conceptually distinct; not every minor action is permanent history. | Governing |
| R748, R601 | Foundation | History events identify what happened, actor/source, time, reason and relationships (actor where practical). | Governing |
| R449 | Foundation | History provides navigable links to related Decisions, Flags, Blockers and others. | Governing |
| R391 | Foundation | AI handoff preserves existing Decisions, Flags and Blockers rather than silently replacing them. | Binding |

### E. Presentation and visibility
| R | Tier | Requirement | Disposition |
|---|---|---|---|
| R114, R513 | Foundation | Active Flags are prominent enough not to be overlooked or silently deferred. | Binding |
| Unnumbered (Cat 19) | Phase4 | Active Flags remain visible, not lost among ordinary notes. | Binding |
| R321 (revised) | Phase4 | Active Flags and Blockers prominently visible within Where Things Stand, as part of it. | Binding (WP17) |
| R267 | Phase4 | Active Blockers prominent in the Workspace. | Binding (WP17) |
| R268 | Foundation | Resolved or dismissed Flags do not clutter the active workspace but stay searchable and history-accessible. | Binding |
| R150, R151 | Phase4 | Flags and Blockers accessible from the primary workspace (annotated 2026-11-30: Flags are not a `ProjectRecord` field; the Workspace specification decides their source). | Binding (WP17) |
| **R222** | Phase4 | **The Dashboard should prominently surface unresolved Flags and Blockers requiring attention.** | **Binding on the source: the Dashboard also needs it. WP16 did not establish Flags (R587 annotation), so this is outstanding Dashboard work, not only a Workspace need. This is a display obligation only; it does not require navigation from the Dashboard to individual Flags (see R587 below and Section I).** |
| R587 (annotated) | Phase4 | Direct navigation from the Dashboard to individual Flags is not met (ruling 3A with 3C) and would need a separate ACP; Flags are not established on the Dashboard. | Governing: the Flags ACP must not turn R222's display obligation into section-specific Dashboard navigation |
| R788 | Foundation | Project Attention visible in compact form on Project List cards. | Outside (Attention) |

### F. Object model, storage, relationships
| R | Tier | Requirement | Disposition |
|---|---|---|---|
| R535 | Foundation | CC-owned artifacts, including Flags and Blockers, should have their own durable records. | Binding (direction; no design exists) |
| R658, R659 | Foundation | Distinct core object types; the list includes Flag, Blocker and Handover; the list is not to be frozen as an implementation schema. | Governing |
| R660 | Foundation | Objects support explicit relationships. | Binding |
| R668, R669 | Foundation | Dashboard and Workspace are views over the underlying data model; the object model is independent of Obsidian-specific presentation. | Governing |
| R570 | Foundation | Search includes Flags. | Binding (searchability) |
| R489 | Foundation | Tasks may originate from Decisions, Flags, Blockers and other artifacts. | Context (Tasks are outside this ACP; the relationship must not be blocked) |
| R499 | Foundation | Observable indicators (Tasks, Flags, Blockers, Decisions, activity) are favored over a single synthetic score. | Governing |
| R624, R637 | Foundation, Phase4 | Templates and forked Projects do not silently inherit Flags and other operational state. | Governing |

### G. Attention, Notifications, Cutoffs (surfaces over Flags)
| R | Tier | Requirement | Disposition |
|---|---|---|---|
| R510, R511, R666, R518, R582, R757, R760, R762 | Foundation, Phase4 | Attention is a surfaced view over underlying records, not a duplicate artifact; Attention items link to the underlying Flag or Blocker; Attention is part of Where Things Stand. | Outside this ACP; but the Flags source must be linkable from Attention (R518) |
| R560, R562, R756, R761, R645, R519 | Foundation | Notifications versus persistent Attention; signals; External Cutoffs. | Outside |

### H. Deferred or open by the Matrix
| Item | Document | Disposition |
|---|---|---|
| Detailed filtering/history UI for active, dismissed, resolved and converted Flags | B (Category 19) | Deferred |
| Exact Flags-to-Blockers reclassification/acceptance workflow | D (Steps 1 to 7, Category 4) | Open |
| User-configurable Attention and Notification sensitivity (R764); exact Attention escalation thresholds | B, D (Category 61) | Outside |

### I. Cross-cutting rules that apply to Flags without naming them
Added after review. Most are governing constraints on the design, not Flag features.

| R | Tier | Requirement | Disposition |
|---|---|---|---|
| R312, R315 | Foundation | Notes, Decisions, History and similar artifacts must be connectable to the Project Record; the Project Record is the central identity and index, not a monolithic container. | Governing: Flag records connect to the project by identity and are not folded into the `ProjectRecord` |
| R583, R588 | Phase4 | Dashboard information references underlying CC records rather than duplicating them; the Dashboard is a view, not a second source of truth. | Governing |
| R586 | Phase4 | The Dashboard surfaces both AI-maintained operational information and Kurt-controlled governance information. | Governing (bears on how an AI-raised Flag and Kurt's disposition are both shown) |
| R775, R776 | Foundation | The Dashboard is an orientation and re-entry surface; the Workspace is an execution surface. | Context |
| R249, R200 | Foundation, Phase4 | Authorized AI may create or update (R249) or maintain (R200, the Phase4 application) designated operational project information. | Governing |
| R697, R541 | Foundation | AI visibility/access and AI modification authority are modeled as separate concepts; AI must be able to read relevant CC information when authorized. | Governing: the authorized-read capability applies to Flag records |
| R736, R739 | Foundation | Human authority stays distinct from AI recommendation and Agent action; accepted AI recommendations become authoritative only through the appropriate human decision process. | Governing |
| R741, R742, R743 | Foundation | Agent authority distinguishes Read, Propose, Update, Execute and Governance; routine authorized updates may occur without individual approval when explicitly permitted; governance-sensitive changes need stronger authority. | Governing. Note R540 names four levels "such as" Read, Propose, Update and Govern and R741 names five; which set and which level covers Flags is Open |
| R547, R553, R604, R605 | Foundation | AI and Agent actions are attributable to the specific actor where practical; automation never exceeds configured permissions; AI-generated events clearly identify the responsible AI or Agent; AI actions are not represented as Kurt's unless Kurt actually performed or authorized them. | Governing: bears on recording a Flag's raising, its investigation and Kurt's disposition |
| R549, R558, R559 | Foundation | Consequential AI/Agent actions and permission changes are represented in History; automation fails honestly when permission, source or dependency is unavailable. | Governing |
| R598, R599, R600, R603, R606, R608, R747 | Foundation | Project History of meaningful events (preserving meaningful changes and actions, not merely timestamps, R747), distinct from ordinary Notes; changes to state and CC artifacts are recorded; history is not silently rewritten and corrections preserve provenance; history is searchable and connected to related artifacts; low-value telemetry is not recorded. | Governing |
| R745, R746, R749, R754 | Foundation | Agent actions recorded with actor, action, reason or source and authorization context; provenance links AI recommendations, discussions, human decisions and resulting actions; provenance distinguishes Human, AI, Agent and External System sources; facts, AI inferences, recommendations and authoritative decisions are distinguished. | Governing: relevant to the AI-raised Flag, the owner's disposition and the investigation outcome |
| R699, R703, R210 | Foundation | Sensitive resources are not automatically visible to every AI or Agent; Agents default to narrower access scopes than project-level AI participants; AI permissions are scoped, not universally unrestricted. | Governing: constrain which AI or Agent may read or change Flag records |
| R209 | Phase4 | Significant AI-generated project information preserves AI provenance where practical. | Governing: the broader rule beside the Flag-specific R180 |
| R750, R755 | Foundation | Decisions are traceable to discussions, Threads, Sources and human approval where applicable; provenance makes significant historical Decisions reconstructable, not only their final state. | Governing, conditional: applies only where a Flag's investigation or disposition produces a significant Decision; it does not mean every Flag needs a Decision record |
| R201 | Phase4 | AI may record session context such as where work stopped, what was accomplished and what should happen next. | Context for Flags; belongs mainly to the Where Left Off inventory |

## 4. Findings for the ACP

1. **R222 widens the ACP's reach.** The Flags source must serve the Dashboard as well as the Workspace. WP16 excluded Flags, so this is a Dashboard requirement that has not been met and that no current work package covers.
2. **R180 and R181 are Phase4 requirements** (attributability of AI-raised Flags; recordable disposition by Kurt). They are not optional direction and bear on the record design.
3. **R222 is a display obligation, not a navigation one.** R587's annotation (direct Dashboard navigation to individual resources not met) stays in force, so the ACP serves the Dashboard's display need without introducing section-specific navigation.
4. **The accepted model is an intake mechanism** (Section 2): raising, investigating and reclassifying are separate steps, and the owner keeps authority over disposition. The ACP must keep those steps separate.
5. **Genuinely open:** the reclassification workflow (Document D), which AI authority level applies to Flags (R540 to R543, and R741 adds Execute to the set), and the physical form of the record (R535 gives direction only).
6. **Not found:** any accepted record format, storage location or schema for Flags. The keyword scan is the only basis for this statement outside the four read-in-full categories.

## 5. Status

Approved by Kurt on 2026-12-02 after independent review by GPT, as the requirements reference and review baseline for the Flags ACP. The approval does not decide a record design, a source or any of the open questions in Section 4. Next: the Flags ACP, drafted against this inventory and independently reviewed; the Where Left Off ACP follows.

## Addendum (2026-12-03): unnumbered cross-category foundations

Found when the generated Matrix reference was built (`docs/indexes/matrix-reference/`). They are unnumbered Foundation statements in the Cross-Category Architectural Foundations sections of Matrix A. Each is a governing constraint consistent with the conclusions above; none changes a finding. Exact wording is in the Matrix files and the topic pages.

- (Cross-Cat 22-28) AI is a participant, not the owner: it may read, contribute, suggest, and raise Flags within defined authority; governance remains human-controlled.
- (Cross-Cat 36-42) Observation vs. Governance: AI and automation can observe, identify, recommend, and surface conditions without automatically changing authoritative Project state.
- (Cross-Cat 36-42) Authority follows the Actor: every AI, Agent or automation action operates within explicitly defined authority.
- (Cross-Cat 36-42) Honest Failure: unavailable resources, integrations and permissions must not be represented as empty results or silently ignored.
- (Cross-Cat 36-42) Surface vs. Artifact: Attention and Notifications are surfaces pointing to underlying records and should not duplicate those records.
- (Cross-Cat 15-21) CC maintains the map (project information, relationships, notes, decisions, Flags, history, retrieval); external tools maintain the artifacts themselves.
- (Cross-Cat 50-64) Provenance distinguishes Fact, Interpretation, Recommendation, Human Decision, Action and Result.

The Honest Failure row supports the rule that the Dashboard and Workspace must not present "no active Flags" unless the source was read and found none (ACP-018 draft, D-7).

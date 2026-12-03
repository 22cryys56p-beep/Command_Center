---
type: working-note
status: APPROVED by Kurt, 2026-12-02, as the requirements reference for the Where Left Off ACP (after independent review by GPT). Approval does not decide the record form, location, authorship or relationship to History and Handovers. Decides nothing.
date: 2026-12-02
authority: Kurt (decisions); this inventory is a reading of Matrix A, not authoritative
baseline: Command_Center main at 11ba102f45fcca8b278be8babc05382ad5a5c15a
serves: the Where Left Off ACP; follows the approved evidence and decision-scope note and the approved Flags inventory (same method and dispositions)
---

# Where Left Off Requirements Inventory

## 1. Purpose and method

Built so the Where Left Off ACP and its reviews check against one complete list of accepted requirements. It records what each requirement says, its tier, and how it bears on the ACP. It designs nothing.

**Method.** (1) Whole Matrix A categories were read in full: 4, 11, 23, 24, 26, 27, 28, 44 and 62. Category 28 (AI Session Handoff and Re-entry) was not in the starting list agreed for this inventory; a keyword count showed it holds the most relevant rows (24 of the keyword hits), so it was added. (2) All 652 Matrix A rows were scanned by keyword (handover, left off, re-entry, persistent project state, session context, where was I, next action, resume, handoff) and the rows outside those categories were read. (3) Documents B, C and D were scanned for the same words. (4) The cross-cutting AI-authority, provenance and history rules were not re-derived; they are the ones already established in Section I of the approved Flags inventory, and the subset that applies here is listed in Section 3.J.

**Limit.** A keyword scan can miss a requirement that uses none of those words. The reviewer should check the rest of Matrix A for such rows. Tiers are as the Matrix marks them (Foundation, Phase4); "(final)" marks wording Kurt finalized.

**Dispositions.** *Binding*: the ACP's design must satisfy it. *Governing*: a rule the design must respect, not a feature of its own. *Open*: the Matrix leaves it partly or wholly undecided; the ACP must decide or defer it by name. *Deferred*: accepted direction whose implementation is deferred. *Context*: relevant background; no design consequence. *Outside*: not this ACP.

## 2. Settled history of the concept

Document C (Category 28) revises "AI Session" as the primary persistent entity: the audit found that framing too coarse. The corrected model is AI Participant or Agent, then Chat Thread or Agent Activity, then Project, with persistent Project State, not any individual AI's session or memory, as the primary re-entry mechanism. R413 carries this into Document A. Threads and Handovers support re-entry as context and provenance; they are not the primary mechanism.

## 3. Inventory

### A. What Where Left Off is, and where the Matrix places it
| R | Tier | Requirement (as marked in Matrix A) | Disposition |
|---|---|---|---|
| R309 | Foundation | Operational context includes Where Left Off, Next Action and AI-estimated Progress where applicable. | Binding (this is where the Matrix names the concept) |
| R323 | Phase4 | Where Things Stand should support Where Left Off, Next Action and the AI Progress Estimate. Annotated 2026-11-30: Where Left Off is not a `ProjectRecord` field; the Workspace specification decides its source, association with the project and presentation, without competing copies of `ProjectRecord` data and without changing the frozen schema or ownership boundaries. | Binding (Workspace) |
| R766 | Foundation | The Project Dashboard must provide sufficient context to answer Where was I, How was I doing this, What changed, and What do I do next. | Binding on the source: the Dashboard needs it too (see Finding 1) |
| Cat 7 unnumbered; R185; R164 | Foundation | Information exposed by CC must support the Project Re-entry Requirement (Where was I, how was I doing this, what do I do next), including after extended absence; navigation must support it. | Governing |
| R765; Cat 64 unnumbered | Foundation | Project Re-entry is a first-class CC capability. | Governing |
| R135 | Phase4 | CC should expose significant project relationships prominently enough to support project re-entry. | Governing: part of the broader re-entry context, not supplied by Where Left Off |
| R775 | Foundation | The Dashboard is primarily an orientation and re-entry surface. | Context |

### B. Persistent Project State and re-entry context
| R | Tier | Requirement | Disposition |
|---|---|---|---|
| R383 | Foundation | CC must support AI session handoff through persistent project state. | Binding |
| R384 | Foundation | AI session handoff must not require transferring an entire prior conversation. | Governing |
| R385 | Foundation | CC should maintain a concise operational state sufficient for project re-entry. | Binding (direction; the form is not defined) |
| R388 | Foundation | A new AI should be able to retrieve a project-specific re-entry context. | Binding |
| R389 | Foundation | Re-entry context prioritizes current operational state and relevant recent history over indiscriminate historical data. | Governing |
| R390 | Foundation | Handoff works across different AI providers and models. | Governing |
| R413 | Foundation | Persistent Project State is the primary re-entry mechanism; Threads and Handovers are supporting context and provenance. | Governing |
| R767 | Foundation | Re-entry information is layered from immediate orientation to detailed historical records. | Governing |
| R773 | Foundation | Re-entry must not require reconstructing project context from raw chat history. | Binding |
| R188, R191 | Phase4 | Archived project records retain relevant history, notes, decisions and references; authorized AI can access relevant Ongoing and Archived project context when needed. | Governing: re-entry must not become a Current-project-only capability |

### C. Recording Where Left Off: AI and human
| R | Tier | Requirement | Disposition |
|---|---|---|---|
| **R201** | Phase4 | **AI may record session context such as where work stopped, what was accomplished and what should happen next.** | **Binding (capability): the closest accepted description of what Where Left Off contains** |
| R359 | Foundation | Authorized AI should be able to maintain designated operational information. | Governing |
| R360 | Foundation | AI should be able to create and update session notes and project history. | Governing |
| R386 | Foundation | AI sessions should be able to record meaningful work, decisions, Flags and next actions. | Binding capability requirement; mechanism and authority remain governed by R249 and R540 to R543 |
| R387, R366 | Foundation | AI-generated session history and meaningful AI changes preserve attribution and chronology. | Governing |
| R542 | Foundation | AI proposals of changes do not become authoritative automatically. | Governing |
| R376, R377 | Foundation | CC must remain fully functional without any AI Agents; AI participants and Agents are optional. | **Binding: a human-authored path to Where Left Off must exist; the source cannot depend on AI** |

### D. Adjacent concepts that must stay distinct
| R | Tier | Requirement | Disposition |
|---|---|---|---|
| R108 | Foundation | Operational state includes next action where applicable (`ProjectRecord.next_action`). | Governing |
| R483, R484 | Foundation | CC distinguishes the broader Task list from the project's immediate Next Action; Next Action is prominent in operational state. | Governing |
| R485 | Foundation | AI and Agents may propose Tasks and Next Actions. | Context |
| R665 | Foundation | Next Action should normally reference an existing Task rather than duplicate Task information. | Governing: Where Left Off must not duplicate Next Action or Task content |
| Cat 35 unnumbered | Foundation | Task is work that exists; Next Action is what should happen next (distinct concepts). | Context |
| ACP-015 Section 4 | | Where Left Off stays distinguishable from user-maintained progress, observable indicators, the AI estimate and authoritative status. | Governing |

### E. Handover records (supporting context, not the primary mechanism)
| R | Tier | Requirement | Disposition |
|---|---|---|---|
| R407 | Foundation | CC must support explicit Handover records between AI chat threads. | Binding (direction; no design exists) |
| R408, R409, R411, R412 | Foundation | A Handover identifies source and receiving AI or thread, keeps references to both, allows tracing context to the originating conversation, and may form chains. | Governing |
| R410 | Foundation | Handover information should preserve project state rather than relying solely on a free-form summary. | Governing |
| R414, R415, R416, R417 | Foundation | Handover prompts are preserved as project artifacts, referenced by the Handover record, preserved after completion, and versionable. | Governing |
| R421, R422, R423, R424 | Foundation | Handover records identify reason and scope, allow the receiving AI's completeness assessment, and reference supporting threads, Decisions, files and sources. | Governing |
| R426 | Foundation | Handover results must not automatically alter Project Status or other owner-controlled governance. | Governing |
| R751, R752 | Foundation | Handover artifacts are first-class provenance and context records, distinguishable from architectural Decisions and general working context. | Governing |
| R435, R619 | Foundation | Handover material may be linked as Decision evidence; handover prompts may become Seeds. | Context |
| R427 to R432 | Foundation | Project Handover context versus Shared User/Working context ("How to Work With Kurt"). | Outside |

### F. AI-generated briefings and adaptive depth (accepted direction, implementation deferred)
| R | Tier | Requirement | Disposition |
|---|---|---|---|
| R769, R770 | Foundation | AI may synthesize re-entry briefings from authoritative CC records; briefings distinguish recorded facts from AI interpretation. | Deferred (Document B, Category 62); not withdrawn |
| R768 | Foundation | Re-entry depth adapts to elapsed time where practical (not a staleness decision). | Deferred (Document B) |
| R399, R418, R419, R420, R425 | Foundation | Prior-thread identification, reusable Handover Templates, generated handover prompts and their source context, distinguishing true handovers. | Deferred (Document B, Category 28) |
| Handover-chain visualization | | | Deferred (Document B) |

### G. Threads (supporting; mostly outside)
| R | Tier | Requirement | Disposition |
|---|---|---|---|
| R393 to R398, R400, R402 to R405 | Foundation | Chat threads are distinct from AI identity, associated with projects, carry metadata, and keep their own status. | Outside |
| R401 | Phase4 | CC should provide a navigable list of AI threads for a project. | Outside (Thread References belong to their own work) |
| R771, R772, R594 | Foundation, Phase4 | Re-entry surfaces relevant Thread References; handover chains are discoverable; Thread References carry enough metadata. | Outside |

### H. Presentation
| R | Tier | Requirement | Disposition |
|---|---|---|---|
| R322 | Phase4 | Where Things Stand is one operational section, no artificial subdivision. | Binding (WP17) |
| R150, R151 | Phase4 | Workspace presents the project's operational state; accessible fields (the lists name Next Action but not Where Left Off). | Context |
| R587 (annotated) | Phase4 | Direct Dashboard navigation to individual resources is not met (ruling 3A with 3C). | Governing: the ACP must not turn R766's display need into section-specific Dashboard navigation |

### I. Object model and storage
| R | Tier | Requirement | Disposition |
|---|---|---|---|
| R535 | Foundation | CC-owned artifacts (Decisions, Flags, Blockers, Tasks, Handovers, Reviews, Seeds, Thread References) should have their own durable records. It does not list a Where Left Off record. | Governing (a Handover record has durable-record direction; Where Left Off is not named) |
| R658, R659 | Foundation | Distinct core object types; the list includes Handover, Thread Reference and History Event and has no Where Left Off object; the list is not to be frozen as an implementation schema. | Governing |
| R531, R532 | Foundation | CC maintains its own Project Records and operational metadata, and distinguishes its own project knowledge and records from the project's actual working files and resources. | Governing: bears directly on where Where Left Off belongs |
| R312, R315 | Foundation | Notes, History and similar artifacts connect to the Project Record; the Project Record is the central identity and index, not a monolithic container. | Governing |
| R367, R368, R669 | Foundation | AI access and the object model are independent of Obsidian as the permanent platform; the interface operates against the CC data model. | Governing |
| R304 to R306, R313, R314 | Foundation | Stable project identity; domain-agnostic; project-specific fields optional and extensible. | Governing |
| R347 to R355 | Foundation | Project Sources are optional, provider-independent references. | Outside |

### J. Cross-cutting rules (established in Section I of the approved Flags inventory)
These apply to Where Left Off in the same way and are not repeated in full: R249, R200, R359 (AI maintains designated operational information); R373, R374, R375 (Agents may maintain within authorized scope, must not silently acquire governance authority, and their changes preserve attribution; these apply if Agents may maintain Where Left Off); R540 to R543, R741 to R743, R365 (authority levels and bounded autonomy); R541, R358, R199 and the unnumbered Category 11 requirement (authorized AI reads permitted structured CC project information), R697, R699, R703, R210 (access and scope); R547, R553, R604, R605 (attribution, no misrepresenting AI actions as Kurt's); R598 to R608, R747, R748 (history); R182, R183, R184 (significant state changes preservable as history; current state, Notes, Decisions and History stay distinct; minor actions do not automatically become permanent history; these bear on whether Where Left Off could be a view over History); R745, R746, R749, R754 (provenance, and facts versus AI inference), R753 (provenance survives data migrations and interface or platform changes); R209 (AI provenance, Phase4); R117, R544, R363, R736, R739 (owner authority and human decision). The ACP must state which of them it relies on.

### K. Open or deferred by the Matrix
| Item | Document | Disposition |
|---|---|---|
| AI-generated re-entry briefing implementation; automatic adjustment of re-entry depth; handover-chain visualization | B (Category 62) | Deferred |
| Reusable Handover Templates; generating handover prompts; prior-thread identification | B (Category 28) | Deferred |
| "AI Session" as the primary persistent entity | C (Category 28) | Revised (Section 2) |
| Any Where Left Off record form, location or writer | none | Not addressed anywhere in Matrix Documents A to D |

## 4. Findings for the ACP

1. **R766 widens the ACP's reach, as R222 did for Flags.** The Dashboard must provide enough context to answer four questions: Where was I, How was I doing this, What changed, and What do I do next. WP16 presents no Where Left Off. The source must serve the Dashboard as well as the Workspace, and the ACP must account for the whole obligation: which of the four Where Left Off supplies, and which are supplied by other project context (`next_action`, relationships under R135) or by History (R182 to R184, R598 to R600). This does not mean the Where Left Off record must itself carry all four kinds of information. It is a display need only; R587's annotation (no section-specific Dashboard navigation) stays in force.
2. **R201 is the closest accepted description of the content** (where work stopped, what was accomplished, what should happen next), recorded by AI. But AI recording is optional (R376, R377), so a human-authored path must exist, and AI-recorded content stays subject to R542 and R543.
3. **Persistent Project State is the accepted primary mechanism** (R383, R385, R413, Document C); Handovers are supporting. This is a reading for the ACP to confirm: it suggests Where Left Off should not depend on the Handover record type existing first (W-Q3 of the evidence note).
4. **No accepted object type or durable-record direction names Where Left Off** (R535 and R659 omit it), unlike Flags. Whether it is a record, a field of some state artifact, or a view over History (R360, R387, R598) is the central open question (W-Q1); a view over recorded history would need to be shown not to be derived or manufactured content.
5. **Genuinely open:** what Where Left Off is, where it lives, who writes it and when, whether it is one current statement or an accumulating record, and its relation to the Handover record type and to session notes (R360).
6. **Not found:** any accepted record format, location or schema. Outside the categories read in full, the keyword scan is the only basis for this statement.

## 5. Status

Approved by Kurt on 2026-12-02 after independent review by GPT, as the requirements reference and review baseline for the Where Left Off ACP. The approval does not decide the record form, location, authorship or relationship to History and Handovers, or any open question in Section 4. Next: the Flags ACP, then the Where Left Off ACP, drafted against this inventory and independently reviewed.

## Addendum (2026-12-03): unnumbered cross-category foundations

Found when the generated Matrix reference was built (`docs/indexes/matrix-reference/`). They are unnumbered Foundation statements in the Cross-Category Architectural Foundations sections of Matrix A. Each is a governing constraint consistent with the conclusions above; none changes a finding. Exact wording is in the Matrix files and the topic pages.

- (Cross-Cat 22-28) AI is a participant, not the owner: it may read, contribute, suggest, and raise Flags within defined authority; governance remains human-controlled.
- (Cross-Cat 36-42) Observation vs. Governance: AI and automation can observe, identify, recommend, and surface conditions without automatically changing authoritative Project state.
- (Cross-Cat 36-42) Authority follows the Actor: every AI, Agent or automation action operates within explicitly defined authority.
- (Cross-Cat 36-42) Honest Failure: unavailable resources, integrations and permissions must not be represented as empty results or silently ignored.
- (Cross-Cat 36-42) Surface vs. Artifact: Attention and Notifications are surfaces pointing to underlying records and should not duplicate those records.
- (Cross-Cat 15-21) CC maintains the map (project information, relationships, notes, decisions, Flags, history, retrieval); external tools maintain the artifacts themselves.
- (Cross-Cat 50-64) Provenance distinguishes Fact, Interpretation, Recommendation, Human Decision, Action and Result.
- (Cross-Cat 22-28) Handover is a traceable artifact: Source Thread, Handover Prompt, Receiving Thread, Assessment; not disposable text.

**Section labels corrected.** Section 3.A, 3.B and 3.D above refer to unnumbered rows as "Cat 7", "Cat 35" and "Cat 64". Those rows are in the Cross-Category Architectural Foundations sections for Steps 1 to 7, 29 to 35 and 50 to 64 respectively. The "Cat 11" and "Cat 19" labels are correct.

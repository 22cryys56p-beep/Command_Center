---
type: working-note
status: Scope APPROVED by Kurt, 2026-12-02 (after independent review by GPT). Approval is of this note's scope only, not of either future ACP or of any record design. Decides nothing.
date: 2026-12-02
authority: Kurt (decisions); this note is evidence and a statement of questions, not authoritative
baseline: Command_Center main at 11ba102 (the commit adding the approved WP17 scope note and index entries; its parent is 5afe605c7208db44e99b1a9ae2f0ec2b9ff6eb9f); searched and re-checked 2026-12-02
serves: WP17 (Project Workspace specification), Decision C of the approved scope note; step 3 of the decision sequence in the WP17 specification Section 5.3 (Round 3 draft)
leads_to: a requirements inventory for each concept (Flags first, then Where Left Off), then two separate ACPs, one for Flags and one for Where Left Off (Kurt, 2026-12-02)
---

# Flags and Where Left Off: Source Evidence and Decision Scope

## 1. Purpose and boundary

The approved WP17 scope note requires the Workspace specification to decide the sources of Flags and Where Left Off, to stop and raise the ACP question if a source needs a new persisted structure or an ownership change, and not to treat outstanding requirements as satisfied. Ruling 2B states that neither is a `ProjectRecord` field.

This note records the evidence on whether an accepted source already exists, collects the requirements and constraints any source must satisfy, and states the precise questions the two ACPs must answer. It decides none of them and proposes no design.

## 2. Search method and its boundaries

**Searched (2026-12-02), by text pattern:** everything under `docs/` (Phase 3 Architecture Record, UI Architecture Specification, ACPs, specifications, implementation notes, verification protocols, the Matrix Documents A to D, indexes), `src/`, `tests/`, `Templates/`, `SESSION_START.md` and `README.md`. Patterns: "flag", "where left off" and "re-entry", "handover". `CC_Working_Notes/` was searched for evidence only; its files are not authoritative.

**Not searched:** git history; the contents of the Obsidian vault (the user's actual notes), so the vault could hold notes in some form the repository does not describe; the derived copies CC_AI_Studio and CC_Test_Lab; files removed from the working tree on 2026-11-23.

**Result, stated with that boundary:** no accepted source, record type, field, template or implementation for Flags or for Where Left Off was found in the repository sources searched. This is not proof that none exists anywhere. A pattern search can miss a concept recorded under another name.

## 3. Flags

### 3.1 What the accepted architecture says (verbatim, Matrix Document A)
- P4-R114 (Foundation): "Active Flags must be sufficiently prominent in the Project Workspace that they are unlikely to be overlooked or indefinitely deferred".
- P4-R321 (revised, Phase4): "Active Flags and Blockers must be prominently visible within the 'Where Things Stand' section, as part of that section, not a subsection".
- P4-R258 to R268 (Category 19), in summary: Flags and Blockers are separate concepts; a Flag is a potential concern not necessarily preventing progress, a Blocker is an issue currently preventing or materially stopping progress; authorized AI may raise Flags but should not automatically classify one as a Blocker; the Project Owner determines the disposition of significant Flags and Blockers; a Flag may stay open, and should be capable of conversion to a Blocker; significant history is preserved; resolved or dismissed Flags do not clutter the active workspace but stay searchable and history-accessible. R267: active Blockers must be prominent in the Workspace (Phase4). An unnumbered Phase4 requirement: active Flags must remain sufficiently visible to avoid disappearing into ordinary notes.
- P4-R512 to R518 (Category 36): Flags and Blockers remain distinct; Flags are prominent enough not to be silently deferred; AI may recommend escalation but must not silently promote or demote; a Flag may be resolved without becoming a Blocker; a Blocker may be downgraded to a Flag; Attention items link to their underlying Flag, Blocker, Task, Deadline or other source artifact.
- P4-R117 to R121 (all marked final, Foundation, Category 4 Operational State), verbatim in substance: R117, Kurt retains final authority over project-level status and operational decisions; R118, any authorized project participant or AI may raise a Flag when an issue, concern, inconsistency, risk or question warrants attention; R119, raising a Flag does not itself determine whether the issue is a Blocker; R120, a Flag must remain visible until it is resolved, explicitly dismissed, reclassified, or otherwise intentionally dispositioned; R121, a Flag may be reclassified as a Blocker when investigation determines that it materially prevents or impedes progress. Raising, investigating and reclassifying are therefore separate steps, and no one can make a concern a Blocker merely by raising it.
- P4-R535 (Foundation): "CC-owned artifacts such as Decisions, Flags, Blockers, Tasks, Handovers, Reviews, Seeds, and Thread References should have their own durable records". Both Flags and Blockers are named. Category 51 supports this: R658 and R659 call for distinct core object types, listing Flag, Blocker and Handover among them (with the caveat that the inventory is not to be frozen as an implementation schema), R660 requires explicit relationships between objects, R666 says Attention remains a view over underlying objects, and R669 says the object and relationship model is independent of Obsidian-specific presentation. P4-R542: AI-proposed Flags do not become authoritative automatically. P4-R570: Search includes Flags.
- P4-R499 and ACP-015: Flags are among the observable indicators the estimate must remain subordinate to.
- Removed items (Document C): "Flagging automatically makes something a Blocker" and "CC automatically reclassifies Flags/Blockers" were removed as contradicting the accepted model.
- Open or deferred: Document D (Steps 1 to 7, Category 4) leaves "the exact reclassification/acceptance workflow for Flags to Blockers" open; Document B (Category 19) defers "detailed filtering/history UI for active, dismissed, resolved, and converted Flags".

### 3.2 What exists
- **Direction, not a source:** R535 says Flags should be separate durable records. No accepted text says where they live, in what form, how they are tied to a project, or how they are read.
- **No implemented Flag record type, field or code.** `ProjectRecord` has a `blockers` field (null or an array) and no Flags field. The occurrences of "flag" in `src/` and `tests/` are ordinary words or boolean variables, not a Flags concept.
- **Templates are not authority.** `Templates/` holds legacy note templates (Decision, Milestone, Bug and others) from the pre-plugin vault; none concerns Flags, and the New Project Template shows `status: planning`, not an accepted status value. They show how earlier notes were laid out, not an accepted record design.

## 4. Where Left Off

### 4.1 What the accepted architecture says (Matrix Document A, unless noted)
- P4-R309 (Foundation): operational context includes Where Left Off, Next Action and AI-estimated Progress where applicable.
- P4-R323 (Phase4): Where Things Stand should support Where Left Off, Next Action and the AI Progress Estimate. Its 2026-11-30 annotation (ruling 2B) says Where Left Off is not a `ProjectRecord` field and that the Workspace specification decides its source and presentation without competing copies of `ProjectRecord` metadata and without changing the frozen schema or ownership boundaries.
- Category 62: P4-R765 (Project Re-entry is a first-class CC capability); P4-R766 (the Dashboard must give enough context to answer Where was I, How was I doing this, What changed, What do I do next); R767 (layered re-entry information); R768 (adapt re-entry depth to elapsed time where practical; this is not a staleness decision); R769 (AI may synthesize re-entry briefings from authoritative CC records); R770 (distinguish recorded facts from AI interpretation); R771 and R772 (surface Thread References; handover chains discoverable); R773 (re-entry must not require reconstructing context from raw chat history).
- P4-R413 (Foundation): CC treats persistent Project State as the primary re-entry mechanism, with Threads and Handovers as supporting context and provenance. P4-R407 to R431 describe explicit Handover records between AI chat threads (source and target threads, preserved prompts, reason, scope, versioning, the receiving AI's completeness assessment); R426: handover results must not automatically alter Project Status or other owner-controlled governance.
- Deferred (Document B, Category 62): "AI-generated re-entry briefing implementation", "automatic adjustment of re-entry depth based on elapsed time" and "sophisticated handover-chain visualization". These defer implementation only; R769 and R768 remain accepted architectural direction and are not withdrawn.

### 4.2 What exists
- **Direction, not a source:** R413 points to persistent Project State, and R407 to R431 describe Handover records as an artifact type. No accepted text defines a Where Left Off record or field, who writes it, or where it lives. No implemented Handover record type, template or code exists in the repository (the handover documents in `CC_Working_Notes/` are working files between AI collaborators, not a CC record type).
- **Recorded source and AI briefing are separate things.** The ACP concerns the recorded source of Where Left Off. The AI-synthesized re-entry briefing of R769 (from authoritative CC records, with facts distinguished from AI interpretation per R770) is a separate capability whose implementation is deferred, and this note does not treat it as the source. For the recorded source, the WP17 Round 3 draft (Section 5.2; this draft is not yet in the repository, so the reference must be checked against that draft) requires it to be shown as stored and not derived from `last_updated`, `next_action` or the estimate; that is WP17's own presentation rule, and whether a broader rule applies to future CC-owned records is a question for the ACPs.

## 5. Constraints any source must satisfy

1. The `ProjectRecord` schema and ownership boundaries are frozen (ruling 2B); no competing copy of `ProjectRecord` data.
2. CC keeps its own records distinct from the project's working files, references external resources rather than ingesting them, and its core data model is portable and does not make Obsidian the architectural dependency (R531 to R539).
3. AI authority is graded (Read, Propose, Update, Govern, R540). Kurt retains final authority over project-level status and operational decisions (R117); any authorized participant or AI may raise a Flag (R118). AI-proposed material never becomes authoritative automatically (R542). The Project Owner determines the disposition of significant Flags and Blockers (R263) and over owner-controlled governance (R251, R252, R426).
4. Honest failure when a record is missing or malformed. R796 and ACP-016 concern `ProjectRecord` resolution, and WP16 Section 2.4's no-manufacture rule concerns the Dashboard's `ProjectRecord`-backed section; neither is a blanket rule for every future CC-owned artifact, and whether they extend to the new records is a question for the ACPs.
5. Navigation into and out of the Workspace writes nothing (WP17 specification Section 3.4). That rule does not settle who may create or update the underlying records: R249 and R543 let authorized AI update designated operational records, R544 keeps governance owner-controlled, and R540 to R544 form the authority framework. Record authoring and update permissions are for the ACPs to decide, and editing in the Workspace is deferred by D-6.
6. Distinguishability: Flags from Blockers (R258, R512); Where Left Off from Next Action and from the AI Progress Estimate (ACP-015 Section 4); CC-managed from externally managed artifacts (R256).
7. No Attention concept is introduced (R582 is out of scope for WP17), although R518 anticipates Attention items linking to Flag records.

## 6. Questions the two ACPs must answer

**Flags ACP**
- F-Q1. Where do Flag records live, and in what form? Is a separate durable record per Flag the intended reading of R535, and does it need a new persisted structure (it appears so)?
- F-Q2. How is a Flag tied to one project, and how is that tie validated?
- F-Q3. What states exist (active, dismissed, resolved, converted, per R120 and R264 to R268), who may cause each transition, how is an investigation and its outcome recorded before a reclassification (R121), and how is history preserved (R266)?
- F-Q4. R535 and Category 51 call for durable records for Blockers as well as Flags. How does a durable Blocker record relate to the existing `ProjectRecord.blockers` field, given the frozen schema, and what happens to each when a Flag is converted to a Blocker (R265) or a Blocker is downgraded to a Flag (R517)? The Flag-to-Blocker conversion workflow is the Document D (Steps 1 to 7, Category 4) open item concerning P4-R120's disposition mechanics. The Blocker-to-Flag downgrade is separately required by R517. Should both directions, and their record implications, be covered by this ACP?
- F-Q5. Who may raise a Flag? R118 allows any authorized project participant or AI, not only the owner. How does an AI-proposed Flag (Propose level, R542) differ from a Flag directly recorded by authorized AI, if Flags are designated for direct AI updates (Update level, R543)? Who carries out the investigation and the reclassification of R121, given R117, R119 and R263, and how are raising, investigating and reclassifying kept as separate recorded steps?
- F-Q6. What read interface does the Workspace use, and how are missing, invalid and duplicate Flag records presented?

**Where Left Off ACP**
- W-Q1. What is Where Left Off: a user-authored statement, a pointer to a Handover record, or the latest entry of some other persistent state (R413)?
- W-Q2. Where does it live, who writes it, and when (at the end of a work session, at a Handover, by AI proposal for owner approval)?
- W-Q3. Must the Handover record type exist first, or can Where Left Off stand alone? (R407 to R431 are Foundation requirements without a design.)
- W-Q4. How is it kept distinct from Next Action and the estimate, and how is an absent value presented without implying "nothing" (honest failure)?
- W-Q5. The AI-generated re-entry briefing (R769, R770) remains accepted direction with its implementation deferred in Document B. Does it stay outside this ACP, so that the source designed here is recorded facts only, while leaving room for the briefing to build on it later?

## 7. What this note does not decide

Any record design, storage location, schema, field, state set or interface; whether the two concepts share a mechanism; the Flags-to-Blockers conversion workflow; Attention; staleness; the Handover record type; Track B; or any change to the WP17 scope. It does not state that no source exists anywhere, only that none was found within the boundaries of Section 2.

## 8. Status and next steps

Scope approved by Kurt on 2026-12-02, after independent review by GPT against the repository. This approval covers the scope of this note only; it does not approve either ACP or any record design. Next, in order:
1. A requirements inventory for Flags, built from whole Matrix A categories (4, 19, 36 and 51) and a check of all of Matrix A for related requirements, then one for Where Left Off (Categories 4, 24, 26, 27, 44 and 62, with the same all-of-Matrix-A check). Each lists every applicable R-number with its disposition: binding, governing constraint, partial decision, genuine open question, deferred implementation, or out of scope. Each is independently reviewed and becomes the review baseline for its ACP.
2. The Flags ACP, then the Where Left Off ACP, each independently reviewed.

WP17 remains paused at the Round 3 specification draft. Nothing is implemented and no source is decided.

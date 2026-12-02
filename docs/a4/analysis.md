# Change request analysis (Steps 1 and 2)

Packet C13. System: Fair Exam, Prototype V2 (tag `v2`, live at https://dylan40907.github.io/hw3-sdd/v2/).
Spec quotes are from `specs/002-fair-exam-prototype-v2/spec.md`. Goal IDs are from `docs/goal_model_v2.py`.
Transcript cites use the HW3 matrix format: D- is Dylan's interview (CSV line), A- is Ashley's interview (timestamp).
New softgoals G-119 to G-122 are added by this analysis.

## Step 1: Analysis of each request

### A4-CR-1

From Alan, instructor: "I referred a flag, and when I looked at the referral document again afterward it seemed to list things I hadn't seen when I made the referral. What I hand to the integrity office has to stay exactly what I sent."

| Item | Answer |
| --- | --- |
| Quality and softgoal | Integrity of the referral record. New softgoal G-119 Maximize[ReferralDocumentMatchesWhatTheInstructorReviewed], under G-92 CompleteEvidentiaryRecordAvailable. Related: G-113 ReferralDocumentAssembled, G-25 CaseReferredToIntegrityOffice. |
| Obstacle | The referral document is built from the flag as it is at the moment of referral, not from what the instructor reviewed. Signals, answer groups or pauses that were added after the instructor last looked at the flag go into the document without the instructor seeing them. |
| Likelihood | Medium. The document itself never changes after it is created: `buildReferralDocument` deep-freezes a copy, and our check showed the stored document was identical after a later signal. But a signal added between the instructor's review and the referral does go in. We reproduced this with the rules code (a paste after the explanation request appears in the document; the flag gets the "New signals" mark). Same-incorrect-answer groups only form when exams end, and students with extra time finish later, so groups can join a flag the instructor already reviewed. Alan has about 40 students with accommodations (A-Alan 02:56:08). |
| Criticality | Major. The office needs evidence with "an intact chain of custody, so we can establish what was captured, when it was captured, and whether it has been altered" (D-Okoye L23), and a record of "who accessed, added, changed, or relied on each piece of material" (D-Okoye L71). A document with evidence the instructor never reviewed can be challenged, so the referral can fail. |
| Classification | Not a defect in the way the wording suggests. FR-012 already says "A referral document already created is not changed", and V2 keeps that promise (no defect, works as specified for that part). The real problem is a change of intent. FR-018 says "A referral MUST create a document with the flag, its evidence, the student's explanation and the instructor's reason", but no spec text says the instructor confirms the exact content, or that content added after review is left out. The new intent is that the document equals what the instructor reviewed and confirmed. |
| Affected artifacts | REQ-17, REQ-18 (FR-017, FR-018, last sentence of FR-012), User Story 7. Code: `js/rules/referral.js` (`refer`, `buildReferralDocument`), `js/ui/instructor-view.js` (refer form needs a preview and confirm step), `js/rules/flags.js` (`hasNewSignals`), `js/ui/office-view.js` (show when the instructor confirmed). Tests: `referral.test.js`, `flags.test.js`. |
| Side effect | (1) Referring takes one more step for Alan (G-11 workload). Likelihood High, criticality Minor. (2) Evidence that arrives after the referral is not in the document, so the office may decide without it (G-92). Likelihood Medium, criticality Minor if the instructor is told about later signals and can send an addition. |
| Feasible in the prototype | Yes. The referral flow and the "New signals" mark are already in V2, and a late signal can be simulated with mock data. |
| Assumptions | "Things I hadn't seen" means signals, groups or pauses added after the instructor last opened the flag. It does not mean the office view lays out the same content differently. "Stay exactly what I sent" means the content is fixed at the moment the instructor confirms, and later evidence goes into a separate addition, not into the original document. |

### A4-CR-2

From Jordan, student with approved extra time: "I get around the exam with the keyboard and a screen reader. When I asked for help, I couldn't tell whether the timer had actually stopped, and getting to the reason choices and back to my question took ages."

| Item | Answer |
| --- | --- |
| Quality and softgoal | Accessibility (keyboard and screen reader). New softgoal G-120 Maximize[HelpRequestUsableWithKeyboardAndScreenReader], contributing to G-43 Reduce[ExamStressFromUncertainty] and G-53 TimerPausedAndQuestionsHidden While SupportRequestOpen. |
| Obstacle | A student using a screen reader gets no announcement that the help request opened and the timer paused. The whole exam panel is redrawn, so keyboard focus is lost after each step and the student has to find the reason choices, the help panel and their question again while the timer is running. |
| Likelihood | High. We reproduced it on V2 with the keyboard only (Playwright). After Enter on "Request help", focus goes to the page body. After "Close help request", focus goes to the page body again. The page has no live region apart from the hidden error line, so "Help request open, timer paused" is never announced. The timer text has no paused state. |
| Criticality | Major. G-53 exists so the student does not lose time or stress about losing it. Jordan asked for "clear confirmation that the exam timer has stopped" (A-Jordan 21:24:57, 21:25:21) and needs "the exam instructions and timer to be clear" (D-Jordan L9). A screen reader user cannot perceive that confirmation at all. Finding their place again happens while the timer runs, so they also lose exam time. Minor is arguable because the timer does pause, but we rate it Major because the confirmation is part of the goal. |
| Classification | Change of intent. FR-010 says "While the request is open, the timer MUST pause, the questions MUST be hidden", and V2 does this. No spec text covers keyboard use, focus or screen reader announcements, and the spec has no accessibility requirement at all. Keyboard and screen reader support for the help request is new intended behavior. |
| Affected artifacts | REQ-10, REQ-11 (FR-010, FR-011), User Story 4. Code: `js/ui/student-view.js` (`renderExam`, `helpFormHtml`, the help button handler and the re-render that drops focus), `frontend/index.html` (a live region for status messages), `css/styles.css` (visible focus), `js/main.js` (`render` replaces the view on every update). Tests: no UI accessibility tests exist; new tests are needed. `timer.test.js` must still pass. |
| Side effect | (1) Moving focus automatically could surprise sighted keyboard users or announce too often (G-43). Likelihood Low, criticality Minor. (2) A faster reason choice could make students pick the first reason without thinking, so Alan gets less useful pause reasons (G-118). Likelihood Low, criticality Minor. |
| Feasible in the prototype | Yes. All changes are in the student view. Keyboard checks can be automated with Playwright and axe, and screen reader checks can be done by hand with NVDA or Windows Narrator. |
| Assumptions | "Took ages" means too many key presses and lost focus, not slow loading. "Couldn't tell whether the timer had stopped" means the paused state is not announced, not that the timer kept running (V2's timer does pause, `timer.test.js`). The target is WCAG 2.1 AA, since the course used it as the legal bar (ADA Title II). Jordan uses a common screen reader such as NVDA or JAWS on Windows with Chrome or Firefox. |

### A4-CR-3

From Alan, instructor: "When I open a student's flag, I have to go back and forth between the signals and the pauses to work out whether something happened around a help request or a dropped connection. The flag should make that obvious without me piecing it together."

| Item | Answer |
| --- | --- |
| Quality and softgoal | Usability (instructor review). Existing softgoals G-11 Reduce[ExamAndIntegrityCaseAdministrativeWorkload] and G-26 Minimize[HonestStudentsWronglyFlaggedOrInvestigated]. New softgoal G-121 Improve[SignalContextReadableAtAGlance], under G-26. |
| Obstacle | The flag detail lists the signals first and then the pauses in a separate "Context" list. Offline periods are not listed at all, only a "connection lost" tag on page leaves. The instructor has to compare timestamps by hand to see if a signal happened near a help request or an outage. |
| Likelihood | High. Reproducible on V2 for any flag with a pause (`signalList` and `contextList` in `js/ui/instructor-view.js` are separate). Alan described the same problem before the prototype: "too often we're piecing things together after the fact" (D-Alan L38) and "we can't spend hours reconstructing one suspicious pattern from scattered records" (D-Alan L52). |
| Criticality | Minor. Alan still gets every fact he needs from the flag and can still decide correctly, with extra time and effort. |
| Classification | Change of approach. The intent is already in the spec and V2 delivers it: FR-012 says each flag shows the signals "together with the student's accommodations and pauses as context", and O2 says "shown as context on each flag". So this is no defect, works as specified. Alan wants the same intent (separate technical problems from unusual behavior, O2, G-21) shown in a different way, such as one timeline or a mark on signals near a pause or outage. |
| Affected artifacts | REQ-12 (FR-012, O2), User Story 5. Code: `js/ui/instructor-view.js` (`signalList`, `contextList`, `renderFlagDetail`), `js/rules/flags.js` (`flagView`), `js/rules/signals.js` (`technicalEvent`, offline periods). Tests: `flags.test.js`. |
| Side effect | (1) Putting help reasons next to each signal makes personal reasons more visible to the instructor, which pulls against CR-4 and G-69. Likelihood Medium, criticality Minor. (2) A "near a pause" mark could lead the instructor to dismiss real signals too easily (G-2). Likelihood Low, criticality Minor, because no signals are recorded during an open help request anyway. |
| Feasible in the prototype | Yes. All data needed (signals, pauses, offline periods) is already stored in V2. |
| Assumptions | "Around" a help request or dropped connection means within a few minutes before or after; the exact window needs Alan. The change is in the instructor view only; the referral document is not changed by this request. |

### A4-CR-4

From Nkechi Okoye, academic integrity office: "The referral documents we receive carry every reason the student gave when asking for help, including personal matters that have nothing to do with the concern. I would rather our office not hold that kind of information unless it bears on the case."

| Item | Answer |
| --- | --- |
| Quality and softgoal | Privacy (data minimization). New softgoal G-122 Minimize[UnrelatedPersonalInformationHeldByIntegrityOffice], next to G-69 AvoidDiagnosisDisclosedToInstructors and G-71 MedicalDetailsKeptWithinDisabilityServices. |
| Obstacle | Every referral document copies all of the student's pauses with the full typed reason into `flag.context.pauses`, whether or not the pause is related to the signals. |
| Likelihood | High. Reproduced with the rules code: a typed reason "Family emergency, my mother called from hospital" appeared in the referral document for a paste signal that happened later. The office view shows it in the "Pauses" row. Interview evidence says students have private matters: Jordan does not want his diagnosis shared (D-Jordan L109, L112, L114; A-Jordan 21:32:10). Okoye wants "only relevant material relied upon" and unrelated family matters "handled as a privacy matter" (D-Okoye L41, L45). |
| Criticality | Major. For G-122, when the obstacle occurs the office holds the personal information and the goal is not met. The stated reason adds a second effect: students learn to hide the real reason, which weakens G-118. |
| Classification | Change of intent. The spec currently intends to include the pauses: FR-012 puts "the student's accommodations and pauses as context" on the flag, FR-018 puts "the flag, its evidence" in the document, and FR-011 records each pause "with the reason the student gave". Medical privacy was left out of scope on purpose ("Breaks, reduced-distraction mode, medical privacy (G-31, G-48, G-69 to G-71)"). Limiting what the office receives is new intended behavior. |
| Affected artifacts | REQ-18, REQ-11 (FR-018, FR-011, FR-012 context), User Story 7, the out-of-scope list. Code: `js/rules/referral.js` (`buildReferralDocument` copies `context.pauses`), `js/ui/office-view.js` (Pauses row), `js/ui/instructor-view.js` (refer form, if the instructor picks which pauses are relevant). Tests: `referral.test.js`. Goal model: G-69 to G-71 move closer to scope. |
| Side effect | (1) The office loses context it may need to judge a signal, such as a pause right before a page leave (D-Okoye L27, L66 say alerts need context). Likelihood Medium, criticality Major if a relevant pause is removed. (2) If the instructor decides which pauses are relevant, referring takes longer (G-11). Likelihood High, criticality Minor. |
| Feasible in the prototype | Partly. The prototype can show a mechanism (for example only the reason category, or only pauses near a signal, or the instructor marks relevant pauses). Which pauses "bear on the case" is a policy question for Okoye that the prototype cannot answer. |
| Assumptions | "Personal matters" means free-text reasons; the fixed choices (technical problem, question unclear, accessibility need) are not personal. "Bears on the case" means the pause is close in time to a signal in the flag. The instructor still sees all pause reasons, because the request is only about what the office holds. |

## Step 1: Comparison of requests

| Pair | Relationship | Reason |
| --- | --- | --- |
| A4-CR-1 and A4-CR-2 | Independent | CR-1 changes the instructor's referral flow and CR-2 changes the student's help request, with no shared code or goal. |
| A4-CR-1 and A4-CR-3 | Reinforcement | A clearer flag view (CR-3) makes it easier for the instructor to really review the content that CR-1 then fixes in the document. |
| A4-CR-1 and A4-CR-4 | Dependency (CR-4 depends on CR-1) | If pauses are removed after the instructor sends the document, the document no longer matches what was sent, so removal has to happen in the preview the instructor confirms under CR-1. |
| A4-CR-2 and A4-CR-3 | Independent | CR-2 is the student's view during the exam and CR-3 is the instructor's view after it. |
| A4-CR-2 and A4-CR-4 | Reinforcement | Both protect students who use the help request: CR-2 makes it usable and CR-4 makes it safe to give the real reason, so pause reasons become more useful. |
| A4-CR-3 and A4-CR-4 | Conflict | CR-3 wants pauses shown more prominently as context for each signal, and CR-4 wants personal pause reasons kept out of what the office holds. The conflict is strongest if the CR-3 view is carried into the referral document. |

## Step 2: Ranking and selection

Draft for the group to confirm.

| Rank | Request | Reason for the rank |
| --- | --- | --- |
| 1 | A4-CR-2 | High likelihood and Major criticality, reproduced on V2. Change of intent. Affects only the student view, has no dependency on another request, and its side effects are Low and Minor. WCAG gives a clear method to make it measurable. |
| 2 | A4-CR-1 | Major criticality, but Medium likelihood, and the literal claim (the document changed) is not true in V2. CR-4 depends on it, so it should come before CR-4. |
| 3 | A4-CR-4 | High and Major, but conflicts with CR-3, depends on CR-1, needs a policy decision from Okoye on what "bears on the case", and brings goals we left out of scope (G-69 to G-71) back in. |
| 4 | A4-CR-3 | Change of approach and Minor. V2 already meets FR-012. It is the cheapest to build but the lowest risk to leave for later. |

**Selected request:** A4-CR-2.

**Why the team chose the selected request over each of the other requests:**

- Over CR-1: both are Major, but CR-2 is High likelihood and we reproduced it with the keyboard in normal use. CR-1 needs a signal to arrive between review and referral, and the document Alan worried about never changes after it is sent.
- Over CR-4: CR-4 is also High and Major, but we cannot write a testable requirement for it until Okoye says which pauses bear on a case. It also conflicts with CR-3 and depends on CR-1.
- Over CR-3: CR-3 is a change of approach, so it does not meet the rule that the selected request must change the spec's intent, and it is only Minor.

**Conflicts between requests, and which request takes priority:** CR-3 and CR-4 conflict (context for the instructor and office vs. less personal information held by the office). Both stay in the goal model as conflict C8 between G-121 and G-122. Priority: G-122 (CR-4) for what goes into the referral document, and G-121 (CR-3) for what the instructor sees in the flag view, since the instructor already holds the pause reasons for the exam. Neither is implemented this sprint.

**Disagreement that remained:** (to be filled in by the group)

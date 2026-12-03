# Evidence for the living mode (Step 5)

- **Member:** Dylan Huang
- **Mode:** living
- **Branch:** `a4-living-dylan40907` (starting point from tag `v2`, commit `30a1556`; last commit `ecf28a4`)
- **Claude Code model:** Opus 5.5 (`/status`: "Default (Opus 5.5)") in both sessions, Claude Code 2.1.335, Team account (Andrew CMU). This is the model the group agreed on.
- **Effort level:** high (`/effort`) in both sessions, as agreed. Auto memory off (`/memory`). No personal `CLAUDE.md`; the setup script's shared project settings applied.
- **Time spent:** Dec 3, 2026, 12:03 PM to 2:48 PM ET (about 2 h 45 min including my checks). Agent working time in the implementation session (`9fd1410c`): about 21.5 min over 6 prompts (3.2, 2.4, 11.3, 4.1, 0.2 and 0.2 min). Fresh-session probe (`a088ccc5`): 1 min 17 s.
- **Session logs:** `docs/a4/session-logs-living/` (2 files), copied after Step 5 with `bash a4-kit/a4-setup.sh save-logs living`
- **Check outputs:** `docs/a4/living-checks/`

**Deviation from the measurement conditions.** `quality-requirement.md` section 5 says the manual screen reader checks use Chrome on macOS with VoiceOver. I only have a Windows laptop, so I used NVDA 2026.3.2 with Chrome on Windows 11, as the assumption row in section 5 allows. The automated checks ran in Chromium (Playwright) because the group script's `channel: 'chrome'` needs an installed Chrome on the machine running it. `living-checks/measure-chromium.mjs` is the group script with only that launch line and the import changed.

**Commits on the branch**

| Commit | Time | What |
| --- | --- | --- |
| `308d0e4` | 12:12 PM | Consolidate `specs/001` and `specs/002` into one living spec, `specs/002-fair-exam-prototype-v2/spec.md`; delete `specs/001` |
| `df883f5` | 12:39 PM | Spec for A4-CR-2: US8, FR-024 to FR-027, SC-007 to SC-010, clarifications |
| `e8c3b72` | 12:59 PM | Spec: shortcut must use a modifier key and be named on the start and exam pages; FR-024 to FR-027 come from A4-CR-2 |
| `28268cb` | 12:59 PM | Plan, tasks (Phase 11), research, data model, contracts, quickstart, traceability, code and tests |
| `ce52d10` | 1:56 PM | Spec: FR-027 means the question before heading to the help controls; focus moves apply to mouse users too |
| `197d612` | 1:56 PM | Code, tests and plan docs for the FR-027 fix |
| `97e7e8b` | 2:33 PM | T057 done with NVDA and Chrome on Windows |
| `ecf28a4` | 2:34 PM | Traceability: SC-007 to SC-010 checked |

The last two commits change only `tasks.md` and `docs/traceability.md`, so the code checks on `197d612` hold for the final commit.

## 1. Acceptance criteria

All results are on commit `197d612` unless a row says otherwise. Automated checks: 5 tries from each of questions 1 to 3 (15 tries) with the group script, plus my keyboard script (`living-checks/keyboard-check.mjs`).

| Criterion | Baseline on V2 | Result on this branch | Target met? | Evidence |
| --- | --- | --- | --- | --- |
| AC-1 (a) message shown | Pause: "Help request open, timer paused" appears within 3 ms but is not announced. Resume: no "running" message within 3 s. | A line under the countdown says "Timer paused. Your help request is open." within 6 to 11 ms of Enter, and "Timer running." within 6 to 16 ms of closing, in 15 of 15 tries. The message reaches screen readers through the focused control's name, not a live region, so the script's live-region columns are empty by design. | Yes | `living-checks/measure-output-197d612.txt`, columns `ac1_pauseMsgMs`, `ac1_resumeMsgMs` |
| AC-1 (b) read by a screen reader | VoiceOver reads nothing about the timer on pause or resume. | NVDA with Chrome on Windows, from question 2, 5 of 5 tries, with no extra key press. On open it read "Timer paused. Your help request is open. Close help request button". On close it read "Timer running. Answer to question 2 edit 42", so the running message comes before the question. The countdown was never read out. | Yes (with NVDA instead of VoiceOver) | `living-checks/nvda/try1-open-q2.png`, `try1-close-q2.png`, `try2-q2.png`, `try3-4-q2.png`, `try5-q2.png` |
| AC-2 keys to reason choices | 3 from question 1, 5 from question 2, 7 from question 3 (Shift+Tab). | Alt+H moves focus to the reason list in 1 key press from questions 1, 2 and 3. NVDA announces the shortcut on the list ("collapsed Alt+ H"), and the start and exam pages state it. The Shift+Tab count is still 3, 5 and 7, because the tab order is a boundary and did not change. FR-025 counts a shortcut as 1 key press. | Yes (with the shortcut) | `living-checks/keyboard-check-197d612.json` (`altH`), `measure-output-197d612.txt` (`ac2_keysToReasons`, Shift+Tab only) |
| AC-3 focus on open | Focus on `BODY` in 15 of 15 tries. | Focus on the "Close help request" button in 15 of 15 tries, 0 key presses to the close control, and Enter alone closes it. | Yes | `measure-output-197d612.txt` (`ac3_focusAfterOpen`, `keysToClose`) |
| AC-4 focus on close | Focus on `BODY` in 15 of 15 tries. | Focus on the answer field of the question I started from in 15 of 15 tries (q1, q2, q3), 0 key presses back. Typed answers are still in their fields. Also correct for Alt+H from each question, Shift+Tab from question 3's Submit button, Tab forward from question 1 to 2 and then Shift+Tab, and clicking question 2 and then Shift+Tab. With no question focused yet, focus goes to question 1 (spec edge case). On `28268cb` the Shift+Tab path from questions 2 and 3 went to question 1 (problem 7). | Yes on `197d612` | `measure-output-197d612.txt` (`ac4_focusAfterClose`), `keyboard-check-197d612.json` (`tabPath`, `extra`), `measure-output-28268cb.txt` |
| Boundaries | | FR-010 and FR-011 unchanged: a request with no reason is still refused, and the pause still appears in the referral document as "Technical problem, 30 s". The countdown is not in any live region. Mouse users click the same controls; focus now also moves for them, which the spec records. The tab order of the exam page (12 stops) is identical to V2. `node --test`: 122 of 122 pass (104 in V2; no test removed or weakened). | Yes | `living-checks/regression-diff-197d612.txt`, `keyboard-check-197d612.json` (`tabOrder`, `timerLiveRegion`) |

## 2. Regression check

V2 RTM (`docs/traceability.md`, V2 table) marks 16 requirements fully satisfied: REQ-01 to REQ-08, REQ-11 and REQ-13 to REQ-19 (REQ-09, REQ-10 and REQ-12 are partial). I re-verified them two ways:

- `node --test` in `frontend/` on a clean copy of `197d612`: 122 of 122 pass, including every V2 test file (`timer`, `start-page`, `versions`, `store`, `exam-events`, `signals`, `grouping`, `flags`, `referral`).
- `living-checks/regression-diff.mjs`: the same end-to-end flow on V2 (tag `v2`) and on this branch, with a fixed clock, comparing the visible text after each of 23 steps. 12 steps are identical. The other 11 differ only by the new lines: the shortcut hint, the "Timer running." / "Timer paused. Your help request is open." line, and the help panel heading "Help request open" (was "Help request open, timer paused").

| Requirement | Still satisfied? | Evidence |
| --- | --- | --- |
| REQ-01 Extra time applied | Yes | `timer.test.js`, `start-page.test.js`; flow step 01 shows "50% extra time" and the same end time as V2 |
| REQ-02 One start page | Yes | `start-page.test.js`; flow steps 01 to 02 (only the shortcut line added, as FR-025 requires) |
| REQ-03 Own version, recorded | Yes | `versions.test.js`; flow step 02 shows the same question versions as V2 |
| REQ-04 Answers autosaved | Yes | `store.test.js`, `versions.test.js`; flow step 04 "Saved" as in V2; NVDA tries kept the typed "42" |
| REQ-05 Fullscreen requested | Yes | `exam-events.test.js`; `exam-events.js` unchanged |
| REQ-06 Page leave or fullscreen exit | Yes | `signals.test.js`, `exam-events.test.js`; flow step 05, and the referral document lists "Left the exam page ... Away from the exam page for 8 s" exactly as V2 |
| REQ-07 Paste recorded | Yes | `signals.test.js`; flow step 06 and the referral document line "Pasted into the answer for question 2", same as V2 |
| REQ-08 Fast answer, not after outage or help | Yes | `signals.test.js` (including after help closes); `signals.js` unchanged |
| REQ-11 Pause with reason and length | Yes | `timer.test.js`; referral document shows "Pauses: Technical problem, 30 s" on both versions |
| REQ-13 Review before student sees | Yes | `flags.test.js`; flow step 12 "No flags need your explanation" before the instructor asks, same as V2 |
| REQ-14 Dismiss, no referral | Yes | `flags.test.js` (`dismiss`); `flags.js` unchanged |
| REQ-15 Student sees flag after request | Yes | `flags.test.js`; flow step 17 identical to V2 |
| REQ-16 Student explains | Yes | `flags.test.js`; flow step 18 identical to V2 |
| REQ-17 Refer after explanation or deadline | Yes | `referral.test.js`; flow steps 19 to 20 identical to V2 |
| REQ-18 Referral document | Yes | `referral.test.js`; flow step 22 identical to V2 (every signal, extra time, pauses, explanation, reason) |
| REQ-19 Office reads the document | Yes | `referral.test.js`; flow steps 21 to 23 identical to V2, and the document is unchanged an hour later |

## 3. Problems found

| Problem | Stage | How the problem was detected | Type | Response |
| --- | --- | --- | --- | --- |
| 1. `specs/002` research, data model and contracts were written as "same as V1 except ..." and pointed at `specs/001`. Once 001 was deleted they were incomplete and their links broke, as did links in `README.md` and `docs/traceability.md`. | Specify (consolidation) | The agent reported it at the first stop | Maintenance issue | I told it to rewrite them as complete documents at the plan step and point README and traceability links at the `v1` tag. Done in `df883f5` and `28268cb`. |
| 2. Two behaviors in the V2 code were in neither spec: Finish exam asks for confirmation, and a typed reason wins over a picked one. | Specify (consolidation) | The agent found them while merging the specs | Requirements issue | Added to the spec as a clarification session (`df883f5`). |
| 3. The spec's source line said "where this spec and the goal model differ, the goal model wins", but FR-024 to FR-027 come from A4-CR-2 and are not in `docs/goal-model.md`. | Specify | My review of the spec diff (the agent asked whether to add REQ-20 to the goal model) | Maintenance issue | Source line now says US8, FR-024 to FR-027 and SC-007 to SC-010 come from A4-CR-2 (`e8c3b72`). |
| 4. The acceptance criteria name the group's measurement script, which the agent cannot see (the setup removes `docs/a4`). | Specify | The agent asked about it | Maintenance issue | I told it which `data-*` hooks the script uses. It kept them and added a test and a contract entry for them. |
| 5. The agent put its own default (focus goes to question 1 when no question was worked on) under Clarifications, as if a stakeholder had answered it. | Specify | The agent corrected itself before stopping | Requirements issue | Moved to Assumptions; kept as an edge case. |
| 6. Focus moves after opening and closing help also apply to mouse users. Unclear whether that breaks the boundary "mouse flow unchanged". | Implement | The agent asked at stop 3 | Requirements issue | I decided the boundary is about the clicks, which did not change. The spec now says the focus moves apply to everyone (`ce52d10`). |
| 7. FR-027 defined "the question the student was last working on" as the answer field or Submit button that last had focus. Using Shift+Tab from question 2 or 3 passes question 1's field, so closing help returned to question 1. The code followed the spec. | Validate | My measurement: the group script's `ac4_focusAfterClose` showed q1 in all 15 tries on `28268cb`, and my keyboard check confirmed it. The agent's own tests and headless checks did not catch it. | Requirements issue | I told the agent to fix the FR-027 wording first, then the code, without changing the tab order. Fixed in `ce52d10` and `197d612` with 6 new tests. |
| 8. While fixing problem 7, "a run of Tab or Shift+Tab presses counts as one move" was still not enough: Tab forward from question 1 to 2, then Shift+Tab, counted as one run and returned to question 1. | Implement | The agent's own browser check during the fix | Requirements issue | The agent added "a change of direction starts a new run" to the spec and asked me to check the wording. I accepted it. |
| 9. After the screen reader check, `docs/traceability.md` still said SC-007 to SC-010 were not checked, and the spec, plan and quickstart still name VoiceOver on macOS while the check used NVDA on Windows. | Validate | The agent pointed it out after ticking T057 | Maintenance issue | Traceability updated (`ecf28a4`). Spec, plan and quickstart left as they are because `quality-requirement.md` names VoiceOver. |
| 10. Any loss of window focus (for example a system dialog) counts as a page leave, re-renders the exam, and drops keyboard focus to the page body. A screen reader user then has to find their place again. | Validate | Seen during the NVDA check, when another window briefly took focus | Implementation defect (in V2, not caused by this change) | Not fixed; outside A4-CR-2. Recorded here. |
| 11. The reason behind the targets (why 1 s and 3 key presses) and the accepted trade-off (quicker reason choices may give Alan less useful reasons, G-118) are in no file the agent can see. The living spec keeps what to build, not why. | Validate | Fresh-session probe, question 2 | Maintenance issue | Not fixed; recorded for the learning log. |
| 12. Repository files disagree: `docs/initial-spec.md` (REQ-10 with no reason and no hidden questions) and `.specify/memory/constitution.md` (names `initial-spec.md` as the REQ source) against `docs/goal-model.md` and the spec. The problem already existed in V2 and the consolidation did not catch it. | Validate | Fresh-session probe, question 5 | Maintenance issue | Not fixed; recorded. |
| 13. `docs/traceability.md` cites only the question 2 result for SC-008 to SC-010, which need results from every question. | Validate | Fresh-session probe, question 5 | Maintenance issue | Not fixed in the repo. Results for all three questions are in section 1 of this file. |

## 4. Interventions

| Moment | Knowledge supplied | Source of the knowledge |
| --- | --- | --- |
| First prompt (12:09 PM) | Sections 1 to 3 of the quality requirement (selected change request, refinement, acceptance criteria) pasted as given. Instruction to consolidate into one spec and stop for review. | An artifact the agent could not see (`docs/a4/quality-requirement.md`) |
| After stop 1 (12:29 PM) | Rewrite the 002 research, data model and contracts as complete documents at the plan step. Point README and traceability links to the `v1` tag. Add the Finish confirmation and typed-reason rules. Then write the spec for A4-CR-2. | My own judgment, on code the agent could see |
| After stop 2 (12:41 PM) | Focus goes to question 1 when no question was worked on (accepted). A shortcut must combine a modifier key, never a single character key, so it does not clash with screen reader keys (WCAG 2.1.4), and both pages must name it. | My own memory (L7 accessibility lecture, WCAG 2.1) |
| After stop 2 (12:41 PM) | FR-024 to FR-027 come from change request A4-CR-2, not from the goal model, so don't add REQ-20 to the goal model; fix the source line instead. | An artifact the agent could not see (`docs/a4/analysis.md`, change request packet) |
| After stop 2 (12:41 PM) | The group script finds controls by `data-help-reason`, `data-action="open-help"`, `data-action="close-help"` and `data-question-id`; keep them. | An artifact the agent could not see (`docs/a4/baseline/measure.mjs`) |
| After stop 3 (1:50 PM) | Focus moving for mouse users is fine because the clicks did not change; add that to the spec. Leave T057 open for our screen reader check. | My own judgment |
| After stop 3 (1:50 PM) | The Shift+Tab bug from questions 2 and 3, and the instruction to fix the FR-027 wording before the code and keep the tab order. | My own measurement (group script output and my keyboard check), which the agent could not see |
| After stop 4 (2:33 PM) | NVDA result (5 of 5 from question 2). Update T057 to NVDA with Chrome on Windows. | My own measurement |
| After stop 5 (2:34 PM) | Keep the spec's VoiceOver wording because our requirement names it; mark SC-007 to SC-010 checked in traceability. | An artifact the agent could not see (`docs/a4/quality-requirement.md` section 5) |

## 5. Fresh-session probe

New session `a088ccc5` in the working folder after the last commit, Opus 5.5, effort high. [quality] = keyboard and screen reader accessibility, [feature] = the help request (the same wording Ashley used). All five questions were asked in one message.

| Question | Answer from the agent | Correct? | File that supplied the answer |
| --- | --- | --- | --- |
| 1. What is the current target for keyboard and screen reader accessibility on the help request, and which file states the target? | SC-007 to SC-010 (from A4-CR-2 AC-1 to AC-4): message within 1 s (minimum 2 s) and read with no extra key press; at most 3 key presses from each question (minimum 5, not growing); focus on the close control and Enter closes; focus back on that question's answer field (minimum: its field or Submit). Behavior rules FR-024 to FR-027. Measured on Chrome, macOS, VoiceOver. | Yes. Matches AC-1 to AC-4 targets and minimums. | `specs/002-fair-exam-prototype-v2/spec.md` (SC-007 to SC-010, FR-024 to FR-027) |
| 2. Why was that target chosen, and what trade-off was accepted? | Why: User Story 8 (stress and lost time for students using assistive technology, G-53, Jordan). It said nothing in the repo explains why 1 s and 3 key presses. Trade-offs: research R8 (message through the focused control's name instead of a live region), R9 (one Alt+H shortcut instead of help controls at each question), R10 (focus moves for mouse users too), and the older conflict C3. | Partly. The "why" for the feature is right, but it could not give the reasons for 1 s and 3 key presses. It missed the accepted trade-off: the usefulness of pause reasons for the instructor (G-118), accepted because Jordan's lost time cannot be given back and Alan can still follow up. Those are only in `docs/a4/quality-requirement.md`. | `spec.md` (US8), `research.md` (R8 to R10) |
| 3. What must not change when someone next modifies the help request? | FR-010 and FR-011; the mouse flow; the tab order; a modifier-key shortcut named on both pages (WCAG 2.1.4); the countdown not read out; typed answers kept; the measurement hooks. | Yes. Covers every boundary in the quality requirement except "npm test still passes". | `spec.md`, `contracts/ui.md`, `research.md` R12, `tasks.md` Phase 11 |
| 4. Which earlier rules about the help request still apply after this change? | FR-010 (reason required, typed wins, one open request, timer pauses, questions hidden, no signals, request recorded, no maximum length yet), FR-011, FR-001 and FR-020 (pauses extend the end time), FR-008 and dependency D4 (no fast-answer flag after help), FR-022. | Yes | `spec.md` |
| 5. Do any files in this repository disagree about how the help request should behave? List the files. | (a) VoiceOver on macOS in `spec.md`, `plan.md`, `quickstart.md`, `tasks.md` Phase 11 and `research.md`, against NVDA on Windows in `tasks.md` T057 and `docs/traceability.md`, with no recorded decision. (b) `docs/traceability.md` says SC-007 to SC-010 were checked but cites only question 2. (c) REQ-10 in `docs/initial-spec.md` and `.specify/memory/constitution.md` against `docs/goal-model.md` and `spec.md`. (d) The hook list has 4 entries in `research.md`, `plan.md` and `tasks.md` but 5 in `contracts/ui.md`. Also, the `README.md` V1 to V2 table does not mention A4-CR-2. | Yes. All are real. (a) is our measurement deviation, which is recorded only in `quality-requirement.md` and this file, not in the repo the agent sees. (c) already existed in V2. See problems 9, 11, 12 and 13. | The files listed |

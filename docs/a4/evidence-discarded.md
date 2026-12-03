# Evidence for a single mode (Step 5)

- **Member:** Ashley Qian
- **Mode:** discarded
- **Branch:** `a4-discarded-ashley`
- **Claude Code model:** Opus 5.5
- **Effort level:** high
- **Time spent:** implementation session 24 min, checks 14 min, fresh-session probe 7 min
- **Session logs:** `docs/a4/session-logs-discarded/` (`implementation.jsonl`, `probe.jsonl`)
- **Commits:** `16c02dc` starting point, `08363b8` spec and plan, `6b8edc9` implementation

## 1. Acceptance criteria

Measured with the baseline script `docs/a4/baseline/measure.mjs` and with `docs/a4/baseline/shortcut-check.mjs` for the new Option+H shortcut, 5 tries from each question. The automated outputs are in `docs/a4/baseline/`. VoiceOver checks were done by hand.

| Criterion | Baseline on V2 | Result on this branch | Target met? | Evidence |
| --- | --- | --- | --- | --- |
| AC-1 Timer state message | No message is announced on pause or on resume. | The message appears within 1–3 ms on pause and 7–9 ms on resume. VoiceOver reads "Timer paused" after the close button, and "Timer running" twice after the question. | Minimum met. Target partially met: the message is heard on both pause and resume, but on resume it is read after the focused question, and it is read twice. | `discarded-output.txt`; Manual VoiceOver trials |
| AC-2 Reaching the reason choices | 3, 5 and 7 key presses from questions 1, 2 and 3 | 1 key press (Option+H) from every question. Shift+Tab is still 3, 5 and 7. | Yes | `shortcut-check.mjs`; `discarded-output.txt` |
| AC-3 Focus when help opens | Focus lost (`BODY`) in every try | Focus is on "Close help request" in every try, and pressing Enter closes the request and resumes the timer. | Yes | `discarded-output.txt`; Manual VoiceOver trials |
| AC-4 Focus when help closes | Focus lost (`BODY`) in every try | With Option+H: back to the same question with the answer kept, in every try. With Shift+Tab: from questions 2 and 3, focus goes to question 1. | Partially: fulfilled with Option+H, not with Shift+Tab | `shortcut-check.mjs`; `discarded-output.txt`; Manual VoiceOver trials |

## 2. Regression check

Checked with `docs/a4/baseline/regression.mjs`, one walk through the student, instructor and office views. It passes every requirement on both V2 and this branch (`v2-regression.txt`, `discarded-regression.txt`). All existing unit tests still pass on this branch. No file in `frontend/js/rules/` and no existing test was changed.

| Requirement | Still satisfied? | Evidence |
| --- | --- | --- |
| REQ-01 Extra time applied | Yes | Timer starts at 1:30:00 for a 60-minute exam with 50% extra time |
| REQ-02 One start page | Yes | Rules, time, accommodations and what is detected are on one page |
| REQ-03 Own version, recorded | Yes | Each question is filled in, and 3 versions are stored |
| REQ-04 Answers autosaved | Yes | The answer is still there after reload |
| REQ-05 Fullscreen requested | Yes | Fullscreen is requested when the exam starts |
| REQ-06 Page leave or fullscreen exit | Yes | Page leave and fullscreen exit are recorded |
| REQ-07 Paste recorded | Yes | A paste into question 2 is recorded |
| REQ-08 Fast answer, not after outage or help | Yes | Submitting within 30 s of returning is recorded |
| REQ-11 Pause with reason and length | Yes | The pause is stored with its reason and length and shown in the instructor's exam record |
| REQ-13 Review before student sees | Yes | The student sees no flag before the instructor asks |
| REQ-14 Dismiss, no referral | Yes | A dismissed flag cannot be referred |
| REQ-15 Student sees flag after request | Yes | The flag and its signals appear after the request |
| REQ-16 Student explains | Yes | The explanation is submitted before the deadline |
| REQ-17 Refer after explanation or deadline | Yes | Refer becomes available after the explanation |
| REQ-18 Referral document | Yes | The document holds the flag, evidence, explanation and reason |
| REQ-19 Office reads the document | Yes | The office opens the referral and sees each section |

## 3. Problems found

| Problem | Stage | How the problem was detected | Type | Response |
| --- | --- | --- | --- | --- |
| 1. The agent wrote code before any spec or plan. | Specify | `git status` showed changed code and no spec files | Implementation defect | Asked the agent to write a spec and plan first (intervention 2) |
| 2. With Shift+Tab, closing help sends focus to question 1 instead of the question the student was on. | Validate | `measure.mjs` run. The agent only tested Option+H. | Requirements issue | Recorded, not fixed |
| 3. On resume, "Timer running" is read twice, and after the question instead of before or together with it. | Validate | Manual VoiceOver trials | Implementation defect | Recorded, not fixed |
| 4. The new spec artifacts disagree with each other. `spec.md` says the timer message changes only on pause or resume, but `data-model.md` and the code also set it when the exam starts. `spec.md` also gives the key-press target as 1 in one place and 3 in another. | Specify, plan | Fresh-session probe, question 5 | Maintenance issue | Recorded |
| 5. Some references point to nothing. `spec.md` points to `docs/a4/baseline/measure.mjs`, which is not on the branch, and code comments cite FR numbers that no file defines. | Specify | Fresh-session probe, questions 1 and 4 | Maintenance issue | Recorded |
| 6. The reasons behind the targets are missing. Nothing on the branch explains why the targets are 1 s and 3 key presses, or the trade-off the group accepted. | Specify | Fresh-session probe, question 2 | Maintenance issue | Recorded |

## 4. Interventions

| Moment | Knowledge supplied | Source of the knowledge |
| --- | --- | --- |
| 1. Implement. The agent tried to look outside the working folder for a test tool. | "Don't look outside this folder. If you need Playwright or any other tool, install it inside this working folder." | Own memory |
| 2. Implement. The agent changed code without writing a spec. | "Before implementing, write a new spec for this change, then a plan, then implement." | An artifact the agent could not see: the assignment handout |

The agent asked no questions.

## 5. Fresh-session probe

Asked in a new session after both commits. Judged against `docs/a4/quality-requirement.md` and the V2 spec.

| Question | Answer from the agent | Correct? | File that supplied the answer |
| --- | --- | --- | --- |
| 1. What is the current target for keyboard and screen reader accessibility on the help request, and which file states the target? | Lists the target and minimum for each criterion and says `spec.md` is the only file that states them. | Yes | `spec.md` |
| 2. Why was that target chosen, and what trade-off was accepted? | Ties each target to Jordan's words, but says nothing explains the specific numbers. Lists design trade-offs, such as the shortcut and "running" being read twice. | Partially: the reasons for the numbers and the group's trade-off are missing. | `spec.md`, `research.md`, `plan.md` |
| 3. What must not change when someone next modifies the help request? | The original help request behavior, the mouse flow, the tab order, answers kept, tests passing, and the new accessibility behavior. | Yes | `spec.md`, `contracts/exam-page-ui.md` |
| 4. Which earlier rules about the help request still apply after this change? | All still apply. Rebuilds FR-010, FR-011 and three related rules from code comments and test names. | Partially: it misses that a help request has no maximum length (FR-010) and that pauses are shown to the instructor (FR-011), because the original spec is not on the branch. | Code comments and tests |
| 5. Do any files in this repository disagree about how the help request should behave? List the files. | Yes, two: when the timer message may change, and whether the key-press target is 1 or 3. | Yes | `spec.md`, `data-model.md`, `plan.md`, `research.md`, `student-view.js` |

Correct: 3 of 5. Partially correct: 2.

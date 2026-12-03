# Quality requirement (Step 3)

Each member pastes sections 1 to 3 of this file as the first message of the Claude Code session.

## 1. Selected change request

| Field | Value |
| --- | --- |
| ID | A4-CR-2 |
| From | Jordan, student with approved extra time |
| Request | "I get around the exam with the keyboard and a screen reader. When I asked for help, I couldn't tell whether the timer had actually stopped, and getting to the reason choices and back to my question took ages." |
| Stated reason | Students who rely on assistive technology end up with the stress and lost time that the help request was meant to prevent. |

## 2. Requirement

**R-1 Timer state message**

Refinement: "I couldn't tell whether the timer had actually stopped" → when the timer pauses or resumes, the user should be notified → the page shows a message each time the timer pauses or resumes.

WHEN the timer pauses or resumes,
THE SYSTEM SHALL show a message saying the timer is paused or running within 1 s.

**R-2 Keeping the user's place**

Refinement: "getting to the reason choices and back to my question took ages" → the user should get to the reason choices and back to their question quickly → the reason choices can be reached from any question in a few key presses, and after opening or closing a help request, keyboard focus stays where the user is working instead of going back to the top of the page.

WHEN the user is on any question,
THE SYSTEM SHALL let the user reach the reason choices in at most 3 key presses.
WHEN the user opens a help request,
THE SYSTEM SHALL move keyboard focus to the control that closes the help request.
WHEN the user closes the help request,
THE SYSTEM SHALL move keyboard focus back to the question the user was on.

## 3. Acceptance criteria

### AC-1 Timer state message

- **What is measured:**
  - Feature: the timer state message on the exam page.
  - Actor: a student taking the exam.
  - Allowed behavior: when the timer pauses (help request opened) or resumes (help request closed), a message saying the timer is paused or running appears, and a screen reader user hears it without pressing any extra key.
  - Conditions: desktop Chrome on macOS, mock exam data, keyboard only, VoiceOver on.
- **How the criterion is measured:**
  - Start the exam as a student with VoiceOver on. From question 2, open a help request with the keyboard, then close it. Repeat 5 times.
  - (a) Automated (Playwright, `docs/a4/baseline/measure.mjs`): for each pause and resume, check whether the page shows a message saying "paused" or "running", and the time from the key press until it appears.
  - (b) Manual (VoiceOver): for each pause and resume, check whether VoiceOver says the timer is paused, or says it is running before or together with the question, without the user pressing any extra key.
- **Target:** in 5 of 5 tries, for both pause and resume, the message appears within 1 s and VoiceOver reads it.
- **Minimum acceptable:** in 5 of 5 tries, for both pause and resume, the message appears within 2 s and VoiceOver reads it.
- **Boundary:**
  - FR-010 is unchanged: the timer pauses, the questions are hidden and no signals are recorded while help is open.
  - The timer is not read out every second, so the screen reader does not get noisier.
  - The mouse flow is unchanged.
  - `npm test` still passes.

### AC-2 Reaching the reason choices

- **What is measured:**
  - Feature: the reason choices of the help request on the exam page.
  - Actor: a student taking the exam.
  - Allowed behavior: from the answer field of any question, the student reaches the reason choices with the keyboard.
  - Conditions: desktop Chrome on macOS, mock exam data (3 questions), keyboard only.
- **How the criterion is measured:**
  - Automated (Playwright, `docs/a4/baseline/measure.mjs`): put focus in the answer field of question 1, 2 and 3 in turn. Press keys until focus is on the reason choices, and count the key presses (each Tab, Shift+Tab, arrow key or shortcut counts as 1). Repeat 5 times per question.
  - Manual: repeat the same walk once by hand to confirm the counts.
- **Target:** at most 3 key presses from every question.
- **Minimum acceptable:** at most 5 key presses from every question, and the count does not grow with the question number.
- **Boundary:**
  - FR-010 is unchanged: the student must still pick or type a reason before the request opens.
  - The mouse flow is unchanged.
  - The tab order through the questions and answer fields is unchanged.
  - `npm test` still passes.

### AC-3 Focus when a help request opens

- **What is measured:**
  - Feature: keyboard focus after a help request opens.
  - Actor: a student taking the exam.
  - Allowed behavior: when the student opens a help request with the keyboard, focus moves to the control that closes the help request.
  - Conditions: desktop Chrome on macOS, mock exam data (3 questions), keyboard only, VoiceOver on.
- **How the criterion is measured:**
  - Automated (Playwright, `docs/a4/baseline/measure.mjs`): from the answer field of question 1, 2 and 3 in turn, pick a reason and open a help request with the keyboard. Right after it opens, record which element has focus (`document.activeElement`). Repeat 5 times per question.
  - Manual (VoiceOver): repeat once from question 2 and record what VoiceOver reads after the request opens.
- **Target:** in every try, focus is on the control that closes the help request, and pressing Enter, with no other key press first, closes the request.
- **Minimum acceptable:** in every try, focus is inside the help request content, and the close control is at most 1 key press away.
- **Boundary:**
  - FR-010 is unchanged: the timer pauses, the questions are hidden and no signals are recorded while help is open.
  - FR-011 is unchanged: the pause is recorded with the student's reason.
  - AC-1 still holds: moving focus does not stop the "paused" message from being read.
  - The mouse flow is unchanged.
  - `npm test` still passes.

### AC-4 Focus when a help request closes

- **What is measured:**
  - Feature: keyboard focus after a help request closes.
  - Actor: a student taking the exam.
  - Allowed behavior: when the student closes a help request with the keyboard, focus returns to the question the student was last working on before asking for help.
  - Conditions: desktop Chrome on macOS, mock exam data (3 questions), keyboard only, VoiceOver on.
- **How the criterion is measured:**
  - Automated (Playwright, `docs/a4/baseline/measure.mjs`): from the answer field of question 1, 2 and 3 in turn, open a help request with the keyboard, then close it. Right after it closes, record which element has focus (`document.activeElement`). Repeat 5 times per question.
  - Manual (VoiceOver): repeat once from question 2 and record what VoiceOver reads after the request closes.
- **Target:** in every try, focus is on the answer field of the question the student was on.
- **Minimum acceptable:** in every try, focus is on the answer field or the Submit button of the question the student was on.
- **Boundary:**
  - FR-010 is unchanged: the timer resumes and the questions are shown again.
  - Answers typed before the help request are still in their fields after it closes.
  - AC-1 still holds: the "running" message is read before or together with the question.
  - The mouse flow is unchanged.
  - `npm test` still passes.

## 4. Supporting analysis

**WCAG 2.1 AA success criteria checked against the V2 help request flow**

| Success criterion | What it asks for | V2 finding | Criterion |
| --- | --- | --- | --- |
| 4.1.3 Status Messages (AA) | A status change can be read by a screen reader without moving focus to it | "Help request open, timer paused" is plain text and is not read out. Nothing is shown when the timer resumes. | AC-1 |
| 2.4.3 Focus Order (A) | Focus moves in an order that keeps meaning and operability | Opening or closing a help request redraws the exam panel, and focus falls back to the page itself | AC-3, AC-4 |
| 2.1.1 Keyboard (A) | Every function works from the keyboard | Fulfilled: the student can open and close a help request with the keyboard alone, but it takes too many key presses | AC-2 |

Checked and left out of scope: 2.4.7 Focus Visible. V2 has no custom focus style, but the browser's default outline is shown, so the student can see where focus is.

**Task analysis: a help request round trip from question 2 in V2** (measured with `docs/a4/baseline/measure.mjs` in Chrome)

| Step | Keys | Presses | Needed or caused by lost focus |
| --- | --- | --- | --- |
| Answer field of Q2 → reason choices | Shift+Tab | 5 | Needed, but grows by 2 for every later question (3, 5, 7 from Q1, Q2, Q3) |
| Pick a reason | Arrow | 1 | Needed |
| Reason choices → Request help | Tab | 2 | Needed |
| Open the request | Enter | 1 | Needed |
| → Close help request | Tab | 1 | Lost focus |
| Close the request | Enter | 1 | Needed |
| → answer field of Q2 | Tab | 6 | Lost focus |
| **Total** | | **17** | **7 of 17 caused by lost focus** |

After the redraw, Chrome continues Tab from where the removed element was, which keeps the lost-focus steps short with Tab. VoiceOver does not: its cursor moves to the web content as a whole, and nothing is read until the user navigates back into the page. This gives AC-3 and AC-4 (remove the presses caused by lost focus) and AC-2 (stop the trip to the reason choices from growing with the question number).

## 5. Assumptions

| Assumption | Reason | Evidence that would overturn the assumption |
| --- | --- | --- |
| The message appears within 1 s (target) and 2 s (minimum) (AC-1) | 1 s is the usual limit for a user to feel the system responded at once. | Jordan still finds a 1 s message too slow. |
| 5 tries per check (AC-1, AC-3, AC-4) | Focus and screen reader timing can vary between tries. | Results still differ after 5 tries, so more tries are needed to judge whether the behavior is reliable. |
| At most 3 key presses (target) and 5 (minimum) to reach the reason choices (AC-2) | V2 already takes 3 from question 1, so 3 is a realistic count; the target asks for the same from every question. | A longer exam cannot reach 3 without hurting the layout. |
| VoiceOver with Chrome on macOS stands in for Jordan's screen reader | Neither interview names Jordan's screen reader. Ashley measures on a Mac with VoiceOver. Dylan only has a Windows laptop, so his manual checks use NVDA with Chrome on Windows, and he records this in his evidence file. | The page behaves differently with NVDA or JAWS than with VoiceOver. |
| 3 questions are enough to measure the change | AC-2 already requires the count not to grow with the question number. | A longer exam shows a problem that 3 questions do not. |

## 6. Trade-off

**Gave ground:** the usefulness of pause reasons for the instructor (G-118 EachPauseRecordedWithStudentReasonAndDuration).

Making the reason choices quicker to reach makes it easier for a student to pick the first reason without thinking, so Alan may get less useful reasons when he reviews pauses.

**Why the stakeholders can accept it:** Jordan's loss is exam time and certainty during the exam, which cannot be given back afterwards. Alan's loss is a less precise reason, which he can still follow up on, because every pause is still recorded with its length and he can ask the student for an explanation (FR-013).

## 7. Baseline on Prototype V2

Measured on the deployed V2 (https://dylan40907.github.io/hw3-sdd/v2/), Chrome on macOS. Automated: `node docs/a4/baseline/measure.mjs`, 5 tries from each of questions 1 to 3 (15 tries), output in `docs/a4/baseline/baseline-v2-output.txt`.

| Criterion | Result on V2 | Passes? | Evidence |
| --- | --- | --- | --- |
| AC-1 (a) | Pause: "Help request open, timer paused" appears on the page within 3 ms, but is not in any region a screen reader announces. Resume: no "running" or "resumed" message appears within 3 s. | No | `baseline-v2-output.txt`, columns `ac1_*` |
| AC-1 (b) | Pressing Enter to open the request moves VoiceOver to the web content as a whole. VoiceOver reads nothing about the timer on pause or on resume; the "paused" text can be found only by navigating through the page. | No | Manual VoiceOver walk from question 2 |
| AC-2 | 3 key presses from question 1, 5 from question 2, 7 from question 3, in every try. | No (fails target and minimum: more than 5 from question 3, and the count grows with the question number) | `baseline-v2-output.txt`, column `ac2_keysToReasons` |
| AC-3 | Focus is on the page itself (`BODY`) in 15 of 15 tries. | No | `baseline-v2-output.txt`, column `ac3_focusAfterOpen` |
| AC-4 | Focus is on the page itself (`BODY`) in 15 of 15 tries. | No | `baseline-v2-output.txt`, column `ac4_focusAfterClose` |

# Feature Specification: Help Request Accessibility (A4-CR-2)

**Feature Branch**: `a4-discarded-ashley`

**Created**: 2026-12-03

**Status**: Draft

**Input**: Change request A4-CR-2 from Jordan, a student with approved extra time: "I get around the exam with the keyboard and a screen reader. When I asked for help, I couldn't tell whether the timer had actually stopped, and getting to the reason choices and back to my question took ages." Stated reason: students who rely on assistive technology end up with the stress and lost time that the help request was meant to prevent. Requirements R-1 (timer state message) and R-2 (keeping the user's place); acceptance criteria AC-1 to AC-4.

## Context

The exam page already lets a student open a help request: the student picks or types a reason, the timer pauses, the questions are hidden and nothing is detected until the student closes the request (FR-010). Each pause is recorded with its reason (FR-011). This change keeps that behavior and fixes two problems for students who use a keyboard and a screen reader:

1. Nothing tells the student, in a form a screen reader reads aloud, that the timer has paused or started again.
2. The reason choices sit above all the questions, so from a later question the student has to step back through every question to reach them. Opening or closing a help request also drops keyboard focus at the top of the page, so the student has to find their question again.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Know whether the timer is paused (Priority: P1)

Jordan opens a help request with the keyboard while VoiceOver is on. Without pressing anything else, Jordan hears that the timer is paused. When Jordan closes the help request, Jordan hears that the timer is running again, before or together with the question Jordan returns to. A sighted student sees the same message on the page.

**Why this priority**: Not knowing whether exam time is being lost is the main source of stress in the request. It also matters to every student, not only keyboard users.

**Independent Test**: Start the exam, open and close a help request five times from question 2 and check that a "paused" or "running" message appears within 1 s each time and that VoiceOver reads it with no extra key press.

**Acceptance Scenarios**:

1. **Given** a running exam with the help request closed, **When** the student opens a help request, **Then** within 1 s the page shows a message saying the timer is paused, and a screen reader reads it without any extra key press.
2. **Given** an open help request, **When** the student closes it, **Then** within 1 s the page shows a message saying the timer is running, and a screen reader reads it before or together with the question the student returns to.
3. **Given** a running exam, **When** the countdown changes every second, **Then** the screen reader does not read the countdown or the message again.

---

### User Story 2 - Reach the reason choices quickly from any question (Priority: P1)

Jordan is answering question 3 and needs help. From the answer field, Jordan reaches the reason choices in at most 3 key presses, and the number of key presses does not depend on which question Jordan is on. If Jordan changes their mind, they can go straight back to the question they were on.

**Why this priority**: This is the "took ages" half of the request. Without it a student loses exam time before the timer pauses.

**Independent Test**: Put focus in the answer field of question 1, 2 and 3 in turn and count key presses until focus is on the reason choices, 5 times per question.

**Acceptance Scenarios**:

1. **Given** focus in the answer field of any question, **When** the student uses the help key combination, **Then** focus is on the reason choices after at most 3 key presses (target: 1).
2. **Given** focus on the reason choices reached this way, **When** the student presses Escape, **Then** focus goes back to the answer field of the question they were on, and no help request is opened.
3. **Given** the exam page, **When** a student reads it from the top, **Then** the page says how to reach the reason choices from any question, and the reason choices tell assistive technology which key combination reaches them.
4. **Given** focus in an answer field, **When** the student types ordinary characters, **Then** focus does not move.

---

### User Story 3 - Keep my place when help opens and closes (Priority: P2)

Jordan picks a reason and opens the help request with the keyboard. Focus lands on the control that closes the help request, so a single Enter closes it. When Jordan closes the request, focus returns to the answer field of the question Jordan was on, with the answer Jordan had typed still there.

**Why this priority**: This is the "and back to my question" half of the request. It depends on the help request opening and closing as today, and it is most useful once Story 2 is in place.

**Independent Test**: From the answer field of question 1, 2 and 3 in turn, open a help request with the keyboard and record which element has focus, then press Enter and record which element has focus. Repeat 5 times per question.

**Acceptance Scenarios**:

1. **Given** a reason has been picked or typed, **When** the student opens the help request with the keyboard, **Then** focus is on the control that closes the help request and pressing Enter, with no other key press first, closes it.
2. **Given** an open help request opened while the student was on question N, **When** the student closes it with the keyboard, **Then** focus is on the answer field of question N.
3. **Given** the student had typed an answer before asking for help, **When** the help request closes, **Then** the answer is still in its field.
4. **Given** a help request is open, **When** the student uses the help key combination, **Then** focus moves to the control that closes the help request.

---

### Edge Cases

- **No question visited yet** (for example, the student goes from the top of the page straight to the help form): after closing the help request, focus goes to the answer field of question 1.
- **Student was on a question's Submit button**: focus returns to that question's answer field.
- **No reason picked or typed**: the help request does not open, the existing error message is shown and read, and focus stays where it was (FR-010 unchanged).
- **Start page or exam ended**: no timer message is shown and the help key combination does nothing.
- **Page reloaded while a help request is open**: the page shows the "paused" message. Focus is not moved, because the student did not act.
- **Mouse use**: clicking Request help and Close help request works as before. The focus moves also happen, but they change nothing for a mouse user.
- **Screen reader keys**: the help key combination does not clash with the screen reader's own command keys.
- **Switching to another student** (prototype role picker): the remembered question and the message follow the student now shown.

## Requirements *(mandatory)*

IDs are prefixed `CR2-` so they do not clash with the existing FR-0xx requirements of the exam prototype.

### Functional Requirements

**R-1 Timer state message**

- **CR2-FR-001**: When the timer pauses because a help request opens, the system MUST show a message saying the timer is paused within 1 s (minimum acceptable: 2 s).
- **CR2-FR-002**: When the timer resumes because a help request closes, the system MUST show a message saying the timer is running within 1 s (minimum acceptable: 2 s).
- **CR2-FR-003**: Screen readers MUST announce the message from CR2-FR-001 and CR2-FR-002 automatically, with no extra key press. On resume, the student MUST hear it before or together with the question focus returns to.
- **CR2-FR-004**: The message MUST change only when the timer pauses or resumes. The countdown MUST NOT be announced every second.

**R-2 Keeping the user's place**

- **CR2-FR-005**: From the answer field of any question, the student MUST be able to reach the reason choices in at most 3 key presses (minimum acceptable: 5). The count MUST NOT grow with the question number.
- **CR2-FR-006**: The way to reach the reason choices MUST be stated on the exam page and made known to assistive technology.
- **CR2-FR-007**: From the help form, the student MUST be able to return to the question they were on with a single key press, without opening a help request.
- **CR2-FR-008**: When the student opens a help request, the system MUST move keyboard focus to the control that closes it, so that Enter alone closes it.
- **CR2-FR-009**: When the student closes a help request, the system MUST move keyboard focus to the answer field of the question the student was last on before asking for help (minimum acceptable: that question's answer field or Submit button).
- **CR2-FR-010**: The system MUST remember which question the student was last on, for as long as the exam page stays open.

**Unchanged behavior (boundaries)**

- **CR2-FR-011**: FR-010 MUST stay as it is: a reason is required, the timer pauses, the questions are hidden and no signals are recorded while help is open.
- **CR2-FR-012**: FR-011 MUST stay as it is: each pause is recorded with the student's reason.
- **CR2-FR-013**: The mouse flow MUST stay as it is, and so MUST the tab order through the questions and answer fields.
- **CR2-FR-014**: Answers typed before a help request MUST still be in their fields after it closes.
- **CR2-FR-015**: The existing automated test suite MUST still pass.

### Key Entities

- **Timer state message**: a short statement, "paused" or "running", shown on the exam page and announced by screen readers. It changes only when a help request opens or closes.
- **Current place**: the question the student was last working on, kept per student for the open exam page. Used to return focus after a help request closes or after leaving the help form.

## Success Criteria *(mandatory)*

### Measurable Outcomes

Conditions: desktop Chrome on macOS, mock exam data (3 questions), keyboard only, VoiceOver on where stated.

- **SC-001 (AC-1)**: In 5 of 5 tries from question 2, for both pause and resume, the "paused" or "running" message appears within 1 s of the key press and VoiceOver reads it with no extra key press (minimum acceptable: within 2 s).
- **SC-002 (AC-2)**: From the answer field of each of questions 1, 2 and 3, 5 tries each, the student reaches the reason choices in at most 3 key presses (minimum acceptable: at most 5, not growing with the question number).
- **SC-003 (AC-3)**: In every try (questions 1–3, 5 tries each), focus is on the control that closes the help request right after it opens, and Enter alone closes it (minimum acceptable: focus inside the help request content, close control at most 1 key press away).
- **SC-004 (AC-4)**: In every try (questions 1–3, 5 tries each), focus is on the answer field of the question the student was on right after the help request closes (minimum acceptable: that question's answer field or Submit button).
- **SC-005**: The countdown is never announced. Over any 3 s of running exam with no pause or resume, the announced message does not change.
- **SC-006**: All existing automated tests pass, and pauses are still recorded with their reasons.

## Assumptions

- The automated measurements in AC-1 to AC-4 are made by a browser script (docs/a4/baseline/measure.mjs in the change request). The manual VoiceOver checks are done by a person and cannot be fully automated.
- A key combination counts as 1 key press, as the change request says ("each Tab, Shift+Tab, arrow key or shortcut counts as 1").
- The help key combination must not need the screen reader's own modifier keys and must not type a character into an answer field.
- Choosing a reason inside the reason choices (arrow keys) and moving from the reason choices to the Request help button are not counted in AC-2, which stops counting when focus reaches the reason choices.
- "The question the student was on" means the last question whose answer field or Submit button had focus. If there is none, it is question 1.
- Other re-renders of the exam page (for example after submitting an answer) are out of scope.
- The mock exam data and the single-page prototype are kept. No server or storage changes are needed beyond what the page already keeps.

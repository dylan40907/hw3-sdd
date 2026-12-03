# Contract: Screens

One page, `frontend/index.html`. A role selector at the top switches between the three roles. In the
student role a second selector picks a playable student. All roles read and write the same stored
state, so a student's actions show up in the instructor view in the same browser.

## Student

| Screen | Shows | Actions | FR |
|---|---|---|---|
| Start page | Rules, end time with extra time applied, accommodations, list of detected behaviors, and a "Keyboard" section that states the help shortcut (Alt+H, Option+H on a Mac) | Confirm and start (the only way into the exam) | FR-001, FR-002, FR-005, FR-025 |
| Exam | Remaining time (not read out by screen readers as it changes), the timer state line "Timer running.", the help form, 3 questions with the student's numeric version, an answer field and Submit per question, "Saved" status | Type (autosaves), Submit, Request help, Finish exam (asks to confirm) | FR-003, FR-004, FR-008, FR-009, FR-024 |
| Help form (on the exam screen) | The help shortcut text, a reason list from `exam.helpReasons`, a text field for another reason, "Request help" | Pick or type a reason, Request help. An empty reason is refused with a message; a typed reason is used over a picked one | FR-010, FR-025 |
| Help panel (replaces the questions while help is open) | "Help request open", the timer state line "Timer paused. Your help request is open.", the reason | Close help request | FR-010, FR-011, FR-024 |
| My flags | Only flags with an explanation request: every signal (what, when, why), the deadline, state (dismissed flags marked as dismissed). The "New signals" mark is not shown | Submit explanation up to the deadline | FR-012 to FR-016 |

### Keyboard and screen reader (A4-CR-2)

| When | What happens | FR |
|---|---|---|
| Alt+H (Option+H on a Mac) while the questions are shown | Focus moves to the reason list; the character is not typed. Ctrl and Cmd combinations are ignored | FR-025 |
| A help request opens | The timer state line says the timer is paused; focus moves to "Close help request", whose accessible name starts with the timer state line, so Enter closes it | FR-024, FR-026 |
| A help request closes | The timer state line says the timer is running; focus moves to the answer field of the question the student was on before heading to the help controls, not one that Tab or Shift+Tab only passed through (question 1 if none), cursor at the end; that field's accessible name starts with "Timer running." until it loses focus | FR-024, FR-027 |

The tab order through the questions and answer fields, and every mouse action, are unchanged.

### Elements used by the A4-CR-2 measurement script

These attributes stay on these elements:

| Attribute | Element |
|---|---|
| `data-help-reason` | Reason list (`select`) |
| `data-action="open-help"` | "Request help" button |
| `data-action="close-help"` | "Close help request" button |
| `data-question-id="q1"` to `"q3"` | Answer field of each question |
| `data-timer-state` | Timer state line |

### Exported view functions (`js/ui/student-view.js`, tested in Node)

| Function | Returns | FR |
|---|---|---|
| `helpFormHtml(helpReasons, draft)` | Help form HTML with the draft picked and typed reason | FR-010, FR-025 |
| `helpReasonFrom(typed, picked)` | The trimmed typed reason if not empty, otherwise the picked one | FR-010 |
| `finishIfConfirmed(session, now, ask)` | `finishExam(session, now)` if `ask(FINISH_CONFIRM_TEXT)` is true, otherwise `session` | FR-009 |
| `timerStateText(session)` | "Timer paused. Your help request is open." while a pause is open, otherwise "Timer running." | FR-024 |
| `isHelpShortcut(event)` | True for Alt+H (`code` `KeyH`, `altKey`, no Ctrl or Meta) | FR-025 |
| `questionAfterHelp(exam, questionId)` | `questionId` if it is a question of the exam, otherwise the first question's ID | FR-027 |
| `createQuestionTracker()` | `{ keydown(event), pointerdown(), focusQuestion(questionId), focusHelpControl(fromHelpControl), questionForHelp() }`: the question the student was on before heading to the help controls, counting a series of Tab presses or of Shift+Tab presses from where it began | FR-027 |
| `startPageHtml(exam, student, summary)` | Start page HTML, including the shortcut text | FR-002, FR-025 |
| `examPanelHtml(exam, session, now, draft)` | Exam panel HTML: timer, timer state line, then the help form and questions, or the help panel | FR-010, FR-024, FR-025, FR-026 |

## Instructor

| Screen | Shows | Actions | FR |
|---|---|---|---|
| Flag list | One row per student (one flag per exam): student, number of signals, time of the latest signal, state, and a "New signals" mark when the flag has new signals | Open a flag | FR-012 |
| Flag detail | Every signal with what, when and why (a "connection lost" mark on the affected page leaves), one context block (extra time, pauses with the student's reason and length, group members), explanation and deadline. Opening it clears the "New signals" mark | Keep, Dismiss, Ask for explanation, Refer with a reason (each shown or enabled only when allowed) | FR-011 to FR-017, FR-021, FR-023 |
| Exam record | Per student: versions received with answers, pauses with reason and length, signals | None | FR-003, FR-011 |

## Integrity office

| Screen | Shows | Actions | FR |
|---|---|---|---|
| Referrals | List of referral documents | Open | FR-019 |
| Referral document | Every signal of the flag, context, evidence, explanation (or "No explanation was given before the deadline.") and the instructor's reason; no inputs | None | FR-018, FR-019, FR-023 |

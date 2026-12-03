# Contract: Rules Modules

DOM-free ES modules in `frontend/js/rules/`. Each function is pure: it takes state or a session, plus
`now` where time matters, and returns a new value or a new state. A rejected action returns
`{ ok: false, error }` instead of throwing. Types are in [../data-model.md](../data-model.md).

## clock.js

| Function | Returns | FR |
|---|---|---|
| `now()` | `Date.now()` | Support for all time rules |

## store.js

| Function | Returns | FR |
|---|---|---|
| `createStore(storage, seed)` | `{ load(), save(state) }` under key `fairExam.v2`; `load()` returns the saved state, or a state built from `seed` when nothing is saved | FR-004, FR-022 |

## timer.js

| Function | Returns | FR |
|---|---|---|
| `baseDurationMs(lengthMinutes, extraTimePct)` | Duration with extra time | FR-001 |
| `endTime(session, now)` | End time including pauses | FR-001, FR-010, FR-020 |
| `remainingMs(session, now)` | Time left, frozen during an open pause | FR-010, FR-020, FR-022 |
| `openPause(session, now, reason, questionId = null)` | New session with a pause holding the trimmed `reason` and `questionId`. Rejects an empty or blank reason, and rejects if a pause is already open | FR-010, FR-011, FR-027 |
| `closePause(session, now)` | New session with the open pause closed and `lastReturnAt` set to `null`, so no fast answer is recorded after help. Rejects if no pause is open | FR-008, FR-010 |
| `openPauseOf(session)` | The open pause or null | FR-010, FR-027 |
| `questionsHidden(session)` | True while a pause is open | FR-010 |
| `pauseLog(session)` | `{ reason, from, to, lengthMs }[]` | FR-011 |
| `isEnded(session, now)` | True after Finish exam or at end time | FR-009 |
| `finishExam(session, now)` | New session with `endedAt = now` | FR-009 |

## start-page.js

| Function | Returns | FR |
|---|---|---|
| `startPageSummary(exam, student, now)` | `{ rules, lengthMinutes, endTime, accommodations, detected }` | FR-002 |
| `newSession(exam, student)` | Empty session with `baseDurationMs` for the student's extra time | FR-001 |
| `confirm(session, now)` | New session with `confirmedAt = now` | FR-002 |
| `startExam(session, now)` | New session, or an error if not confirmed | FR-002, FR-005 |

## versions.js

| Function | Returns | FR |
|---|---|---|
| `versionFor(studentId, question)` | Deterministic params for that student | FR-003 |
| `openQuestion(session, question, now)` | New session with the version recorded once | FR-003 |
| `correctAnswer(question, params)` | Number | FR-003, FR-009 |
| `saveAnswer(session, questionId, value, now)` | New session with `answers[questionId] = { value, savedAt: now }`, keeping `submittedAt` | FR-004 |

## signals.js

| Function | Returns | FR |
|---|---|---|
| `addSignal(state, signal)` | Records the signal. If the student has no flag, creates one (state `new`, `hasNewSignals` false); otherwise appends the signal ID to the student's flag and, if that flag's state is not `new`, sets `hasNewSignals` to true. State, explanation and deadline are never changed. Never creates a second flag for a student | FR-012 |
| `recordSignal(state, studentId, type, details, now)` | New state with the signal; unchanged if the exam is not running or a pause is open | FR-006, FR-007, FR-010 |
| `startLeave(session, now)` / `endLeave(state, studentId, now)` | One page-leave signal per leave (none if detection is paused). If the leave overlapped an offline period, marks `connectionLoss` and does not set `lastReturnAt`; otherwise sets `lastReturnAt` | FR-006, FR-008, FR-010, FR-021 |
| `submitAnswer(state, studentId, questionId, now)` | Marks submitted; adds a `fast_answer` signal only when `lastReturnAt` is set and `now - lastReturnAt <= 30000` | FR-008 |
| `recordOffline(session, now)` / `recordOnline(session, now)` | New session with offline periods | FR-021 |
| `technicalEvent(signal, session)` | `"connection lost"` or null | FR-021 |
| `recordReload(state, studentId, now)` | If an exam is running: closes any open leave and records exactly one page-leave signal with `cause: "reload"`, with the same pause and connection-loss rules as `endLeave` | FR-022 |
| `isRunning(session, now)` | True between the start and the end of the exam | FR-006 to FR-008 |

## grouping.js

| Function | Returns | FR |
|---|---|---|
| `findGroups(exam, answersByStudent)` | `AnswerGroup[]` with 2 or more students per shared incorrect value on a question | FR-009 |
| `applyGroups(state, groups, now)` | New state with groups stored by ID `questionId:value` and one `same_incorrect_answer` signal (added to the student's one flag) for every student in each group who does not already have one for that group | FR-009, FR-012 |
| `processExamEnd(state, exam, students, now)` | Sets `endedAt` on started sessions past their end time, then runs `findGroups` over ended live sessions and pre-filled students and `applyGroups`; running it again changes nothing | FR-009 |

## flags.js

| Function | Returns | FR |
|---|---|---|
| `createFlag(signal, state)` | New flag in state `new` with `signalIds: [signal.id]` and `hasNewSignals` false | FR-012 |
| `flagView(flag, state)` | `{ signals: [{ signal, what, when, until, why, technicalEvent }], context: { extraTimePct, pauses, groups } }` | FR-012, FR-021 |
| `markFlagSeen(state, flagId)` | Sets `hasNewSignals` to false when the instructor opens the flag; changes nothing else | FR-012 |
| `keep(flag)` | New flag or error | FR-013 |
| `dismiss(flag)` | New flag or error | FR-014 |
| `requestExplanation(flag, now)` | New flag with deadline 3 days later, or error | FR-015 |
| `submitExplanation(flag, text, now)` | New flag, or an error after the deadline or for empty text | FR-016 |
| `canRefer(flag, now)` | Boolean | FR-014, FR-017, FR-023 |
| `studentFlags(flags, studentId)` | Flags the student may see (with an explanation request), dismissed ones marked `dismissed` | FR-013, FR-014, FR-015 |

## referral.js

| Function | Returns | FR |
|---|---|---|
| `refer(state, flagId, reason, now)` | New state with the flag `referred` and a frozen document, or an error for an empty reason or a flag that cannot be referred | FR-017, FR-018, FR-023 |
| `buildReferralDocument(flag, reason, now)` | Deep-frozen document listing every signal of the flag; states no explanation was given when there is none | FR-018, FR-019, FR-023 |
| `referralsForOffice(state)` | Frozen documents | FR-019 |

## ui/exam-events.js (event wiring, tested in Node)

| Function | Behavior | FR |
|---|---|---|
| `requestFullscreen(examEl)` | Calls `examEl.requestFullscreen()`; a rejection does not stop the exam | FR-005 |
| `attachExamEvents({ doc, win, onEvent })` | Emits `leave`, `return`, `fullscreen_exit`, `paste` (with question ID from the target), `offline`, `online`; returns a detach function | FR-006, FR-007, FR-021 |

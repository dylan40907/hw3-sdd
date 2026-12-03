# Research: Fair Exam Prototype

No NEEDS CLARIFICATION items remain in Technical Context.

## Stack

- ES modules loaded by the browser directly, with no build step and no dependencies.
- Rules functions take `now` as an argument, so tests control time.
- Storage is passed in (`createStore(storage, seed)`), so tests use a fake storage.
- Event wiring is tested in Node with `EventTarget` stand-ins for `document` and `window`.
- `visibilitychange` and window `blur`/`focus` are merged into one leave and one return.
- Rendering in `js/ui/` builds HTML strings. Functions that build HTML are exported so Node tests can
  check the text and attributes without a DOM.

## Change list

| # | Change | Spec | Files |
|---|---|---|---|
| R1 | One flag per student per exam | FR-012, REQ-12, O4 | flags.js, signals.js, referral.js, views, mock-data.js |
| R2 | Help reason | FR-010, FR-011 | timer.js, student-view.js, mock-data.js |
| R3 | No fast answer after help request | FR-008, D4 | timer.js |
| R4 | No fast answer after connection loss | FR-008, FR-021, D5 | signals.js |
| R5 | Any shared incorrect answer is a group | FR-009 | grouping.js |
| R6 | Separate storage for V2 | deployment input | store.js |
| R7 | Separate deployment | deployment input | gh-pages `v2/` |
| R8 | Timer state message read by screen readers | FR-024 | student-view.js, styles.css |
| R9 | Alt+H shortcut to the reason choices | FR-025 | student-view.js |
| R10 | Focus moves when a help request opens and closes | FR-026, FR-027 | timer.js, student-view.js |
| R11 | Finish confirmation and typed reason as tested functions | FR-009, FR-010 | student-view.js |
| R12 | Elements the A4-CR-2 measurement script uses | FR-024 to FR-027 | student-view.js |

## R1. One flag per student per exam (FR-012)

- **Decision**: A flag holds `signalIds` (a list) instead of one `signalId`. `addSignal` still records
  the signal, then either creates the student's flag (first signal) or appends the signal ID to the
  student's existing flag. `flagView` returns `signals` (each with what, when, until, why) plus one
  `context` for the whole flag. The flag's `state` does not change when a signal is added. Instructor
  list shows one row per student; the student and referral views list every signal.
- **Rationale**: REQ-12 says "at most one flag per exam ... collects all of that student's signals".
  This is the smallest change: signals are still recorded separately (O4); only the flag link
  changes.
- **Context per signal**: `technicalEvent` is computed for each page-leave signal, because a
  connection loss applies to one leave and not to the others.
- **Late signals** (clarified, FR-012): A signal that arrives for a flag that is no longer `new`
  (kept, dismissed, explanation requested, explained or referred) is added to the flag's list and sets
  `hasNewSignals` to true. `state`, `explanation` and `deadline` do not change. Opening the flag in
  the instructor view sets `hasNewSignals` back to false. A signal added to a `new` flag does not set
  the mark, because the instructor has not reviewed that flag yet. A referral document is a snapshot
  and does not change. The mark is a boolean and not a counter, because the spec asks only that the
  instructor notices it.
- **Alternatives for late signals**: Resetting the flag to `new` (loses an explanation or referral in
  progress); adding silently (the instructor could miss it).
- **Seed data**: Seeded flags move from `signalId` to `signalIds`. The seeded flags for s3 and s4
  stay; when the group forms at exam end, s3 and s4 each get the group signal added to the flag they
  already have, which shows REQ-12 and REQ-09 together.
- **Alternatives considered**: Keeping one flag per signal and grouping them in the view (breaks
  "at most one flag per exam" and SC-005); merging signals into one summary (loses what, when, why
  per signal, which REQ-12 requires).

## R2. Help request with a reason (FR-010, FR-011)

- **Decision**: `openPause(session, now, reason)` requires a non-empty trimmed reason and rejects
  otherwise with `{ ok: false, error }`. The pause stores `reason`. The student view shows a reason
  list from `exam.helpReasons` in mock data (three options) and a text field; the student picks one
  or types one. `pauseLog` already returns `reason`, so the exam record and flag context show it
  without further change. The questions are already hidden while a help request is open in V1
  (`renderExam`); V2 adds a test for it.
- **Rationale**: REQ-10 says the student "must pick or type a reason". No maximum length is added
  because the spec says there is none.
- **Alternatives considered**: Free text only (the spec says "pick or type"); a fixed reason list
  only (same).

## R3. Return from a help request (FR-008, D4)

- **Decision**: `closePause` sets `lastReturnAt` to `null`. A leave that started during help is
  already marked `duringPause` in V1 and does not start the window; that stays.
- **Rationale**: Without this, a student who left the page before opening help, returned, then opened
  and closed help within 30 seconds of the return would still be flagged for a fast answer. REQ-08
  says no signal when returning from a help request.

## R4. Return from a connection loss (FR-008, FR-021, D5)

- **Decision**: In `endLeave`, when the leave overlaps an offline period (the same check as
  `technicalEvent`), the page-leave signal is still recorded and shown as "connection lost" (V1
  behavior), but `lastReturnAt` is not set, so a fast answer after returning is not recorded. The
  same check is applied in `recordReload`. Offline and online times are recorded from the window
  `offline` and `online` events (clarified, FR-021); the overlap check uses those times.
- **Rationale**: The V2 edge case says the page leave is marked as a connection loss "and a fast
  answer after returning is not recorded". V1 only did the first half. D5 says the fast-answer rule
  needs the reason for leaving, which is the offline-period overlap already tracked.
- **Alternatives considered**: Not recording the page leave at all during an outage (the edge case
  says it is marked, not dropped).

## R5. Group size (FR-009)

- **Decision**: `MIN_GROUP_SIZE` changes from 3 to 2. Everything else in `grouping.js` is kept,
  including `processExamEnd` and "Finish exam" as the way an exam ends before the end time.
- **Rationale**: The V2 assumption is "any shared incorrect answer forms a group"; the V1 clarification
  of 3 is not in the V2 goal model. The REQ-09 acceptance scenario with three students still passes.
  "Finish exam" (FR-009), the Submit button (FR-008) and showing a dismissed flag to the student
  (FR-014) were confirmed in the V2 clarification session on 2026-11-17, so the V1 code for them is
  kept unchanged.
- **Alternatives considered**: Adding a rule for what makes a shared answer suspicious (the spec
  leaves it for Alan to clarify; Principle I forbids building it).

## R6. Storage key (deployment)

- **Decision**: `STORAGE_KEY` changes to `fairExam.v2`. No migration from V1.
- **Rationale**: `/v1/` and `/v2/` are the same origin on GitHub Pages, so `localStorage` is shared.
  V1 state has a different flag shape (`signalId`) and would break V2. A new key keeps both versions
  independent so they can be compared.
- **Alternatives considered**: Migrating V1 state (not needed; mock data); deploying V2 under a
  different repository or host (works but splits the two versions across sites).

## R7. Deployment (deployment input)

- **Decision**: Publish `frontend/` at the v2 tag into `v2/` on the `gh-pages` branch, next to the
  existing `v1/`. Do not change `v1/`. All asset paths are already relative. After publishing, check
  that `/v1/` and `/v2/` both load and keep separate state. Fill the README "Prototype V2" link with
  `https://dylan40907.github.io/hw3-sdd/v2/`.
- **Rationale**: Same mechanism as V1, so no new tooling, and both versions stay reachable for
  comparison.
- **Alternatives considered**: A GitHub Actions workflow (there is no `.github/` folder in the repo
  and V1 was published to `gh-pages` directly; adding CI is outside the spec).
- **Note**: Publishing pushes to a shared remote, so it is an explicit task that waits for the
  user's go-ahead.

## Unchanged and re-tested

REQ-01 to REQ-07, REQ-13 to REQ-19 and the reload and deadline edge cases keep their V1 code. The
spec's FR numbers changed (for example autosave was FR-003 and is now FR-004), so each affected test
name is updated to the V2 FR ID.

## R8. Timer state message (FR-024)

- **Decision**: The exam panel always shows one timer state line (`id="timer-state"`,
  `data-timer-state`), from `timerStateText(session)`: "Timer paused. Your help request is open." while
  a help request is open, "Timer running." otherwise. The page is rendered again in the same event
  handler that opens or closes the request, so the line changes right after the key press. Screen
  readers hear the line through the control that receives focus (R10):
  - The close control's accessible name is the timer line followed by "Close help request"
    (`aria-labelledby="timer-state close-help"`), so VoiceOver reads "Timer paused. Your help request is
    open. Close help request, button".
  - After the request closes, the answer field that receives focus gets the accessible name "Timer
    running. Answer to question N" until it loses focus, then "Answer to question N" again.
  - The countdown has no live region and no `role="status"`, so it is never read out on its own.
- **Rationale**: The exam panel is rebuilt with `innerHTML` on each change, so a live region inside it
  is a new element each time, and screen readers do not reliably announce a live region inserted
  together with its text. A live region outside the panel would be announced, but VoiceOver then reads
  it and the newly focused control in an order the page does not control, and the "running" message
  must come before or together with the question (AC-1, AC-4) and must not be cut off by the focus
  move (AC-3). The accessible name of the focused control is always read first, with the control. The
  name is used rather than `aria-describedby` because VoiceOver users can turn hints off.
- **Alternatives considered**: A persistent `aria-live` region (order against the focus move not
  controlled, and the message would be read twice with the focused control); `role="alert"`
  (interrupts and can itself be cut off by the focus move); a live countdown (ruled out by the AC-1
  boundary).

## R9. Shortcut to the reason choices (FR-025)

- **Decision**: Alt+H (Option+H on a Mac) moves focus to the reason list (`[data-help-reason]`) from
  anywhere on the exam page while the questions are shown: 1 key press from every question. The key
  is matched on `event.code === 'KeyH'` with `altKey` and without Ctrl or Meta, because Option+H on
  macOS reports `˙` as `event.key`; `preventDefault` stops that character from being typed. The reason
  list has `aria-keyshortcuts="Alt+H"`. The start page (a "Keyboard" section) and the exam page (next
  to the reason list) show the same text, `HELP_SHORTCUT_TEXT`. The listener is added and removed with
  the other exam listeners.
- **Rationale**: The tab order through the questions does not change (FR-025), and the count is the
  same from every question. Alt is a modifier, as WCAG 2.1.4 and FR-025 require. VoiceOver keys are
  Ctrl+Option, so Option alone does not clash, and ignoring Ctrl leaves VoiceOver's own VO+H alone.
- **Alternatives considered**: A single letter key (WCAG 2.1.4, clashes with screen reader quick
  navigation); a help button after each question or the help form below each answer field (adds tab
  stops between the questions and changes the tab order); `accesskey` (its modifier differs by browser
  and OS, so the pages could not state one shortcut).

## R10. Focus when a help request opens and closes (FR-026, FR-027)

- **Decision**:
  - The question the student is on is worked out by `createQuestionTracker()`, one per student, in
    memory. A `focusin` listener reports when an answer field or Submit button, or a help control (the
    reason list, the typed reason field, "Request help"), gets focus; capture-phase `keydown` and
    `pointerdown` listeners on `document` report every key and mouse press. A series of Tab presses, or
    of Shift+Tab presses, is one move: when focus enters the help controls during a series, the question
    is the one focus was on when the series began, so question 1 is not taken when the student goes back
    from question 2 or 3 with Shift+Tab. A change of direction starts a new series, and any other key
    (modifier keys alone excepted) or a mouse press ends it. When focus enters the help controls in any
    other way (Alt+H, a click), the question is the one that last had focus. The tab order is not
    changed.
  - `openPause(session, now, reason, questionId)` stores that question on the pause (`questionId`, or
    `null` when the student has not worked on a question). Stored on the pause, it survives a reload
    while the request is open.
  - When `openPause` succeeds, the view sets a pending focus on the close control; when `closePause`
    succeeds, on the answer field of `questionAfterHelp(exam, pause.questionId)`, which is that question
    or question 1 when there is none. The exam render applies the pending focus after the new HTML is in
    place, then clears it.
  - The cursor goes to the end of the answer already in the field. Answers are saved on every input
    (FR-004), so the rebuilt fields hold what the student typed.
- **Rationale**: The panel is rebuilt on each change, so focus can only be set after the render. The
  mouse user clicks the same controls as before, so the mouse flow does not change. The focus moves
  also happen after mouse clicks: the close control then shows no focus ring (`:focus-visible`), but
  the answer field does, with its cursor, because Chrome always draws the ring on a focused text field.
- **Alternatives considered**: Tracking the question in memory only (lost on a reload while help is
  open); returning focus to the "Request help" button (AC-4 needs the question's answer field).

## R11. Finish confirmation and typed reason (FR-009, FR-010)

- **Decision**: Both behaviors already exist. They move into exported functions so they have tests that
  name their FR: `finishIfConfirmed(session, now, ask)` asks `FINISH_CONFIRM_TEXT` and ends the exam
  only when the answer is yes; `helpReasonFrom(typed, picked)` returns the trimmed typed reason when it
  is not empty, otherwise the picked one.

## R12. Elements the measurement script uses (A4-CR-2)

- **Decision**: The A4-CR-2 measurement script lives in the group repository. These hooks stay on the
  same elements: `data-help-reason` on the reason list, `data-action="open-help"` on the "Request help"
  button, `data-action="close-help"` on the close control, and `data-question-id` on each answer field.
  A test checks that the rendered HTML still has them.

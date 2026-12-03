# Data Model: Fair Exam Prototype

Times are milliseconds since the epoch. Durations are milliseconds. IDs are short strings.

## Mock seed data (read-only, `js/data/mock-data.js`)

### Exam (FR-001, FR-002, FR-010)

| Field | Type | Notes |
|---|---|---|
| `id` | string | `exam-1` |
| `title` | string | |
| `lengthMinutes` | number | 60 |
| `rules` | string[] | Shown on the start page |
| `helpReasons` | string[] | Reasons the student can pick for a help request: "Technical problem", "I do not understand a question", "Accessibility need". The student can also type another reason. |
| `detected` | string[] | Behaviors listed on the start page: leaving the page, exiting fullscreen, pasting, submitting within 30 s of returning |
| `questions` | Question[] | 3 questions |

### Question (FR-003)

| Field | Type | Notes |
|---|---|---|
| `id` | string | `q1` to `q3` |
| `template` | string | Text with placeholders, for example `"A train travels {d} km in {t} hours. ..."` |
| `params` | object | Allowed values per placeholder |
| `answer` | function of params | Returns the correct number for a version |

### Student (FR-001, FR-009)

| Field | Type | Notes |
|---|---|---|
| `id` | string | `s1` to `s5` |
| `name` | string | Generic, for example "Student A" |
| `extraTimePct` | number | 0 or 50 |
| `playable` | boolean | `s1` (50%) and `s2` (0%) can take the exam live |
| `prefilledAnswers` | object | Non-playable students only: `{ questionId: { version, value } }`. `s3` and `s4` share one incorrect value on `q2`, so they form a group of 2 at the first exam end, and a live student with the same value joins it. |

### Seeded flags (FR-017, FR-023)

Mock data includes flags for non-playable students so the referral path can be shown without waiting
3 days: `flag-s1` (student s3) in `explanation_requested` with a deadline already passed and no
explanation, and `flag-s2` (student s4) in `explained`. Both have one signal (`signalIds: ['sig-s1']`
and `['sig-s2']`) and `hasNewSignals: false`. When the group of s3 and s4 forms at exam end, the group
signal is added to these flags and `hasNewSignals` becomes true for each.

## Stored state (`localStorage` key `fairExam.v2`)

```text
{
  role: "student" | "instructor" | "office",
  currentStudentId: string,
  students:  Student[],
  sessions:  { [studentId]: ExamSession },
  signals:   Signal[],
  flags:     Flag[],
  groups:    AnswerGroup[],
  referrals: ReferralDocument[]
}
```

On first load the state is built from the mock seed. `store.js` reads and writes the whole object.

### ExamSession (FR-001 to FR-004, FR-008 to FR-011, FR-020 to FR-022)

| Field | Type | Rule |
|---|---|---|
| `studentId` | string | |
| `confirmedAt` | number or null | Exam cannot start while null (FR-002) |
| `startedAt` | number or null | Set when the start page is confirmed |
| `baseDurationMs` | number | `lengthMinutes * 60000 * (1 + extraTimePct / 100)` (FR-001) |
| `versions` | `{ [questionId]: { params, assignedAt } }` | Set on first open, never changed (FR-003) |
| `answers` | `{ [questionId]: { value, savedAt, submittedAt } }` | `value` saved on every input (FR-004); `submittedAt` set by Submit (FR-008) |
| `pauses` | Pause[] | (FR-010, FR-011) |
| `offlinePeriods` | `{ from, to }[]` | From the window `offline` and `online` events; `to` null while offline (FR-021) |
| `leave` | `{ from, to, duringPause, connectionLoss }` or null | Current or last page leave (FR-006, FR-008, FR-021) |
| `lastReturnAt` | number or null | Start of the 30-second window (FR-008) |
| `endedAt` | number or null | Set by "Finish exam", or by `processExamEnd` to the end time once it has passed, even if the student is not on the page (FR-009) |

Rules:

- A leave with `connectionLoss` (it overlaps an offline period) or `duringPause` does not set
  `lastReturnAt` (FR-008, FR-021). `closePause` sets `lastReturnAt` to `null` (FR-008).

Derived values (`timer.js`):

- `endTime = startedAt + baseDurationMs + sum(closed pause lengths) + (now - openPause.from)`
- `remaining = max(0, endTime - now)`; frozen while a pause is open (FR-010, FR-020)
- A reload does not change `startedAt`, so time keeps running (FR-022)

### Pause (FR-010, FR-011, FR-027)

| Field | Type | Notes |
|---|---|---|
| `id` | string | |
| `reason` | string | The reason the student picked or typed (the typed one when both); required, not empty after trimming |
| `questionId` | string or null | The question the student was working on when they asked for help; focus returns to its answer field when the request closes. `null` when the student had not worked on a question; focus then goes to question 1 (FR-027) |
| `from` | number | Opened |
| `to` | number or null | Closed; null while open |
| `lengthMs` | derived | `to - from` |

One pause can be open at a time.

### Signal (FR-006 to FR-009, FR-012, FR-021, FR-022)

| Field | Type | Notes |
|---|---|---|
| `id` | string | |
| `studentId` | string | |
| `type` | enum | `page_leave`, `fullscreen_exit`, `paste`, `fast_answer`, `same_incorrect_answer` |
| `at` | number | When it happened |
| `until` | number or null | `page_leave` only: when the student returned |
| `details` | object | `questionId` for paste and fast answer; `secondsSinceReturn` for fast answer; `cause: "reload"` for a reload; `questionId`, `groupId` and `value` for same incorrect answer |

Rules:

- No `page_leave`, `fullscreen_exit`, `paste` or `fast_answer` signal is created while a pause is open
  or while the exam is not running (FR-006 to FR-008, FR-010).
- A signal is added to the flag of its student (see Flag). It never creates a second flag.
- A reload records exactly one `page_leave` with `cause: "reload"`, closing any open `leave` (FR-022).
- `same_incorrect_answer` is created for each student in an answer group; a student has at most one per
  `groupId` (FR-009).
- A page-leave signal that overlaps an offline period is shown as "connection lost" (FR-021).

### AnswerGroup (FR-009)

| Field | Type | Notes |
|---|---|---|
| `id` | string | `questionId:value`, for example `q2:50` |
| `questionId` | string | |
| `value` | number | The shared incorrect answer |
| `studentIds` | string[] | 2 or more; live and pre-filled students; grows if another student ends with the same value |

### Flag (FR-012 to FR-017, FR-021, FR-023)

| Field | Type | Notes |
|---|---|---|
| `id` | string | |
| `signalIds` | string[] | All signals of this student for the exam, in the order recorded. At least one. |
| `studentId` | string | |
| `state` | enum | See transitions below |
| `createdAt` | number | Time of the first signal |
| `hasNewSignals` | boolean | True when a signal was added while `state` was not `new`. Set back to false when the instructor opens the flag (FR-012). |
| `explanationRequestedAt` | number or null | |
| `deadline` | number or null | `explanationRequestedAt + 3 days` (FR-015) |
| `explanation` | `{ text, submittedAt }` or null | (FR-016) |
| `referralId` | string or null | (FR-017) |

Rules:

- At most one flag per student per exam (FR-012). The first signal of a student creates the flag with
  state `new` and `hasNewSignals` false; later signals append to `signalIds` and do not change `state`,
  `explanation`, `deadline` or `createdAt`. A referral document already created is not changed.
- Student visibility (FR-013, FR-014, FR-015): a student sees their own flag only when
  `explanationRequestedAt` is set, with every signal. A dismissed flag with `explanationRequestedAt` set
  is shown marked as dismissed. `hasNewSignals` is not shown to the student.

State transitions:

| From | Action (role) | To | Condition |
|---|---|---|---|
| `new` | keep (instructor) | `kept` | |
| `new`, `kept`, `explanation_requested`, `explained` | dismiss (instructor) | `dismissed` | FR-014 |
| `kept` | request explanation (instructor) | `explanation_requested` | Sets `deadline` (FR-015) |
| `explanation_requested` | submit explanation (student) | `explained` | `now <= deadline`, text not empty (FR-016) |
| `explained` | refer with reason (instructor) | `referred` | FR-017 |
| `explanation_requested` | refer with reason (instructor) | `referred` | `now > deadline` (FR-017, FR-023) |

`dismissed` and `referred` are final. Any other action is rejected with an error message.

### Flag view (derived, `flagView`)

| Field | Type | Notes |
|---|---|---|
| `signals` | `{ signal, what, when, until, why, technicalEvent }[]` | One entry per signal in `signalIds`, each with what, when and why (FR-012). `technicalEvent` is "connection lost" or null, per signal (FR-021). |
| `context` | object | One per flag: `extraTimePct` (D1, FR-001), `pauses` with reason and length (D1, FR-011), and `groups` for each `same_incorrect_answer` signal (question, shared value, other students). |

### ReferralDocument (FR-018, FR-019, FR-023)

| Field | Type | Notes |
|---|---|---|
| `id` | string | `ref-<flagId>` |
| `flagId` | string | |
| `studentId` | string | |
| `createdAt` | number | |
| `flag` | object | Snapshot of the flag view: `signals` (what, when, until, why, technical event for each) and `context` |
| `evidence` | object | `signals`: every signal with type, at, until, details and technical event; `groups`: group details for group signals |
| `explanation` | string | The student's text, or "No explanation was given before the deadline." |
| `reason` | string | Instructor's reason; required, not empty |

Created once on referral and stored as a deep-frozen snapshot. The office view only reads it (FR-019).

## View memory (not stored, `js/ui/student-view.js`)

| Value | Notes |
|---|---|
| Help reason draft | What the student has picked or typed for a help request and not sent yet; kept across renders (FR-010) |
| Question tracker | The question the student was on before heading to the help controls, from `createQuestionTracker()`: a series of Tab presses or of Shift+Tab presses counts from where it began; passed to `openPause` (FR-027) |
| Pending focus | The close control after a help request opens, or a question's answer field after it closes; applied once after the next render (FR-026, FR-027) |

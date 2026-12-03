# Data Model: Help Request Accessibility (A4-CR-2)

There is no change to persisted state. The session, its pauses and its answers keep their current shape (`rules/start-page.js`, `rules/timer.js`). The paused state is still taken from the session (`questionsHidden(session)`, which is true while a pause has `to === null`).

## Timer state message (derived, in the page)

| Field | Values | Source |
|-------|--------|--------|
| text | `""` (start page or ended) · `"Timer running."` · `"Timer paused. Your help request is open."` | `timerStatusText(questionsHidden(session))` |
| paused style | true / false | same |

**Write rule**: the text is set only when it differs from the current text, so it changes only on pause or resume, a change of student, or the start or end of the exam.

## Current place (in memory, per page)

| Field | Type | Notes |
|-------|------|-------|
| studentId | string \| null | Resets the place when another student is shown |
| questionId | string \| null | The last question (`q1`…`q3`) whose answer field or Submit had focus |

**Transitions**: focus inside a question sets `questionId`. Focus on the help form or the help panel does not change it.

## Pending focus (in memory, one-shot)

| Value | Set when | Consumed by |
|-------|----------|-------------|
| `'close-help'` | Request help pressed | the next exam render with help open, which focuses Close help request |
| `'question'` | Close help request pressed | the next exam render with help closed, which focuses the answer field of `questionId` (or q1) |
| `null` | after every update | — |

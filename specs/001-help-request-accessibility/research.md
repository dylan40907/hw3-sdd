# Research: Help Request Accessibility (A4-CR-2)

There were no open NEEDS CLARIFICATION items in the Technical Context. These are the design decisions behind the plan.

## D1. How the timer state is announced (R-1, AC-1)

- **Decision**: one visible status line with `role="status"` / `aria-live="polite"` / `aria-atomic="true"`, created once and kept outside the containers that are re-rendered. Its text changes only on pause or resume.
- **Rationale**: screen readers announce changes to a live region that already exists. A region that is inserted together with its text (which is what happens today, because the whole view's `innerHTML` is replaced) is often not announced. `polite` does not cut off what the student is hearing. Keeping the countdown out of the region meets "the timer is not read out every second".
- **Alternatives considered**:
  - `role="alert"` (assertive): it can cut off the focus announcement of the close button or the question, so the student might hear only part of either.
  - Making the countdown itself a live region: it would be announced every second, which the boundary forbids.
  - Announcing only through the help panel heading: this covers the pause but not the resume.

## D2. Hearing "running" before or together with the question (AC-1(b), AC-4)

- **Decision**: write the message before moving focus. In addition, give the answer field that receives focus a temporary `aria-describedby="timer-status"`, which is removed on its first blur.
- **Rationale**: VoiceOver usually speaks the focus change first and queues the polite announcement after it, which would put "running" *after* the question. A description on the focused field is spoken as part of the same focus announcement ("together with"). Removing it on blur keeps later visits to that field quiet.
- **Alternatives considered**:
  - A permanent description on every answer field: the message would be repeated on every Tab, which adds noise.
  - Delaying the focus move until after the announcement: the timing is fragile, it wastes the student's time, and VoiceOver can still interrupt.
  - Putting the message in the field's label: this changes the field's name permanently.

## D3. Reaching the reason choices (R-2, AC-2)

- **Decision**: a page-wide **Alt+H** (Option+H) key combination that focuses the reason select, or **Close help request** while help is open. Matching uses `event.code === 'KeyH'` (or `key === 'h'`) with Alt only, and the default action is prevented. The combination is advertised with `aria-keyshortcuts` and a visible hint.
- **Rationale**: it takes 1 key press from every question, which meets the target of 3 and does not grow with the question number. Option alone is not a VoiceOver modifier (VoiceOver uses Ctrl+Option), and Option+H is not a Chrome shortcut on macOS. On macOS, Option+H produces "˙" as `event.key`, which is why `event.code` is checked. `preventDefault` stops that character from being typed into the answer. The tab order is untouched.
- **Alternatives considered**:
  - A "Request help" button next to every question: it changes the tab order through the questions, which a boundary forbids, and it adds Tab stops to every question.
  - A skip link: it is only reachable from the top of the page, so the count grows with the question number.
  - Moving the help form below the questions: the count then grows for question 1 instead.
  - A single-letter key (for example "?"): it would type into the answer fields.

## D4. Getting back to the question (R-2, AC-4)

- **Decision**: remember the last question whose container received focus (answer field or Submit), per student, in memory. On close, focus that question's answer field. If no question has had focus, use question 1.
- **Rationale**: this matches "the question the student was last working on before asking for help". Focus on the help form does not overwrite it, so going through the reason choices keeps the original question.
- **Alternatives considered**:
  - Storing the place in `localStorage`: it is not needed, because a reload does not keep focus anyway.
  - Using `document.activeElement` at the moment Request help is pressed: at that point it is always the help button.

## D5. Focus after the help request opens (AC-3)

- **Decision**: focus **Close help request** right after the re-render that opens the request.
- **Rationale**: Enter then closes the request with no other key press (the target). The button's name, together with the panel heading and the "paused" message, tells the student where they are.
- **Alternatives considered**:
  - Focusing the panel heading: it needs one more key press to close, which is only the minimum acceptable.

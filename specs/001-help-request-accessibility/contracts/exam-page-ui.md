# UI Contract: Exam Page Keyboard and Screen Reader Behavior (A4-CR-2)

This is the behavior of the student exam page that tests, the AC measurement script and assistive technology can rely on.

## Elements

| Selector | Role / attributes | Present when |
|----------|-------------------|--------------|
| `#timer-status` / `[data-timer-status]` | `role="status"`, `aria-live="polite"`, `aria-atomic="true"`. Kept in the page across re-renders. | Always in the student view; empty outside a running exam |
| `[data-help-reason]` | `<select>`, `aria-label="Reason for help"`, `aria-keyshortcuts="Alt+H"` | Running exam, help closed |
| `.shortcut-hint` | Visible text describing Option+H (Alt+H) and Escape | Running exam, help closed |
| `[data-action="open-help"]` | button "Request help" | Running exam, help closed |
| `[data-action="close-help"]` | button "Close help request" | Running exam, help open |
| `[data-question="qN"]` | Question container | Running exam, help closed |
| `input[data-question-id="qN"]` | Answer field, `aria-label="Answer to question N"` | Running exam, help closed |

## Messages

| State | `#timer-status` text contains |
|-------|-------------------------------|
| Help closed | `running` |
| Help open | `paused` |

The text does not change while the countdown ticks.

## Keys

| Context | Key | Result |
|---------|-----|--------|
| Anywhere in a running exam, help closed | Alt+H (Option+H) | Focus moves to `[data-help-reason]`. No character is typed. |
| Anywhere in a running exam, help open | Alt+H (Option+H) | Focus moves to `[data-action="close-help"]` |
| Inside `.help-form` | Escape | Focus moves to the answer field of the remembered question. No request is opened. |
| On `[data-action="open-help"]` with a reason | Enter / Space / click | Help opens. Focus moves to `[data-action="close-help"]`, and the status says `paused`. |
| On `[data-action="open-help"]` without a reason | Enter / Space / click | Nothing opens. `#error` shows the reason error and focus stays. |
| On `[data-action="close-help"]` | Enter / Space / click | Help closes. Focus moves to `input[data-question-id=<remembered or q1>]`, which has `aria-describedby="timer-status"` until its first blur, and the status says `running`. |
| Alt with Ctrl, Cmd or Shift, or any key without Alt | — | Not the shortcut |

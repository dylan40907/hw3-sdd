# Quickstart: Validating A4-CR-2

## Prerequisites

- Node (for `npm test`) and a static file server (for example, the `frontend` configuration in `.claude/launch.json`: `python -m http.server 8000 --directory frontend`).
- Desktop Chrome on macOS. VoiceOver (Cmd+F5) for the manual checks.
- Optional automated walk: Playwright, installed only in this folder's ignored `node_modules/` (for example `PLAYWRIGHT_BROWSERS_PATH=0` so the browser is stored inside `node_modules`). The change request's own measurement script is `docs/a4/baseline/measure.mjs`. It is not in this repository.

## 1. Unit tests

```sh
cd frontend && npm test
```

Expected: every test passes, including `tests/help-access.test.js`.

## 2. Keyboard walk (AC-2, AC-3, AC-4)

Open `http://localhost:8000/`, choose role Student, then press **I have read this page. Start the exam**. For each of questions 1, 2 and 3:

1. Tab into the question's answer field and type a value.
2. Press **Option+H**. Expected: focus is on the reason choices after 1 key press.
3. Choose a reason with the arrow keys, then press Tab, Tab, Enter on **Request help**. Expected: the questions are hidden, the status line says the timer is paused, and focus is on **Close help request**.
4. Press **Enter**. Expected: the questions are shown, the status line says the timer is running, focus is on the same question's answer field, and the typed value is still there.

Also check:

- Option+H, then **Escape**, returns to the question without opening a request.
- With no reason, pressing Request help shows the error and nothing opens.
- The mouse flow (click Request help, click Close help request) still works.

## 3. Timer message (AC-1)

From question 2, open and close a help request 5 times. Expected: each time, the status line changes to "paused" or "running" immediately (well under 1 s), and it does not change while the countdown ticks.

## 4. VoiceOver (AC-1(b), AC-3, AC-4 manual)

With VoiceOver on, repeat step 2 from question 2 once and write down what is spoken:

- After opening: "Close help request, button" and "Timer paused. Your help request is open.", with no extra key press.
- After closing: "Answer to question 2, edit text … Timer running." ("running" together with the question).
- Watch for "Timer running" being spoken twice (see the Risks section of plan.md).

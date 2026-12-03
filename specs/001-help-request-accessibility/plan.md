# Implementation Plan: Help Request Accessibility (A4-CR-2)

**Branch**: `a4-discarded-ashley` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-help-request-accessibility/spec.md`

## Summary

Make the help request usable with a keyboard and a screen reader without changing what it does (FR-010, FR-011).

- **R-1**: a single timer state message ("Timer paused…" / "Timer running.") is placed in a polite live region that stays in the page across re-renders. Its text is written only when the paused state changes, never with the countdown.
- **R-2**: a page-wide **Alt+H** (Option+H on a Mac) key combination moves focus to the reason choices from anywhere in the exam. Escape in the help form returns to the question. The page remembers the last question the student focused. After a help request opens, focus moves to **Close help request**; after it closes, focus moves to that question's answer field. That answer field is briefly described by the running message, so VoiceOver reads the message together with the question.

See [research.md](research.md) for the decisions and the alternatives considered.

## Technical Context

**Language/Version**: JavaScript (ES modules), plain HTML and CSS, with no build step.

**Primary Dependencies**: None at runtime. Tests use the Node built-in `node --test` (Node 25 here). Playwright is used only for local browser checks and is installed in ignored `node_modules/`, not added to `package.json`.

**Storage**: unchanged (browser `localStorage` through `rules/store.js`). The remembered question is kept only in memory for the open page.

**Testing**: `npm test` in `frontend/` for unit tests of the pure helpers. A browser walk-through follows the AC-1 to AC-4 procedures ([quickstart.md](quickstart.md)). VoiceOver checks are manual.

**Target Platform**: desktop Chrome on macOS, with VoiceOver (from the change request's measurement conditions).

**Project Type**: single-page web prototype (`frontend/`).

**Performance Goals**: the message appears within 1 s of the key press (target) and within 2 s at most. In practice it appears in the same frame.

**Constraints**: the mouse flow and the tab order through the questions stay as they are. The countdown is not announced. The key combination must not clash with VoiceOver keys (Ctrl+Option) and must not type into answer fields.

**Scale/Scope**: one view (`ui/student-view.js`), one new helper module, one CSS block and one new test file.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

There is no `.specify/memory/constitution.md` in this repository, so there are no constitution gates to check. The project-level boundaries from the spec are used as gates instead:

| Gate | Pre-design | Post-design |
|------|------------|-------------|
| FR-010 unchanged (reason required; timer pauses; questions hidden; no signals while open) | Pass, because `rules/timer.js` and `rules/signals.js` are not touched | Pass |
| FR-011 unchanged (pause recorded with reason) | Pass | Pass |
| Mouse flow and tab order unchanged | Pass, because no focusable element is added between questions | Pass: the only new element is a non-focusable hint paragraph and a non-focusable status line |
| `npm test` passes | Pass | Pass, with new tests added |

## Project Structure

### Documentation (this feature)

```text
specs/001-help-request-accessibility/
├── spec.md
├── plan.md              # This file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── exam-page-ui.md  # Phase 1: keyboard / screen reader contract of the exam page
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
frontend/
├── index.html                    # unchanged
├── css/styles.css                # + .timer-status, .shortcut-hint
├── js/
│   ├── rules/timer.js            # unchanged (FR-010/FR-011 logic)
│   └── ui/
│       ├── help-access.js        # NEW: HELP_SHORTCUT, isHelpShortcut(), timerStatusText()
│       └── student-view.js       # live region, shortcut listener, place tracking, focus moves
└── tests/
    └── help-access.test.js       # NEW: unit tests for help-access.js and the help form markup
```

**Structure Decision**: keep the existing layout. The rules layer (`js/rules/`) has no DOM code and has no reason to change. All changes are in the UI layer. The pure logic that can be tested without a DOM (which key is the shortcut, what the message says) goes in a new `ui/help-access.js`, so `node --test` can cover it without a browser.

## Design

1. **Persistent live region** (`student-view.js` → `renderStudentView`): the first render creates `<p id="timer-status" role="status" aria-live="polite" aria-atomic="true">` as a sibling of the re-rendered `[data-main]` and `[data-my-flags]` containers. Later renders reuse it, so assistive technology sees a text change in an existing region rather than a new node.
2. **Message write rule**: `setTimerStatus` writes `timerStatusText(paused)` only when the text differs from what is shown. It runs **before** `renderExam`, so the announcement is queued no later than the focus change. The text is empty on the start page and after the exam ends.
3. **Shortcut**: a `keydown` listener on `document` is added and removed together with the existing exam event listeners (`startExamEvents`/`stopExamEvents`), so it is active only while an exam is running for the current student. It moves focus to the reason select or, while help is open, to **Close help request**, and calls `preventDefault` so no character is typed. It is advertised through `aria-keyshortcuts="Alt+H"` on the select and through a visible hint above the help form.
4. **Place tracking**: a `focusin` listener on `[data-questions]` records `data-question` of the focused question container in a module-level `place` keyed by student.
5. **Focus after re-render**: the help button handler sets a one-shot `pendingFocus` (`'close-help'` or `'question'`) before `ctx.update` and clears it afterwards. `renderExam` reads it after building the DOM. If the update is rejected (no reason), nothing re-renders and focus stays where it is.
6. **Running message with the question**: when focus returns after a close, the answer field gets `aria-describedby="timer-status"`, and the attribute is removed on its first `blur`. VoiceOver then reads "Answer to question N, edit text, Timer running." even if it drops or delays the live announcement.
7. **Escape**: a `keydown` handler on `.help-form` moves focus back to the remembered question without opening a request.

## Risks

- **VoiceOver may say "Timer running" twice on resume** (once from the live region, once from the description). This adds no countdown noise, and the boundary in AC-1 is about per-second reading. The manual VoiceOver check confirms it. If the doubling is judged too noisy, drop step 6 and re-check AC-1(b).
- **Re-renders outside the help request** (for example after Submit) still move focus to the body. This is out of scope for this change (see the spec's Assumptions).

## Complexity Tracking

No violations, so nothing to justify.

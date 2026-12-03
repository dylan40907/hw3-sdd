import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newSession, startPageSummary } from '../js/rules/start-page.js';
import { openPause, closePause } from '../js/rules/timer.js';
import { exam, students } from '../js/data/mock-data.js';
import {
  FINISH_CONFIRM_TEXT, HELP_SHORTCUT_TEXT, finishIfConfirmed, helpReasonFrom, timerStateText, isHelpShortcut,
  questionAfterHelp, startPageHtml, examPanelHtml, createQuestionTracker,
} from '../js/ui/student-view.js';
import { MIN, T0 } from './helpers.js';

const studentA = students.find((s) => s.id === 's1');
const emptyDraft = { studentId: 's1', picked: '', typed: '' };

function started() {
  return { ...newSession(exam, studentA), confirmedAt: T0, startedAt: T0 };
}

function withHelpOpen() {
  return openPause(started(), T0 + MIN, 'Technical problem', 'q2');
}

function timerStateLine(html) {
  const match = html.match(/<p[^>]*data-timer-state[^>]*>([^<]*)<\/p>/);
  assert.ok(match, 'the page has a timer state line');
  return { tag: match[0], text: match[1] };
}

test('FR-009: Finish exam ends the exam only when the student confirms', () => {
  const asked = [];
  const cancelled = finishIfConfirmed(started(), T0 + MIN, (text) => { asked.push(text); return false; });
  assert.equal(cancelled.endedAt, null);
  const confirmed = finishIfConfirmed(started(), T0 + MIN, (text) => { asked.push(text); return true; });
  assert.equal(confirmed.endedAt, T0 + MIN);
  assert.deepEqual(asked, [FINISH_CONFIRM_TEXT, FINISH_CONFIRM_TEXT]);
  assert.equal(FINISH_CONFIRM_TEXT, 'Finish the exam now? You cannot change your answers afterwards.');
});

test('FR-010: a typed help reason is used over a picked one', () => {
  assert.equal(helpReasonFrom('  My screen froze ', 'Technical problem'), 'My screen froze');
  assert.equal(helpReasonFrom('   ', 'Technical problem'), 'Technical problem');
  assert.equal(helpReasonFrom('', ''), '');
});

test('FR-024: the timer state message says paused while help is open and running otherwise', () => {
  assert.match(timerStateText(withHelpOpen()), /paused/i);
  assert.match(timerStateText(started()), /running/i);
  assert.match(timerStateText(closePause(withHelpOpen(), T0 + 2 * MIN)), /running/i);
  assert.match(timerStateLine(examPanelHtml(exam, withHelpOpen(), T0 + MIN, emptyDraft)).text, /paused/i);
  assert.match(timerStateLine(examPanelHtml(exam, started(), T0 + MIN, emptyDraft)).text, /running/i);
});

test('FR-024: the countdown is not a live region, so it is not read out every second', () => {
  for (const session of [started(), withHelpOpen()]) {
    const html = examPanelHtml(exam, session, T0 + MIN, emptyDraft);
    assert.ok(!/aria-live|role="status"|role="alert"|role="timer"/.test(html));
  }
});

test('FR-024 FR-026: the close control is named with the timer state message first', () => {
  const html = examPanelHtml(exam, withHelpOpen(), T0 + MIN, emptyDraft);
  const { tag } = timerStateLine(html);
  assert.match(tag, /id="timer-state"/);
  const close = html.match(/<button[^>]*data-action="close-help"[^>]*>([^<]*)<\/button>/);
  assert.ok(close, 'close control present');
  assert.match(close[0], /id="close-help"/);
  assert.match(close[0], /aria-labelledby="timer-state close-help"/);
  assert.equal(close[1].trim(), 'Close help request');
});

test('FR-025: Alt+H is the help shortcut; single keys and Ctrl or Cmd combinations are not', () => {
  const key = (props) => ({
    code: 'KeyH', key: 'h', altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, ...props,
  });
  assert.equal(isHelpShortcut(key({ altKey: true })), true);
  assert.equal(isHelpShortcut(key({ altKey: true, key: '˙' })), true, 'Option+H on a Mac');
  assert.equal(isHelpShortcut(key({})), false, 'H alone');
  assert.equal(isHelpShortcut(key({ altKey: true, ctrlKey: true })), false, 'VoiceOver keys');
  assert.equal(isHelpShortcut(key({ altKey: true, metaKey: true })), false);
  assert.equal(isHelpShortcut(key({ altKey: true, code: 'KeyJ', key: 'j' })), false);
});

test('FR-025: the start page and the exam page say what the shortcut is', () => {
  assert.match(HELP_SHORTCUT_TEXT, /Alt\+H/);
  const start = startPageHtml(exam, studentA, startPageSummary(exam, studentA, T0));
  assert.ok(start.includes(HELP_SHORTCUT_TEXT));
  const page = examPanelHtml(exam, started(), T0 + MIN, emptyDraft);
  assert.ok(page.includes(HELP_SHORTCUT_TEXT));
  assert.match(page, /<select[^>]*data-help-reason[^>]*aria-keyshortcuts="Alt\+H"/);
});

test('FR-025: the tab order through the questions has no new stops between them', () => {
  const html = examPanelHtml(exam, started(), T0 + MIN, emptyDraft);
  const questionsPart = html.slice(html.indexOf('data-questions'));
  const stops = [...questionsPart.matchAll(/<(input|button|select|textarea|a)\b[^>]*>/g)].map((m) => m[0]);
  const expected = exam.questions.flatMap((q) => [`input:${q.id}`, `submit:${q.id}`]).concat('finish');
  const actual = stops.map((tag) => {
    const qid = tag.match(/data-question-id="(\w+)"/);
    if (qid) return `input:${qid[1]}`;
    const sub = tag.match(/data-submit="(\w+)"/);
    if (sub) return `submit:${sub[1]}`;
    if (tag.includes('data-action="finish"')) return 'finish';
    return tag;
  });
  assert.deepEqual(actual, expected);
  assert.ok(!/tabindex/.test(html));
});

test('FR-027: focus goes back to the question the student was on, or question 1 if none', () => {
  assert.equal(questionAfterHelp(exam, 'q2'), 'q2');
  assert.equal(questionAfterHelp(exam, 'q3'), 'q3');
  assert.equal(questionAfterHelp(exam, null), 'q1');
  assert.equal(questionAfterHelp(exam, 'q9'), 'q1');
});

// The exam page's tab order: the help controls, then each question's answer field and Submit button.
const HELP_CONTROLS = ['reason-list', 'typed-reason', 'request-help'];
const TAB_ORDER = [...HELP_CONTROLS, ...exam.questions.flatMap((q) => [`input:${q.id}`, `submit:${q.id}`])];
const SHIFT_TAB = { key: 'Tab', shiftKey: true };

// Moves focus to a stop on the page and tells the tracker, as the focusin listener does.
function focusStop(tracker, stop, from) {
  if (HELP_CONTROLS.includes(stop)) tracker.focusHelpControl(HELP_CONTROLS.includes(from));
  else tracker.focusQuestion(stop.split(':')[1]);
  return stop;
}

// Presses Shift+Tab from `start` until focus is on the reason list; returns the number of presses.
function shiftTabToReasons(tracker, start) {
  let at = start;
  let presses = 0;
  while (at !== 'reason-list') {
    tracker.keydown({ key: 'Shift', shiftKey: true });
    tracker.keydown(SHIFT_TAB);
    at = focusStop(tracker, TAB_ORDER[TAB_ORDER.indexOf(at) - 1], at);
    presses += 1;
  }
  return presses;
}

test('FR-027: Shift+Tab from question 2 back to the reasons returns to question 2, not question 1', () => {
  const tracker = createQuestionTracker();
  focusStop(tracker, 'input:q2', null);
  tracker.keydown({ key: '7' });
  assert.equal(shiftTabToReasons(tracker, 'input:q2'), 5, 'passes question 1 on the way');
  assert.equal(tracker.questionForHelp(), 'q2');
});

test('FR-027: Shift+Tab from question 3 back to the reasons returns to question 3', () => {
  const tracker = createQuestionTracker();
  focusStop(tracker, 'input:q3', null);
  assert.equal(shiftTabToReasons(tracker, 'input:q3'), 7, 'passes questions 2 and 1 on the way');
  assert.equal(tracker.questionForHelp(), 'q3');
  const fromSubmit = createQuestionTracker();
  focusStop(fromSubmit, 'submit:q3', null);
  shiftTabToReasons(fromSubmit, 'submit:q3');
  assert.equal(fromSubmit.questionForHelp(), 'q3', 'starting from the Submit button');
});

test('FR-027: going back to an earlier question and working there makes it the question', () => {
  const tracker = createQuestionTracker();
  focusStop(tracker, 'input:q3', null);
  tracker.keydown(SHIFT_TAB);
  focusStop(tracker, 'submit:q2', 'input:q3');
  tracker.keydown(SHIFT_TAB);
  focusStop(tracker, 'input:q2', 'submit:q2');
  tracker.keydown({ key: '5' });
  shiftTabToReasons(tracker, 'input:q2');
  assert.equal(tracker.questionForHelp(), 'q2');
});

test('FR-027: Tab forward to question 2 without typing, then Shift+Tab to the reasons, returns to question 2', () => {
  const tracker = createQuestionTracker();
  focusStop(tracker, 'input:q1', null);
  tracker.keydown({ key: 'Tab', shiftKey: false });
  focusStop(tracker, 'submit:q1', 'input:q1');
  tracker.keydown({ key: 'Tab', shiftKey: false });
  focusStop(tracker, 'input:q2', 'submit:q1');
  shiftTabToReasons(tracker, 'input:q2');
  assert.equal(tracker.questionForHelp(), 'q2');
});

test('FR-027: Alt+H and mouse clicks take the question the student was on', () => {
  const shortcut = createQuestionTracker();
  focusStop(shortcut, 'input:q2', null);
  shortcut.keydown({ key: 'h', code: 'KeyH', altKey: true });
  focusStop(shortcut, 'reason-list', 'input:q2');
  assert.equal(shortcut.questionForHelp(), 'q2');

  const mouse = createQuestionTracker();
  mouse.pointerdown();
  focusStop(mouse, 'input:q3', null);
  mouse.pointerdown();
  focusStop(mouse, 'request-help', 'input:q3');
  assert.equal(mouse.questionForHelp(), 'q3');
});

test('FR-027: with no question yet the tracker has none, so focus goes to question 1', () => {
  const tracker = createQuestionTracker();
  tracker.keydown({ key: 'h', code: 'KeyH', altKey: true });
  focusStop(tracker, 'reason-list', null);
  assert.equal(tracker.questionForHelp(), null);
  assert.equal(questionAfterHelp(exam, tracker.questionForHelp()), 'q1');
});

test('FR-027: answers typed before the help request are in their fields after it closes', () => {
  const session = { ...started(), answers: { q2: { value: '42', savedAt: T0 + MIN, submittedAt: null } } };
  const open = openPause(session, T0 + 2 * MIN, 'Technical problem', 'q2');
  const closed = closePause(open, T0 + 3 * MIN);
  const html = examPanelHtml(exam, closed, T0 + 3 * MIN, emptyDraft);
  assert.match(html, /<input[^>]*data-question-id="q2"[^>]*value="42"/);
});

test('A4-CR-2: the elements the measurement script uses keep their attributes', () => {
  const page = examPanelHtml(exam, started(), T0 + MIN, emptyDraft);
  assert.match(page, /<select[^>]*data-help-reason/);
  assert.match(page, /<button[^>]*data-action="open-help"[^>]*>Request help<\/button>/);
  for (const q of exam.questions) assert.match(page, new RegExp(`<input[^>]*data-question-id="${q.id}"`));
  const help = examPanelHtml(exam, withHelpOpen(), T0 + MIN, emptyDraft);
  assert.match(help, /<button[^>]*data-action="close-help"/);
});

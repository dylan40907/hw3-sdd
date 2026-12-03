import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newSession, startPageSummary } from '../js/rules/start-page.js';
import { openPause, closePause } from '../js/rules/timer.js';
import { exam, students } from '../js/data/mock-data.js';
import {
  FINISH_CONFIRM_TEXT, HELP_SHORTCUT_TEXT, finishIfConfirmed, helpReasonFrom, timerStateText, isHelpShortcut,
  questionAfterHelp, startPageHtml, examPanelHtml,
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

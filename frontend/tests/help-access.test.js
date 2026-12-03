import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HELP_SHORTCUT, isHelpShortcut, timerStatusText } from '../js/ui/help-access.js';
import { helpFormHtml } from '../js/ui/student-view.js';
import { exam } from '../js/data/mock-data.js';

function key(overrides) {
  return { key: 'h', code: 'KeyH', altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, ...overrides };
}

test('A4-CR-2 R-2: Alt+H (Option+H) is the help shortcut, also when macOS turns it into "˙"', () => {
  assert.equal(isHelpShortcut(key({ altKey: true })), true);
  assert.equal(isHelpShortcut(key({ altKey: true, key: '˙' })), true);
  assert.equal(isHelpShortcut(key({ altKey: true, key: 'H', code: '' })), true);
});

test('A4-CR-2 R-2: plain typing and other modifier combinations are not the shortcut', () => {
  assert.equal(isHelpShortcut(key({})), false, 'typing h in an answer');
  assert.equal(isHelpShortcut(key({ altKey: true, ctrlKey: true })), false, 'VoiceOver keys (Ctrl+Option)');
  assert.equal(isHelpShortcut(key({ altKey: true, metaKey: true })), false);
  assert.equal(isHelpShortcut(key({ altKey: true, shiftKey: true })), false);
  assert.equal(isHelpShortcut(key({ altKey: true, key: 'j', code: 'KeyJ' })), false);
});

test('A4-CR-2 R-1: the timer state message says paused or running', () => {
  assert.match(timerStatusText(true), /paused/i);
  assert.match(timerStatusText(false), /running/i);
  assert.doesNotMatch(timerStatusText(false), /\d/, 'no countdown in the message, so it is not re-read every second');
});

test('A4-CR-2 R-2: the reason choices advertise the shortcut to assistive technology', () => {
  const html = helpFormHtml(exam.helpReasons, { studentId: 's1', picked: '', typed: '' });
  assert.ok(html.includes(`aria-keyshortcuts="${HELP_SHORTCUT}"`));
});

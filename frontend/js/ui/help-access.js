// Keyboard and screen reader support for the help request (A4-CR-2).

// The shortcut that moves focus to the reason choices from any question (R-2).
// On a Mac keyboard Alt is the Option key.
export const HELP_SHORTCUT = 'Alt+H';

// True for Alt+H (Option+H) with no other modifier. Matches on event.code as well, because on
// macOS Option+H produces "˙" as event.key. Ctrl is excluded so VoiceOver keys (Ctrl+Option) are untouched.
export function isHelpShortcut(event) {
  if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false;
  return event.code === 'KeyH' || String(event.key).toLowerCase() === 'h';
}

// The message shown and announced when the timer pauses or resumes (R-1).
// It changes only on pause and resume, never with the countdown.
export function timerStatusText(paused) {
  return paused ? 'Timer paused. Your help request is open.' : 'Timer running.';
}

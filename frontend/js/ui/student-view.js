import { newSession, startPageSummary, confirm, startExam } from '../rules/start-page.js';
import {
  remainingMs, endTime, finishExam, openPause, closePause, openPauseOf,
} from '../rules/timer.js';
import { studentFlags, flagView, submitExplanation } from '../rules/flags.js';
import { saveAnswer, openQuestion } from '../rules/versions.js';
import {
  recordSignal, startLeave, endLeave, submitAnswer, isRunning, recordOffline, recordOnline,
} from '../rules/signals.js';
import { requestFullscreen, attachExamEvents } from './exam-events.js';
import { escapeHtml, formatClock, formatDateTime, formatRemaining } from './format.js';

export const FINISH_CONFIRM_TEXT = 'Finish the exam now? You cannot change your answers afterwards.';
export const HELP_SHORTCUT_TEXT = 'Keyboard: press Alt+H (Option+H on a Mac) from any question to go to the help reasons.';
const TIMER_PAUSED = 'Timer paused. Your help request is open.';
const TIMER_RUNNING = 'Timer running.';

// The message saying whether the timer is paused or running (FR-024).
export function timerStateText(session) {
  return openPauseOf(session) ? TIMER_PAUSED : TIMER_RUNNING;
}

// A typed reason is used over a picked one (FR-010).
export function helpReasonFrom(typed, picked) {
  return String(typed ?? '').trim() || String(picked ?? '');
}

// "Finish exam" ends the exam only after the student confirms (FR-009).
export function finishIfConfirmed(session, now, ask) {
  return ask(FINISH_CONFIRM_TEXT) ? finishExam(session, now) : session;
}

// Alt+H (Option+H on a Mac). Matched on the physical key, because Option+H on a Mac reports "˙" as
// the key. Ctrl and Cmd combinations are left to the browser and the screen reader (FR-025).
export function isHelpShortcut(event) {
  return Boolean(event.altKey) && !event.ctrlKey && !event.metaKey && event.code === 'KeyH';
}

// The question whose answer field gets focus when a help request closes (FR-027).
export function questionAfterHelp(exam, questionId) {
  return exam.questions.some((q) => q.id === questionId) ? questionId : exam.questions[0].id;
}

// What the student has picked or typed for a help request but not sent yet. It lives outside the
// rendered HTML so a re-render (for example after a signal) does not clear it (FR-010).
let helpDraft = { studentId: null, picked: '', typed: '' };

function draftFor(studentId) {
  if (helpDraft.studentId !== studentId) helpDraft = { studentId, picked: '', typed: '' };
  return helpDraft;
}

const MODIFIER_KEYS = new Set(['Shift', 'Alt', 'AltGraph', 'Control', 'Meta', 'CapsLock']);

// Works out which question the student was on before heading to the help controls (FR-027).
// A series of Tab presses, or of Shift+Tab presses, counts as one move, so the questions focus passes
// through on the way to the help controls (for example question 1 when going back from question 2)
// do not count. A change of direction starts a new series; any other key, or a mouse press, ends it.
export function createQuestionTracker() {
  let current = null; // question whose answer field or Submit button last had focus
  let tabbing = false; // inside a series of Tab or Shift+Tab presses
  let backwards = false; // the series is Shift+Tab presses
  let seriesStart = null; // the question focus was on when the series began
  let helpQuestion = null; // the question taken when focus entered the help controls
  return {
    keydown(event) {
      if (event.key === 'Tab') {
        if (!tabbing || backwards !== Boolean(event.shiftKey)) seriesStart = current;
        tabbing = true;
        backwards = Boolean(event.shiftKey);
      } else if (!MODIFIER_KEYS.has(event.key)) {
        tabbing = false;
      }
    },
    pointerdown() {
      tabbing = false;
    },
    focusQuestion(questionId) {
      current = questionId;
      helpQuestion = null;
    },
    focusHelpControl(fromHelpControl) {
      if (!fromHelpControl) helpQuestion = tabbing ? seriesStart : current;
    },
    questionForHelp() {
      return helpQuestion ?? current;
    },
  };
}

let tracker = { studentId: null, questions: createQuestionTracker() };

function trackerFor(studentId) {
  if (tracker.studentId !== studentId) tracker = { studentId, questions: createQuestionTracker() };
  return tracker.questions;
}

const HELP_CONTROL = '[data-help-reason], [data-help-text], [data-action="open-help"]';

function isHelpControl(el) {
  return Boolean(el?.matches?.(HELP_CONTROL));
}

// Where focus goes after the next exam render: the close control after a help request opens, or a
// question's answer field after it closes (FR-026, FR-027).
let pendingFocus = null;

export function helpFormHtml(helpReasons, draft) {
  return `
      <p class="shortcut-hint" data-help-shortcut>${escapeHtml(HELP_SHORTCUT_TEXT)}</p>
      <div class="actions help-form">
        <select data-help-reason aria-label="Reason for help" aria-keyshortcuts="Alt+H">
          <option value="">Pick a reason</option>
          ${helpReasons.map((r) => `<option value="${escapeHtml(r)}"${r === draft.picked ? ' selected' : ''}>${escapeHtml(r)}</option>`).join('')}
        </select>
        <input type="text" data-help-text placeholder="or type a reason" aria-label="Type a reason for help" value="${escapeHtml(draft.typed)}">
        <button class="secondary" data-action="open-help">Request help</button>
      </div>`;
}

let detachEvents = null;
let attachedFor = null;

export function stopExamEvents() {
  if (detachEvents) detachEvents();
  detachEvents = null;
  attachedFor = null;
}

// Alt+H moves focus to the reason list while the questions are shown (FR-025).
function onHelpShortcut(event) {
  if (!isHelpShortcut(event)) return;
  const reasons = document.querySelector('#student-view [data-help-reason]');
  if (!reasons) return;
  event.preventDefault();
  reasons.focus();
}

function startExamEvents(ctx) {
  const studentId = ctx.state.currentStudentId;
  if (attachedFor === studentId) return;
  stopExamEvents();
  attachedFor = studentId;
  const detachExam = attachExamEvents({
    doc: document,
    win: window,
    onEvent: (event) => {
      const t = ctx.now();
      ctx.update((state) => {
        if (state.currentStudentId !== studentId) return state;
        switch (event.type) {
          case 'leave': return withSession(state, (s) => startLeave(s, t));
          case 'return': return endLeave(state, studentId, t);
          case 'fullscreen_exit': return recordSignal(state, studentId, 'fullscreen_exit', {}, t);
          case 'paste': return recordSignal(state, studentId, 'paste', { questionId: event.questionId }, t);
          case 'offline': return withSession(state, (s) => recordOffline(s, t));
          case 'online': return withSession(state, (s) => recordOnline(s, t));
          default: return state;
        }
      }, { render: false });
    },
  });
  // Every key and mouse press goes to the question tracker first (FR-027).
  const questions = trackerFor(studentId);
  const onKey = (event) => questions.keydown(event);
  const onPointer = () => questions.pointerdown();
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('pointerdown', onPointer, true);
  document.addEventListener('keydown', onHelpShortcut);
  detachEvents = () => {
    detachExam();
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('pointerdown', onPointer, true);
    document.removeEventListener('keydown', onHelpShortcut);
  };
}

function currentStudent(state) {
  return state.students.find((s) => s.id === state.currentStudentId);
}

function sessionOf(state) {
  return state.sessions[state.currentStudentId] || null;
}

// Applies fn to the current student's session. Passes through { ok: false } results.
function withSession(state, fn) {
  const id = state.currentStudentId;
  const result = fn(state.sessions[id]);
  if (result && result.ok === false) return result;
  return { ...state, sessions: { ...state.sessions, [id]: result } };
}

function questionText(question, params) {
  if (!params) return question.template;
  return question.template.replace(/\{(\w+)\}/g, (_, key) => params[key]);
}

export function startPageHtml(exam, student, summary) {
  return `
    <div class="panel">
      <h2>${escapeHtml(exam.title)}</h2>
      <p>${student.name}, read this page before you start.</p>
      <h3>Rules</h3>
      <ul>${summary.rules.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
      <h3>Time</h3>
      <p>Exam length: ${summary.lengthMinutes} minutes. If you start now, your exam ends at
        <strong data-start-end>${formatClock(summary.endTime)}</strong>.</p>
      <h3>Your accommodations</h3>
      <ul>${summary.accommodations.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}</ul>
      <h3>What is detected</h3>
      <p>No camera or microphone is used. The exam records:</p>
      <ul>${summary.detected.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}</ul>
      <h3>Keyboard</h3>
      <p data-help-shortcut>${escapeHtml(HELP_SHORTCUT_TEXT)}</p>
      <div class="actions"><button data-action="confirm">I have read this page. Start the exam</button></div>
    </div>`;
}

function renderStartPage(el, ctx) {
  const { state, exam } = ctx;
  const student = currentStudent(state);
  el.innerHTML = startPageHtml(exam, student, startPageSummary(exam, student, ctx.now()));
  el.querySelector('[data-action="confirm"]').onclick = () => onConfirm(ctx);
}

function onConfirm(ctx) {
  const t = ctx.now();
  ctx.update((state) => {
    const student = currentStudent(state);
    const withNew = state.sessions[student.id]
      ? state
      : { ...state, sessions: { ...state.sessions, [student.id]: newSession(ctx.exam, student) } };
    return withSession(withNew, (s) => {
      const started = startExam(confirm(s, t), t);
      if (started.ok === false) return started;
      return ctx.exam.questions.reduce((acc, q) => openQuestion(acc, q, t), started);
    });
  });
  requestFullscreen(document.documentElement);
}

function renderEnded(el, ctx) {
  const session = sessionOf(ctx.state);
  el.innerHTML = `
    <div class="panel">
      <h2>Exam ended</h2>
      <p>Your exam ended at ${formatClock(session.endedAt)}. Your answers are saved.</p>
    </div>`;
}

// The timer state line comes right after the countdown. While a help request is open it says the
// timer is paused and names the close control (aria-labelledby), so a screen reader reads it when
// focus moves there (FR-024, FR-026). The countdown is not a live region.
export function examPanelHtml(exam, session, now, draft) {
  const open = openPauseOf(session);
  return `
    <div class="panel">
      <h2>${escapeHtml(exam.title)}</h2>
      <p>Time left: <span class="timer" data-timer>${formatRemaining(remainingMs(session, now))}</span>
        <span class="muted">(ends at <span data-end>${formatClock(endTime(session, now))}</span>)</span></p>
      <p class="timer-state${open ? ' paused' : ''}" id="timer-state" data-timer-state>${timerStateText(session)}</p>
      ${open ? `
      <div class="panel" data-help-panel>
        <h3>Help request open</h3>
        <p>Reason: ${escapeHtml(open.reason)}</p>
        <p>Nothing is detected while the help request is open. Close it to go back to the questions.</p>
        <button id="close-help" data-action="close-help" aria-labelledby="timer-state close-help">Close help request</button>
      </div>` : `
      ${helpFormHtml(exam.helpReasons, draft)}
      <div data-questions>
        ${exam.questions.map((q, i) => {
          const answer = session.answers[q.id];
          return `
          <div class="question">
            <p><strong>Question ${i + 1}.</strong> ${escapeHtml(questionText(q, session.versions[q.id]?.params))}</p>
            <input type="text" inputmode="decimal" data-question-id="${q.id}" value="${escapeHtml(answer?.value ?? '')}" aria-label="Answer to question ${i + 1}">
            <button class="secondary" data-submit="${q.id}">Submit</button>
            <span class="status" data-status="${q.id}">${answer?.submittedAt ? 'Submitted' : answer?.savedAt ? 'Saved' : ''}</span>
          </div>`;
        }).join('')}
      </div>
      <div class="actions"><button data-action="finish">Finish exam</button></div>`}
    </div>`;
}

// Moves focus once after a help request opens or closes (FR-026, FR-027). After closing, the answer
// field is named with "Timer running." first until it loses focus, so a screen reader reads the
// message before the question (FR-024).
function applyPendingFocus(el, studentId, session) {
  const pending = pendingFocus;
  pendingFocus = null;
  if (!pending || pending.studentId !== studentId) return;
  if (pending.closeControl) {
    el.querySelector('[data-action="close-help"]')?.focus();
    return;
  }
  const input = el.querySelector(`input[data-question-id="${pending.questionId}"]`);
  if (!input) return;
  const label = input.getAttribute('aria-label');
  input.setAttribute('aria-label', `${timerStateText(session)} ${label}`);
  input.addEventListener('blur', () => input.setAttribute('aria-label', label), { once: true });
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
}

function renderExam(el, ctx) {
  const { state, exam } = ctx;
  const session = sessionOf(state);
  const studentId = state.currentStudentId;
  const open = openPauseOf(session);
  el.innerHTML = examPanelHtml(exam, session, ctx.now(), draftFor(studentId));

  if (open) {
    el.querySelector('[data-action="close-help"]').onclick = () => {
      pendingFocus = { studentId, questionId: questionAfterHelp(exam, open.questionId) };
      const closed = ctx.update((st) => withSession(st, (s) => closePause(s, ctx.now())));
      if (!closed) pendingFocus = null;
    };
    applyPendingFocus(el, studentId, session);
    return;
  }

  el.querySelector('[data-action="open-help"]').onclick = () => {
    const reason = helpReasonFrom(el.querySelector('[data-help-text]').value, el.querySelector('[data-help-reason]').value);
    const questionId = trackerFor(studentId).questionForHelp();
    pendingFocus = { studentId, closeControl: true };
    const opened = ctx.update((st) => withSession(st, (s) => openPause(s, ctx.now(), reason, questionId)));
    if (opened) helpDraft = { studentId, picked: '', typed: '' };
    else pendingFocus = null;
  };
  const draft = draftFor(studentId);
  el.querySelector('[data-help-reason]').addEventListener('change', (e) => { draft.picked = e.target.value; });
  el.querySelector('[data-help-text]').addEventListener('input', (e) => { draft.typed = e.target.value; });

  el.addEventListener('focusin', (e) => {
    const questions = trackerFor(studentId);
    const questionId = e.target.dataset?.questionId || e.target.dataset?.submit;
    if (questionId) questions.focusQuestion(questionId);
    else if (isHelpControl(e.target)) questions.focusHelpControl(isHelpControl(e.relatedTarget));
  });

  for (const button of el.querySelectorAll('[data-submit]')) {
    button.onclick = () => {
      const qid = button.dataset.submit;
      ctx.update((st) => submitAnswer(st, st.currentStudentId, qid, ctx.now()));
    };
  }
  el.querySelector('[data-action="finish"]').onclick = () => {
    const current = sessionOf(ctx.state);
    const next = finishIfConfirmed(current, ctx.now(), (text) => window.confirm(text));
    if (next !== current) ctx.update((st) => withSession(st, () => next));
  };

  for (const input of el.querySelectorAll('input[data-question-id]')) {
    input.addEventListener('input', () => {
      const qid = input.dataset.questionId;
      const value = input.value;
      ctx.update((st) => withSession(st, (s) => saveAnswer(s, qid, value, ctx.now())), { render: false });
      el.querySelector(`[data-status="${qid}"]`).textContent = 'Saved';
    });
  }
  applyPendingFocus(el, studentId, session);
}

function renderMyFlags(el, ctx) {
  const { state } = ctx;
  const flags = studentFlags(state.flags, state.currentStudentId);
  const t = ctx.now();
  el.innerHTML = `
    <div class="panel">
      <h2>My flags</h2>
      ${flags.length ? flags.map((f) => {
        const v = flagView(f, state);
        const canExplain = f.state === 'explanation_requested' && t <= f.deadline;
        return `
        <div class="question ${f.dismissed ? 'dismissed-flag' : ''}">
          <p><span class="flag-state ${f.dismissed ? 'dismissed' : ''}">${f.dismissed ? 'Dismissed' : f.state === 'explained' ? 'Explanation sent' : f.state === 'referred' ? 'Referred' : 'Explanation requested'}</span></p>
          ${v.signals.map((i) => `
          <p><strong class="${f.dismissed ? 'dismissed' : ''}">${escapeHtml(i.what)}</strong></p>
          <dl>
            <dt>When</dt><dd>${formatDateTime(i.when)}</dd>
            <dt>Why</dt><dd>${escapeHtml(i.why)}</dd>
          </dl>`).join('')}
          <dl>
            <dt>Deadline</dt><dd>${formatDateTime(f.deadline)}</dd>
            ${f.explanation ? `<dt>Your explanation</dt><dd>${escapeHtml(f.explanation.text)}</dd>` : ''}
          </dl>
          ${canExplain ? `
          <label>Your explanation<textarea data-explain-text="${f.id}"></textarea></label>
          <div class="actions"><button data-explain="${f.id}">Submit explanation</button></div>` : ''}
        </div>`;
      }).join('') : '<p class="muted">No flags need your explanation.</p>'}
    </div>`;
  for (const button of el.querySelectorAll('[data-explain]')) {
    button.onclick = () => {
      const id = button.dataset.explain;
      const text = el.querySelector(`[data-explain-text="${id}"]`).value;
      ctx.update((st) => {
        const flag = st.flags.find((f) => f.id === id);
        const result = submitExplanation(flag, text, ctx.now());
        if (result.ok === false) return result;
        return { ...st, flags: st.flags.map((f) => (f.id === id ? result : f)) };
      });
    };
  }
}

export function renderStudentView(el, ctx) {
  el.innerHTML = '<div data-main></div><div data-my-flags></div>';
  const main = el.querySelector('[data-main]');
  const session = sessionOf(ctx.state);
  if (!session || session.startedAt === null) {
    stopExamEvents();
    renderStartPage(main, ctx);
  } else if (session.endedAt !== null || !isRunning(session, ctx.now())) {
    stopExamEvents();
    renderEnded(main, ctx);
  } else {
    startExamEvents(ctx);
    renderExam(main, ctx);
  }
  renderMyFlags(el.querySelector('[data-my-flags]'), ctx);
}

export function tickStudentView(el, ctx) {
  const session = sessionOf(ctx.state);
  const t = ctx.now();
  const timerEl = el.querySelector('[data-timer]');
  if (session && session.startedAt !== null && timerEl) {
    timerEl.textContent = formatRemaining(remainingMs(session, t));
    const endEl = el.querySelector('[data-end]');
    if (endEl) endEl.textContent = formatClock(endTime(session, t));
  }
  const startEndEl = el.querySelector('[data-start-end]');
  if (startEndEl) {
    const student = currentStudent(ctx.state);
    startEndEl.textContent = formatClock(startPageSummary(ctx.exam, student, t).endTime);
  }
}

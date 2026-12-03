// Extra keyboard and screen reader name checks for the living branch (Dylan's Step 5).
// Usage: node keyboard-check.mjs <branch-url> <v2-url>
import { chromium } from 'playwright';

const [URL, V2] = process.argv.slice(2);
const browser = await chromium.launch({ headless: true });

async function startExam(url) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(url);
  await page.click('[data-action="confirm"]');
  await page.waitForSelector('[data-questions]');
  return { context, page };
}

const focusInfo = (page) => page.evaluate(() => {
  const el = document.activeElement;
  if (!el || el === document.body) return 'BODY';
  return `${el.tagName}${el.dataset.questionId ? ` q=${el.dataset.questionId}` : ''}${el.dataset.action ? ` action=${el.dataset.action}` : ''}${el.dataset.submit ? ` submit=${el.dataset.submit}` : ''}${el.hasAttribute('data-help-reason') ? ' help-reason' : ''}${el.hasAttribute('data-help-text') ? ' help-text' : ''}`;
});
// Accessible name and role as Chrome's accessibility tree computes it for the focused element.
const focusedName = async (page) => {
  try { return (await page.locator(':focus').ariaSnapshot()).trim(); } catch { return '(none)'; }
};

const out = { altH: [], tabPath: [], mouse: [], tabOrder: {}, timerLiveRegion: null };

// 1. Shortcut path from each question: Alt+H, ArrowDown picks a reason, Tab, Tab to Request help, Enter, Enter to close.
for (const q of [1, 2, 3]) {
  const { context, page } = await startExam(URL);
  await page.locator('input[data-question-id]').nth(q - 1).focus();
  await page.keyboard.type('4');
  const r = { question: q };
  await page.keyboard.press('Alt+h');
  r.keysToReasons = (await page.evaluate(() => document.activeElement?.matches('[data-help-reason]'))) ? 1 : 'not reached';
  await page.keyboard.press('ArrowDown');
  let n = 0;
  while (!(await page.evaluate(() => document.activeElement?.matches('[data-action="open-help"]'))) && n < 10) { await page.keyboard.press('Tab'); n += 1; }
  r.keysReasonToRequestHelp = 1 + n; // ArrowDown + Tabs
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  r.reasonStored = await page.evaluate(() => document.querySelector('[data-help-panel]')?.innerText.match(/Reason: (.*)/)?.[1] ?? null);
  r.focusAfterOpen = await focusInfo(page);
  r.nameAfterOpen = await focusedName(page);
  r.timerLine = await page.evaluate(() => document.querySelector('[data-timer-state]')?.innerText);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  r.focusAfterClose = await focusInfo(page);
  r.nameAfterClose = await focusedName(page);
  r.answerKept = await page.evaluate((i) => document.querySelectorAll('input[data-question-id]')[i].value, q - 1);
  r.timerLineAfterClose = await page.evaluate(() => document.querySelector('[data-timer-state]')?.innerText);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  r.nameAfterLeavingAndReturning = await focusedName(page);
  out.altH.push(r);
  await context.close();
}

// 2. Tab path (no shortcut): from question q, Shift+Tab back to the reasons, then open and close.
for (const q of [1, 2, 3]) {
  const { context, page } = await startExam(URL);
  await page.locator('input[data-question-id]').nth(q - 1).focus();
  let n = 0;
  while (!(await page.evaluate(() => document.activeElement?.matches('[data-help-reason]'))) && n < 20) { await page.keyboard.press('Shift+Tab'); n += 1; }
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  out.tabPath.push({ question: q, shiftTabsToReasons: n, focusAfterClose: await focusInfo(page) });
  await context.close();
}


// 2b. Extra Shift+Tab cases after the FR-027 fix.
out.extra = [];
async function openCloseFromReasons(page) {
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  return focusInfo(page);
}
async function shiftTabToReasons(page) {
  let n = 0;
  while (!(await page.evaluate(() => document.activeElement?.matches('[data-help-reason]'))) && n < 20) { await page.keyboard.press('Shift+Tab'); n += 1; }
  return n;
}
const cases = {
  'Q3 Submit button, Shift+Tab up': async (page) => { await page.locator('[data-submit]').nth(2).focus(); },
  'Q1, Tab forward to Q2 (no typing), Shift+Tab up': async (page) => { await page.locator('input[data-question-id]').nth(0).focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); },
  'Q3, Shift+Tab to Q2 field, type, Shift+Tab up': async (page) => { await page.locator('input[data-question-id]').nth(2).focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab'); await page.keyboard.type('7'); },
  'Q3, click Q2 field, Shift+Tab up': async (page) => { await page.locator('input[data-question-id]').nth(2).focus(); await page.locator('input[data-question-id]').nth(1).click(); },
  'No question yet: Tab from top to reasons': async (page) => { await page.evaluate(() => document.activeElement?.blur()); },
};
for (const [name, setup] of Object.entries(cases)) {
  const { context, page } = await startExam(URL);
  await setup(page);
  const n = name.startsWith('No question') ? 0 : await shiftTabToReasons(page);
  if (name.startsWith('No question')) { let k = 0; while (!(await page.evaluate(() => document.activeElement?.matches('[data-help-reason]'))) && k < 20) { await page.keyboard.press('Tab'); k += 1; } }
  out.extra.push({ case: name, shiftTabs: n, focusAfterClose: await openCloseFromReasons(page) });
  await context.close();
}

// 3. Mouse path: click into question 2, pick a reason with the mouse, click Request help, click Close.
{
  const { context, page } = await startExam(URL);
  await page.locator('input[data-question-id]').nth(1).click();
  await page.selectOption('[data-help-reason]', { index: 1 });
  await page.click('[data-action="open-help"]');
  await page.waitForTimeout(150);
  const afterOpen = await focusInfo(page);
  await page.click('[data-action="close-help"]');
  await page.waitForTimeout(150);
  out.mouse.push({ afterOpen, afterClose: await focusInfo(page) });
  await context.close();
}

// 4. Tab order on the exam page, V2 vs branch (first 12 stops from the top).
for (const [label, url] of [['v2', V2], ['branch', URL]]) {
  const { context, page } = await startExam(url);
  await page.evaluate(() => document.activeElement?.blur());
  const stops = [];
  for (let i = 0; i < 12; i += 1) { await page.keyboard.press('Tab'); stops.push(await focusInfo(page)); }
  out.tabOrder[label] = stops;
  await context.close();
}

// 5. Is the countdown in a live region (would be read every second)?
{
  const { context, page } = await startExam(URL);
  out.timerLiveRegion = await page.evaluate(() => {
    const t = document.querySelector('[data-timer]');
    return Boolean(t.closest('[aria-live],[role="status"],[role="timer"],[role="alert"],[role="log"]'));
  });
  await context.close();
}

await browser.close();
console.log(JSON.stringify(out, null, 2));

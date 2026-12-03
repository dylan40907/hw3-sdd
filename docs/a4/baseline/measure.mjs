// Automated checks for AC-1 (a), AC-2, AC-3 and AC-4 in docs/a4/quality-requirement.md.
// Usage: node measure.mjs [url]   (default: the deployed Prototype V2)
// Uses the Google Chrome installed on this computer. Each try starts in a fresh browser
// context, so the exam starts from the mock data every time.
import { chromium } from 'playwright-core';

const URL = process.argv[2] || 'https://dylan40907.github.io/hw3-sdd/v2/';
const TRIES = 5;
const QUESTIONS = [1, 2, 3];
const MAX_KEYS = 40;
const WAIT_MS = 3000;

// A short description of the element that has focus.
const describeFocus = () => {
  const el = document.activeElement;
  if (!el || el === document.body) return 'BODY';
  const label = el.getAttribute('aria-label') || el.textContent.trim().slice(0, 40);
  const data = [...el.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `${a.name}="${a.value}"`).join(' ');
  return `${el.tagName} ${data} "${label}"`.replace(/\s+/g, ' ').trim();
};

// Text in regions a screen reader announces without focus (role=status/alert/log, aria-live).
const liveText = () => [...document.querySelectorAll('[role="status"],[role="alert"],[role="log"],[aria-live]')]
  .filter((el) => el.getAttribute('aria-live') !== 'off')
  .map((el) => el.textContent.trim()).join(' | ');

async function pressUntil(page, key, selector) {
  for (let n = 1; n <= MAX_KEYS; n += 1) {
    await page.keyboard.press(key);
    if (await page.evaluate((s) => document.activeElement?.matches(s) ?? false, selector)) return n;
  }
  return null; // not reached within MAX_KEYS
}

// Time from now until the page body shows text matching re, or null after WAIT_MS.
async function timeUntilText(page, re, start) {
  try {
    await page.waitForFunction((src) => new RegExp(src, 'i').test(document.body.innerText), re.source, { timeout: WAIT_MS, polling: 20 });
    return Date.now() - start;
  } catch { return null; }
}

async function oneTry(browser, q) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(URL);
  await page.click('[data-action="confirm"]'); // start the exam (setup, not measured)
  await page.waitForSelector('[data-questions]');
  await page.locator('input[data-question-id]').nth(q - 1).focus();

  const r = { question: q };
  // AC-2: key presses from the answer field to the reason choices.
  r.ac2_keysToReasons = await pressUntil(page, 'Shift+Tab', '[data-help-reason]');
  await page.selectOption('[data-help-reason]', { index: 1 });
  r.keysReasonToRequestHelp = await pressUntil(page, 'Tab', '[data-action="open-help"]');

  // AC-1 (a) pause and AC-3.
  let start = Date.now();
  await page.keyboard.press('Enter');
  r.ac1_pauseMsgMs = await timeUntilText(page, /paused/, start);
  await page.waitForTimeout(200);
  r.ac1_pauseLiveRegion = await page.evaluate(liveText);
  r.ac3_focusAfterOpen = await page.evaluate(describeFocus);
  r.keysToClose = (await page.evaluate(() => document.activeElement?.matches('[data-action="close-help"]')))
    ? 0 : await pressUntil(page, 'Tab', '[data-action="close-help"]');

  // AC-1 (a) resume and AC-4.
  start = Date.now();
  await page.keyboard.press('Enter');
  r.ac1_resumeMsgMs = await timeUntilText(page, /running|resumed/, start);
  r.ac1_resumeLiveRegion = await page.evaluate(liveText);
  r.ac4_focusAfterClose = await page.evaluate(describeFocus);
  const target = `input[data-question-id="${await page.evaluate((i) => document.querySelectorAll('input[data-question-id]')[i].dataset.questionId, q - 1)}"]`;
  r.keysBackToQuestion = (await page.evaluate((s) => document.activeElement?.matches(s), target))
    ? 0 : await pressUntil(page, 'Tab', target);

  await context.close();
  return r;
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];
for (const q of QUESTIONS) {
  for (let t = 1; t <= TRIES; t += 1) results.push({ try: t, ...(await oneTry(browser, q)) });
}
await browser.close();

console.log(`URL: ${URL}\nRun at: ${new Date().toISOString()}\n`);
console.table(results);

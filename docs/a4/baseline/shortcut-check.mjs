// AC-2 / AC-4 via the Alt+H shortcut path, 5 tries from each question.
import { chromium } from 'playwright-core';

const URL = process.argv[2];
const focusOf = () => {
  const el = document.activeElement;
  if (!el || el === document.body) return 'BODY';
  return `${el.tagName} ${el.dataset.questionId || el.dataset.action || (el.matches('[data-help-reason]') ? 'help-reason' : '')}`;
};
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const rows = [];
for (const q of [1, 2, 3]) {
  for (let t = 1; t <= 5; t += 1) {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(URL);
    await page.click('[data-action="confirm"]');
    await page.waitForSelector('[data-questions]');
    const field = page.locator('input[data-question-id]').nth(q - 1);
    await field.focus();
    await field.type('42');
    await page.keyboard.press('Alt+KeyH');
    const r = { question: q, try: t, afterShortcut: await page.evaluate(focusOf) };
    await page.selectOption('[data-help-reason]', { index: 1 });
    let n = 0;
    while (n < 10 && !(await page.evaluate(() => document.activeElement?.matches('[data-action="open-help"]')))) { await page.keyboard.press('Tab'); n += 1; }
    r.tabsToRequestHelp = n;
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
    r.afterOpen = await page.evaluate(focusOf);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
    r.afterClose = await page.evaluate(focusOf);
    r.answerKept = await page.locator('input[data-question-id]').nth(q - 1).inputValue();
    rows.push(r);
    await ctx.close();
  }
}
await browser.close();
console.table(rows);

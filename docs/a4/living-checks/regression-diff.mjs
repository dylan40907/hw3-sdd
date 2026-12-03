// Regression check: drives the same end-to-end flow (student, instructor, integrity office) on V2 and on
// the branch with a fixed clock, snapshots the visible text after every step, and prints the differences.
// Usage: node regression-diff.mjs <v2-url> <branch-url>
import { chromium } from 'playwright';

const [V2, BRANCH] = process.argv.slice(2);
const browser = await chromium.launch({ headless: true });

async function run(url) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.clock.install({ time: new Date('2026-12-03T14:00:00-05:00') });
  page.on('dialog', (d) => d.accept());
  await page.goto(url);
  const snaps = [];
  const snap = async (step) => {
    await page.waitForTimeout(50);
    snaps.push({ step, text: await page.evaluate(() => {
      const err = document.querySelector('#error');
      const visible = [...document.querySelectorAll('main > section')].filter((s) => !s.hidden).map((s) => s.innerText).join('\n');
      return `${err && !err.hidden ? `ERROR: ${err.innerText}\n` : ''}${visible}`;
    }) });
  };
  const tick = async (ms) => { await page.clock.runFor(ms); };

  await snap('01 student start page');
  await page.click('[data-action="confirm"]'); await snap('02 exam started');
  await page.fill('input[data-question-id]:nth-of-type(1) >> nth=0', '12');
  await page.locator('[data-submit]').nth(0).click(); await tick(1000); await snap('03 Q1 submitted');
  await page.locator('input[data-question-id]').nth(1).fill('5'); await tick(1000); await snap('04 Q2 typed');
  await page.evaluate(() => window.dispatchEvent(new Event('blur'))); await tick(8000);
  await page.evaluate(() => window.dispatchEvent(new Event('focus'))); await tick(1000); await snap('05 left and came back');
  await page.locator('input[data-question-id]').nth(1).dispatchEvent('paste'); await tick(1000); await snap('06 paste in Q2');
  await page.evaluate(() => window.dispatchEvent(new Event('offline'))); await tick(5000);
  await page.evaluate(() => window.dispatchEvent(new Event('online'))); await tick(1000); await snap('07 offline and online');
  await page.click('[data-action="open-help"]'); await snap('08 help without reason (refused)');
  await page.selectOption('[data-help-reason]', { index: 1 });
  await page.click('[data-action="open-help"]'); await snap('09 help open');
  await tick(30000); await snap('10 help open 30 s later');
  await page.click('[data-action="close-help"]'); await tick(1000); await snap('11 help closed');
  await page.click('[data-action="finish"]'); await tick(1000); await snap('12 finished');

  await page.selectOption('#role', 'instructor'); await tick(500); await snap('13 instructor flag list');
  const mine = page.locator('[data-flag]', { hasText: 'Student A' });
  await mine.first().click(); await snap('14 Student A flag');
  await page.click('[data-action="keep"]'); await snap('15 kept');
  await page.click('[data-action="ask"]'); await snap('16 explanation asked');
  await page.selectOption('#role', 'student'); await tick(500); await snap('17 student sees request');
  await page.locator('[data-explain-text]').first().fill('I tabbed away to check the clock.');
  await page.locator('[data-explain]').first().click(); await tick(500); await snap('18 student explained');
  await page.selectOption('#role', 'instructor'); await tick(500);
  if (!(await page.locator('[data-flag]').count())) await page.click('#instructor-view [data-action="back"]');
  await page.locator('[data-flag]', { hasText: 'Student A' }).first().click(); await snap('19 instructor sees explanation');
  await page.fill('[data-refer-reason]', 'Pasted answer and left the page.');
  await page.click('[data-action="refer"]'); await tick(500); await snap('20 referred');
  await page.selectOption('#role', 'office'); await tick(500); await snap('21 office list');
  await page.locator('[data-doc]').first().click(); await snap('22 referral document');
  await tick(60 * 60 * 1000); await page.selectOption('#role', 'student'); await page.selectOption('#role', 'office');
  if (!(await page.locator('[data-doc]').count())) await page.click('#office-view [data-action="back"]');
  await page.locator('[data-doc]').first().click(); await snap('23 referral document an hour later');
  await context.close();
  return snaps;
}

const a = await run(V2);
const b = await run(BRANCH);
await browser.close();
let same = 0;
for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
  const x = a[i]; const y = b[i];
  if (!x || !y || x.step !== y.step) { console.log(`STEP MISMATCH: ${x?.step} vs ${y?.step}`); continue; }
  if (x.text === y.text) { same += 1; console.log(`SAME  ${x.step}`); continue; }
  const xl = x.text.split('\n'); const yl = y.text.split('\n');
  const onlyV2 = xl.filter((l) => !yl.includes(l)); const onlyBranch = yl.filter((l) => !xl.includes(l));
  console.log(`DIFF  ${x.step}\n   only in V2:     ${JSON.stringify(onlyV2)}\n   only in branch: ${JSON.stringify(onlyBranch)}`);
}
console.log(`\n${same} of ${a.length} steps identical`);
for (const s of b.filter((s) => s.step >= '22')) console.log('=== ' + s.step + '\n' + s.text.slice(0, 900));

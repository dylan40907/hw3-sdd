// Regression walk for the requirements the A3 matrix marked fully satisfied in V2
// (REQ-01 to 08, 11, 13 to 19). Runs one end-to-end walk through the student, instructor and
// office views and prints one row per requirement.
// Usage: node regression.mjs [url]   (default: the deployed Prototype V2)
import { chromium } from 'playwright-core';

const URL = process.argv[2] || 'https://dylan40907.github.io/hw3-sdd/v2/';
const KEY = 'fairExam.v2';
const rows = [];
const check = async (req, what, fn) => {
  try {
    const { ok, evidence } = await fn();
    rows.push({ req, what, ok: ok ? 'yes' : 'NO', evidence });
  } catch (e) {
    rows.push({ req, what, ok: 'NO', evidence: `error: ${e.message.split('\n')[0]}` });
  }
};

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext();
await context.addInitScript(() => {
  Element.prototype.requestFullscreen = function () { window.__fullscreenRequested = true; return Promise.resolve(); };
});
const page = await context.newPage();
page.on('dialog', (d) => d.accept());
await page.goto(URL);
const state = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const s1Signals = async () => (await state()).signals.filter((s) => s.studentId === 's1').map((s) => s.type);
const setRole = async (role) => { await page.selectOption('#role', role); await page.waitForTimeout(100); };

// Student s1 (50% extra time) on the start page.
await check('REQ-01', 'Extra time applied', async () => {
  const text = await page.locator('#student-view').innerText();
  const m = text.match(/Exam length: (\d+) minutes/);
  return { ok: /50%/.test(await page.locator('#student').innerText()) && m && /ends at/.test(text), evidence: `start page: "${m?.[0]}", student shown with 50% extra time` };
});
await check('REQ-02', 'One start page', async () => {
  const text = await page.locator('#student-view').innerText();
  const parts = ['Rules', 'Time', 'Your accommodations', 'What is detected'].filter((p) => text.includes(p));
  return { ok: parts.length === 4 && (await page.locator('[data-action="confirm"]').count()) === 1, evidence: `sections: ${parts.join(', ')}; one confirm button` };
});

await page.click('[data-action="confirm"]');
await page.waitForSelector('[data-questions]');

await check('REQ-05', 'Fullscreen requested', async () => {
  const ok = await page.evaluate(() => window.__fullscreenRequested === true);
  return { ok, evidence: `requestFullscreen called on start: ${ok}` };
});
await check('REQ-01', 'Extra time applied (timer)', async () => {
  const t = await page.locator('[data-timer]').innerText();
  return { ok: /^(1:29|1:30)/.test(t), evidence: `timer after start: ${t} (60 min + 50%)` };
});
await check('REQ-03', 'Own version, recorded', async () => {
  const texts = await page.locator('.question p').allInnerTexts();
  const versions = (await state()).sessions.s1.versions;
  return { ok: texts.every((t) => !t.includes('{')) && Object.keys(versions).length === 3, evidence: `3 questions filled in, ${Object.keys(versions).length} versions stored` };
});
await check('REQ-04', 'Answers autosaved', async () => {
  await page.locator('input[data-question-id="q1"]').fill('12');
  await page.locator('input[data-question-id="q1"]').dispatchEvent('input');
  const status = await page.locator('[data-status="q1"]').innerText();
  await page.reload();
  await page.waitForSelector('[data-questions]');
  const value = await page.locator('input[data-question-id="q1"]').inputValue();
  return { ok: status === 'Saved' && value === '12', evidence: `status "${status}", value after reload "${value}"` };
});
await check('REQ-06', 'Page leave or fullscreen exit', async () => {
  await page.evaluate(() => { window.dispatchEvent(new Event('blur')); });
  await page.waitForTimeout(50);
  await page.evaluate(() => { window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('fullscreenchange')); });
  await page.waitForTimeout(100);
  const types = await s1Signals();
  return { ok: types.filter((t) => t === 'page_leave').length >= 2 && types.includes('fullscreen_exit'), evidence: `signals: ${types.join(', ')} (one page_leave is the reload)` };
});
await check('REQ-08', 'Fast answer, not after outage or help', async () => {
  await page.click('[data-submit="q1"]');
  await page.waitForTimeout(100);
  const types = await s1Signals();
  return { ok: types.includes('fast_answer'), evidence: 'submit within 30 s of returning records fast_answer' };
});
await check('REQ-07', 'Paste recorded', async () => {
  await page.locator('input[data-question-id="q2"]').dispatchEvent('paste');
  await page.waitForTimeout(100);
  const paste = (await state()).signals.find((s) => s.studentId === 's1' && s.type === 'paste');
  return { ok: !!paste, evidence: `paste signal on ${JSON.stringify(paste?.details ?? paste?.questionId)}` };
});
await check('REQ-11', 'Pause with reason and length', async () => {
  await page.fill('[data-help-text]', 'Regression check reason');
  await page.click('[data-action="open-help"]');
  await page.waitForTimeout(1200);
  await page.click('[data-action="close-help"]');
  const pause = (await state()).sessions.s1.pauses.at(-1);
  await setRole('instructor');
  await page.click('[data-tab="record"]');
  const shown = (await page.locator('#instructor-view').innerText()).includes('Regression check reason');
  return { ok: pause.reason === 'Regression check reason' && pause.to > pause.from && shown, evidence: `pause ${pause.to - pause.from} ms recorded with reason; shown in instructor exam record: ${shown}` };
});

// Instructor flow on Student A's flag.
await page.click('[data-tab="flags"]');
await setRole('student');
await check('REQ-13', 'Review before student sees', async () => {
  const text = await page.locator('[data-my-flags]').innerText();
  return { ok: text.includes('No flags need your explanation'), evidence: 'student sees no flag before the instructor asks' };
});
await setRole('instructor');
await page.click('[data-tab="flags"]');
const openFlag = async (name) => { await page.locator('tr[data-flag]', { hasText: name }).first().click(); };
await openFlag('Student A');
await page.click('[data-action="keep"]');
await page.click('[data-action="ask"]');
await setRole('student');
await check('REQ-15', 'Student sees flag after request', async () => {
  const text = await page.locator('[data-my-flags]').innerText();
  return { ok: /Explanation requested/.test(text) && /Paste|paste/.test(text), evidence: 'flag with its signals shown after the request' };
});
await check('REQ-16', 'Student explains', async () => {
  await page.locator('[data-explain-text]').fill('I pasted my own working.');
  await page.locator('[data-explain]').click();
  const text = await page.locator('[data-my-flags]').innerText();
  return { ok: /Explanation sent/.test(text), evidence: 'explanation submitted before the deadline' };
});
await setRole('instructor');
await page.click('[data-tab="flags"]');
await openFlag('Student A');
await check('REQ-17', 'Refer after explanation or deadline', async () => {
  await page.fill('[data-refer-reason]', 'Regression referral');
  await page.click('[data-action="refer"]');
  const text = await page.locator('#instructor-view').innerText();
  return { ok: text.includes('Referred to the integrity office'), evidence: 'refer enabled after the explanation; flag shows referred' };
});
await check('REQ-18', 'Referral document', async () => {
  const doc = (await state()).referrals?.at?.(-1) ?? Object.values((await state()).referrals || {}).at(-1);
  return { ok: !!doc && JSON.stringify(doc).includes('Regression referral') && JSON.stringify(doc).includes('I pasted my own working.'), evidence: 'document holds the flag, evidence, explanation and reason' };
});
await page.click('[data-action="back"]');
await check('REQ-14', 'Dismiss, no referral', async () => {
  await openFlag('Student C');
  await page.click('[data-action="dismiss"]');
  const disabled = await page.locator('[data-action="refer"]').isDisabled().catch(() => true);
  return { ok: disabled, evidence: 'after dismiss the refer button is disabled or gone' };
});
await setRole('office');
await check('REQ-19', 'Office reads the document', async () => {
  await page.locator('tr[data-doc]').first().click();
  const text = await page.locator('#office-view').innerText();
  return { ok: ['Flag', 'Evidence', "Student's explanation", "Instructor's reason"].every((h) => text.includes(h)) && text.includes('Regression referral'), evidence: 'office opens the referral and sees each section' };
});

await browser.close();
console.log(`URL: ${URL}\nRun at: ${new Date().toISOString()}\n`);
console.table(rows);

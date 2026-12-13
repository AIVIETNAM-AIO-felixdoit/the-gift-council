import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const baseURL = process.env.COUNCIL_URL || 'http://127.0.0.1:5173/';
const chrome = process.env.COUNCIL_CHROME || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const capture = process.argv.includes('--capture');
const record = process.argv.includes('--record');
const browser = await chromium.launch({ executablePath: chrome, headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 960 },
  deviceScaleFactor: 1,
  reducedMotion: record ? 'no-preference' : 'reduce',
  ...(record ? { recordVideo: { dir: 'video/work/recordings', size: { width: 1440, height: 960 } } } : {}),
});
let video;
const shots = 'submission';
const timings = {};
const started = Date.now();
const mark = (name) => { timings[name] = (Date.now() - started) / 1000; };

try {
  await mkdir(shots, { recursive: true });
  const page = await context.newPage();
  video = page.video();
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text()); });
  await page.goto(baseURL, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.locator('.hero').waitFor();
  await page.mouse.move(1000, 260);
  if (capture) await page.screenshot({ path: `${shots}/01-workshop.png` });
  mark('workshop');
  if (record) await page.waitForTimeout(1100);
  await page.getByRole('link', { name: 'Write a gift letter' }).click();
  await page.waitForTimeout(record ? 950 : 50);
  mark('letter');
  await page.getByRole('button', { name: 'The weekend hiker' }).click();
  await page.locator('#nickname').click();
  await page.locator('#nickname').fill('');
  await page.locator('#nickname').pressSequentially('Nora', { delay: record ? 120 : 0 });
  assert.equal(await page.locator('#budget').inputValue(), '40');
  await page.mouse.move(1055, 320);
  if (capture) await page.screenshot({ path: `${shots}/02-gift-letter.png` });
  if (record) await page.waitForTimeout(750);
  await page.getByRole('button', { name: 'Send to the Council' }).click();
  mark('send');
  try {
    await page.getByText('AI matched three gifts.', { exact: false }).waitFor({ timeout: 45000 });
  } catch (error) {
    console.error(problems);
    throw error;
  }
  mark('matched');
  assert.equal(await page.locator('.elf.has-pick').count(), 3);
  assert.equal(await page.locator('.rebuttals li').count(), 3);
  const firstNames = await page.locator('.gift-name strong').allTextContents();
  assert.equal(new Set(firstNames).size, 3);
  assert(firstNames.includes('Insulated trail mug'), firstNames.join(', '));
  if (capture) await page.screenshot({ path: `${shots}/03-elf-debate.png` });
  if (record) await page.waitForTimeout(950);
  await page.locator('.sealed').scrollIntoViewIfNeeded();
  if (capture) await page.screenshot({ path: `${shots}/04-sealed-verdict.png` });
  if (record) await page.waitForTimeout(850);
  mark('verdict');
  await page.getByRole('button', { name: 'Break the seal' }).click();
  await page.locator('#opened-letter').waitFor();
  await page.waitForTimeout(record ? 900 : 50);
  assert(firstNames.includes(await page.locator('#opened-letter h2').textContent()));
  assert.match(await page.locator('.verdict-cost span').textContent(), /left in the budget/);
  if (capture) await page.screenshot({ path: `${shots}/05-santas-pick.png` });
  if (record) await page.waitForTimeout(1000);
  mark('save');
  await page.getByRole('button', { name: 'Save this gift' }).click();
  await page.getByRole('button', { name: /Saved gifts/ }).click();
  assert.equal(await page.locator('.saved-item').count(), 1);
  if (capture) await page.screenshot({ path: `${shots}/06-saved-gifts.png` });
  if (record) await page.waitForTimeout(1100);
  mark('saved');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Ask the elves again' }).click();
  await page.getByText('AI matched three gifts.', { exact: false }).waitFor();
  assert.equal(await page.locator('#round-tag').textContent(), 'Round 2');
  assert.notDeepEqual(await page.locator('.gift-name strong').allTextContents(), firstNames);
  mark('rerun');
  await page.reload();
  await page.getByRole('button', { name: /Saved gifts/ }).click();
  assert.equal(await page.locator('.saved-item').count(), 1);
  await page.getByRole('button', { name: /^Remove / }).click();
  assert.equal(await page.locator('.saved-item').count(), 0);
  assert.deepEqual(problems, []);
  console.log(`Live browser model produced: ${firstNames.join(' | ')}`);
  console.log('Checked real AI, three unique gifts, rebuttals, Santa, second round, persistence, and removal.');

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await mobile.goto(baseURL, { waitUntil: 'networkidle' });
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth), 390);
  await mobile.locator('#interests').fill('Tea and books');
  await mobile.locator('#budget').fill('0.01');
  await mobile.getByRole('button', { name: 'Send to the Council' }).click();
  await mobile.getByText('AI matched three gifts.', { exact: false }).waitFor({ timeout: 45000 });
  assert.deepEqual(await mobile.locator('.price').allTextContents(), ['Free', 'Free', 'Free']);
  await mobile.getByRole('button', { name: 'Break the seal' }).click();
  assert.match(await mobile.locator('.verdict-cost').textContent(), /Free/);
  if (capture) await mobile.screenshot({ path: 'video/work/review/mobile.png', fullPage: true });
  console.log('Checked mobile layout and three free suggestions on a one-cent budget.');
} finally {
  await context.close();
  try {
    if (video) {
      await video.saveAs('video/work/app.webm');
      await writeFile('video/work/timings.json', JSON.stringify(timings, null, 2));
    }
  } finally {
    await browser.close();
  }
}

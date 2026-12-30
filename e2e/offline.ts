// Drives the built app in Chrome: node e2e/offline.ts [folder for screenshots]
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium, type BrowserContext, type Page } from 'playwright-core';
import { buildApp } from '../server/src/app.ts';
import { openDb } from '../server/src/db.ts';

const shots = process.argv[2];
const db = await openDb({});
const app = await buildApp(db, { webDir: fileURLToPath(new URL('../web/dist', import.meta.url)) });
const url = await app.listen({ port: 0, host: '127.0.0.1' });
const browser = await chromium.launch({ channel: 'chrome' });
const problems: string[] = [];

const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'allow' as const };
async function open(ctx: BrowserContext) {
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => problems.push(e.message));
  await page.goto(url);
  return page;
}
const shot = async (page: Page, name: string) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
const status = (page: Page, text: string) => page.locator('header').getByText(text).waitFor();
const inDb = async () => (await db.query<{ name: string; capacity: number }>('SELECT name, capacity FROM sheds WHERE NOT deleted ORDER BY name')).rows;
/** Waits until the server has exactly these sheds. */
async function sheds(...names: string[]) {
  let now: string[] = [];
  for (let i = 0; i < 80; i++) {
    now = (await inDb()).map((s) => s.name);
    if (names.length === now.length && names.every((n) => now.includes(n))) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  assert.deepEqual(now.sort(), names.sort());
}
const nav = (page: Page, name: string) => page.getByRole('navigation').getByRole('link', { name }).click();
async function openSheds(page: Page) {
  await nav(page, 'আরও');
  await page.locator('main').getByRole('link', { name: 'শেড' }).first().click();
}
async function addShed(page: Page, name: string, capacity: string) {
  await openSheds(page);
  await page.getByRole('button', { name: 'শেড যোগ করুন' }).click();
  await page.getByLabel('শেডের নাম').fill(name);
  await page.getByLabel('কয়টি গরু রাখা যায়').fill(capacity);
  await page.getByRole('button', { name: 'সেভ করুন' }).click();
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
}
async function rename(page: Page, from: string, to: string) {
  await openSheds(page);
  await page.getByRole('button', { name: from }).click();
  await page.getByLabel('শেডের নাম').fill(to);
  await page.getByRole('button', { name: 'সেভ করুন' }).click();
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
}
async function login(page: Page) {
  await page.getByLabel('মোবাইল নম্বর').fill('01712345678');
  await page.getByLabel('পাসওয়ার্ড', { exact: true }).fill('password1');
  await page.getByRole('button', { name: 'লগ ইন করুন' }).click();
}
const step = (s: string) => console.log('ok', s);

try {
  const ctx1 = await browser.newContext(phone);
  const p1 = await open(ctx1);
  await p1.waitForLoadState('networkidle');
  await shot(p1, '1-login');
  await p1.getByRole('button', { name: 'খামার খুলুন' }).click();
  await p1.getByRole('button', { name: 'খামার খুলুন' }).click();
  await p1.getByText('সঠিক মোবাইল নম্বর দিন').waitFor();
  await p1.getByLabel('খামারের নাম').fill('সবুজ খামার');
  await p1.getByLabel('আপনার নাম').fill('করিম');
  await p1.getByLabel('মোবাইল নম্বর').fill('০১৭১২৩৪৫৬৭৮');
  await p1.getByLabel('পাসওয়ার্ড', { exact: true }).fill('password1');
  await p1.getByRole('button', { name: 'খামার খুলুন' }).click();
  await status(p1, 'সব পাঠানো হয়েছে');
  await shot(p1, '2-home-empty');
  step('register with Bangla digits');

  await addShed(p1, 'উত্তর শেড', '২০');
  await status(p1, 'সব পাঠানো হয়েছে');
  await sheds('উত্তর শেড');
  assert.equal((await inDb())[0].capacity, 20);
  step('online entry is saved');

  await p1.evaluate(() => navigator.serviceWorker.ready);
  await ctx1.setOffline(true);
  await p1.reload();
  await openSheds(p1);
  await p1.getByText('উত্তর শেড').waitFor();
  step('app opens in flight mode with its data');

  await addShed(p1, 'দক্ষিণ শেড', '১৫');
  await rename(p1, 'দক্ষিণ শেড', 'পূর্ব শেড');
  await status(p1, '১টি পাঠানো বাকি');
  await shot(p1, '3-offline');
  await p1.reload();
  await p1.getByText('পূর্ব শেড').waitFor();
  assert.equal((await inDb()).length, 1);
  step('offline entries survive closing the app');

  await ctx1.setOffline(false);
  await status(p1, 'সব পাঠানো হয়েছে');
  await sheds('উত্তর শেড', 'পূর্ব শেড');
  step('PHASE 1 GOAL: offline entry reaches the server after reconnecting');

  const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const p2 = await open(ctx2);
  await p2.waitForLoadState('networkidle');
  await shot(p2, '4-login-desktop');
  await login(p2);
  await status(p2, 'সব পাঠানো হয়েছে');
  await openSheds(p2);
  await p2.getByText('উত্তর শেড').waitFor();
  await p2.waitForLoadState('networkidle');
  await shot(p2, '5-home-desktop');
  step('second device receives the data');

  await ctx1.setOffline(true);
  await rename(p1, 'উত্তর শেড', 'ফোনের নাম');
  await rename(p2, 'উত্তর শেড', 'কম্পিউটারের নাম');
  await sheds('কম্পিউটারের নাম', 'পূর্ব শেড');
  await ctx1.setOffline(false);
  await status(p1, '১টি ঠিক করতে হবে');
  await p1.locator('header').getByText('১টি ঠিক করতে হবে').click();
  await p1.getByText('কম্পিউটারের নাম').waitFor();
  await shot(p1, '6-conflict');
  await p1.getByRole('button', { name: 'এই ফোনেরটা রাখুন' }).click();
  await status(p1, 'সব পাঠানো হয়েছে');
  await sheds('ফোনের নাম', 'পূর্ব শেড');
  step('two devices changed the same shed: owner chooses');

  await ctx1.setOffline(true);
  await addShed(p1, 'নতুন শেড', '');
  await addShed(p2, 'নতুন শেড', '');
  await sheds('ফোনের নাম', 'পূর্ব শেড', 'নতুন শেড');
  await ctx1.setOffline(false);
  await status(p1, '১টি ঠিক করতে হবে');
  await p1.locator('header').getByText('১টি ঠিক করতে হবে').click();
  await p1.getByRole('button', { name: 'বাদ দিন' }).click();
  await status(p1, 'সব পাঠানো হয়েছে');
  await openSheds(p1);
  await p1.getByText('নতুন শেড').first().waitFor();
  assert.equal(await p1.getByText('নতুন শেড').count(), 1);
  step('same name used on two devices: owner chooses');

  await p1.getByRole('button', { name: 'নতুন শেড' }).click();
  await shot(p1, '7-edit');
  await p1.getByRole('button', { name: 'মুছে ফেলুন' }).click();
  await p1.getByRole('button', { name: 'হ্যাঁ, মুছে ফেলুন' }).click();
  await status(p1, 'সব পাঠানো হয়েছে');
  await sheds('ফোনের নাম', 'পূর্ব শেড');
  step('delete');

  await ctx1.setOffline(true);
  await addShed(p1, 'মেয়াদ শেষ', '');
  await db.query('DELETE FROM sessions');
  await ctx1.setOffline(false);
  await p1.getByText('আবার লগ ইন করুন').waitFor();
  await login(p1);
  await status(p1, 'সব পাঠানো হয়েছে');
  await sheds('ফোনের নাম', 'পূর্ব শেড', 'মেয়াদ শেষ');
  await status(p1, 'সব পাঠানো হয়েছে');
  step('entries are kept when the login expires');

  await nav(p1, 'আরও');
  await p1.locator('main').getByRole('link', { name: 'সেটিংস' }).click();
  await p1.getByLabel('১ মণ সমান কত কেজি').fill('৩৭.৩২');
  await p1.getByRole('button', { name: 'সেভ করুন' }).first().click();
  await p1.getByText('সেভ হয়েছে').waitFor();
  await shot(p1, '8-settings');
  await p1.getByRole('button', { name: 'লগ আউট' }).click();
  await p1.getByText('খামারে স্বাগতম').waitFor();
  assert.deepEqual(await p1.evaluate(async () => (await indexedDB.databases()).filter((d) => d.name!.startsWith('farm-'))), []);
  step('settings and logout leave nothing on the phone');

  assert.deepEqual(problems, []);
  console.log('All browser checks passed');
} catch (e) {
  for (const c of browser.contexts()) for (const [i, p] of c.pages().entries()) await shot(p, `fail-${browser.contexts().indexOf(c)}-${i}`);
  console.error(e, problems);
  process.exitCode = 1;
} finally {
  await browser.close();
  await app.close();
  await db.close();
}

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
const inDb = async () => (await db.query<{ data: { tag: string; price: number } }>("SELECT data FROM records WHERE entity = 'cows' AND NOT deleted")).rows.map((r) => r.data);
/** Waits until the server has exactly these cows. */
async function cows(...tags: string[]) {
  let now: string[] = [];
  for (let i = 0; i < 80; i++) {
    now = (await inDb()).map((c) => c.tag);
    if (tags.length === now.length && tags.every((x) => now.includes(x))) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  assert.deepEqual(now.sort(), tags.sort());
}
const nav = (page: Page, name: string) => page.getByRole('navigation').getByRole('link', { name }).click();
const list = (page: Page) => nav(page, 'গরু');
const main = (page: Page) => page.locator('main');
const save = (page: Page) => page.getByRole('button', { name: 'সেভ করুন' }).click();
async function addCow(page: Page, tag: string, price: string) {
  await list(page);
  await main(page).getByRole('link', { name: 'গরু যোগ করুন' }).click();
  await page.getByLabel('ট্যাগ নম্বর', { exact: true }).fill(tag);
  await page.getByLabel('কেনা দাম (টাকা)').fill(price);
  await save(page);
  await main(page).getByRole('button', { name: 'ওজন লিখুন' }).waitFor();
}
async function retag(page: Page, from: string, to: string) {
  await list(page);
  await main(page).getByRole('link', { name: from }).click();
  await main(page).getByRole('link', { name: 'গরুর তথ্য বদলান' }).click();
  await page.getByLabel('ট্যাগ নম্বর', { exact: true }).fill(to);
  await save(page);
  await main(page).getByRole('button', { name: 'ওজন লিখুন' }).waitFor();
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

  await addCow(p1, '১০১', '৮০,০০০');
  await status(p1, 'সব পাঠানো হয়েছে');
  await cows('১০১');
  assert.equal((await inDb())[0].price, 8_000_000);
  step('online entry is saved');

  await p1.evaluate(() => navigator.serviceWorker.ready);
  await ctx1.setOffline(true);
  await p1.reload();
  await list(p1);
  await p1.getByText('১০১').waitFor();
  step('app opens in flight mode with its data');

  await addCow(p1, '১০২', '৮০,০০০');
  await retag(p1, '১০২', '১০৩');
  await status(p1, '১টি পাঠানো বাকি');
  await shot(p1, '3-offline');
  await p1.reload();
  await p1.getByText('১০৩').waitFor();
  assert.equal((await inDb()).length, 1);
  step('offline entries survive closing the app');

  await ctx1.setOffline(false);
  await status(p1, 'সব পাঠানো হয়েছে');
  await cows('১০১', '১০৩');
  step('PHASE 1 GOAL: offline entry reaches the server after reconnecting');

  const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const p2 = await open(ctx2);
  await p2.waitForLoadState('networkidle');
  await shot(p2, '4-login-desktop');
  await login(p2);
  await status(p2, 'সব পাঠানো হয়েছে');
  await list(p2);
  await p2.getByText('১০১').waitFor();
  await p2.waitForLoadState('networkidle');
  await shot(p2, '5-home-desktop');
  step('second device receives the data');

  await ctx1.setOffline(true);
  await retag(p1, '১০১', '২০১');
  await retag(p2, '১০১', '৩০১');
  await cows('৩০১', '১০৩');
  await ctx1.setOffline(false);
  await status(p1, '১টি ঠিক করতে হবে');
  await p1.locator('header').getByText('১টি ঠিক করতে হবে').click();
  await p1.getByText('৩০১').waitFor();
  await shot(p1, '6-conflict');
  await p1.getByRole('button', { name: 'এই ফোনেরটা রাখুন' }).click();
  await status(p1, 'সব পাঠানো হয়েছে');
  await cows('২০১', '১০৩');
  step('two devices changed the same cow: owner chooses');

  await ctx1.setOffline(true);
  await addCow(p1, '৪০১', '৮০,০০০');
  await addCow(p2, '৪০১', '৮০,০০০');
  await cows('২০১', '১০৩', '৪০১');
  await ctx1.setOffline(false);
  await status(p1, '১টি ঠিক করতে হবে');
  await p1.locator('header').getByText('১টি ঠিক করতে হবে').click();
  await p1.getByRole('button', { name: 'বাদ দিন' }).click();
  await status(p1, 'সব পাঠানো হয়েছে');
  await list(p1);
  await main(p1).getByText('৪০১').first().waitFor();
  assert.equal(await main(p1).getByText('৪০১').count(), 1);
  step('same tag used on two devices: owner chooses');

  await main(p1).getByRole('link', { name: '৪০১' }).click();
  await main(p1).getByRole('link', { name: 'গরুর তথ্য বদলান' }).click();
  await shot(p1, '7-edit');
  await p1.getByRole('button', { name: 'মুছে ফেলুন' }).click();
  await p1.getByRole('button', { name: 'হ্যাঁ, মুছে ফেলুন' }).click();
  await status(p1, 'সব পাঠানো হয়েছে');
  await cows('২০১', '১০৩');
  step('delete');

  await ctx1.setOffline(true);
  await addCow(p1, '৫০১', '৮০,০০০');
  await db.query('DELETE FROM sessions');
  await ctx1.setOffline(false);
  await p1.getByText('আবার লগ ইন করুন').waitFor();
  await login(p1);
  await status(p1, 'সব পাঠানো হয়েছে');
  await cows('২০১', '১০৩', '৫০১');
  await status(p1, 'সব পাঠানো হয়েছে');
  step('entries are kept when the login expires');

  await nav(p1, 'সেটিংস');
  await p1.getByLabel('১ মণ সমান কত কেজি').fill('৩৭.৩২');
  await p1.locator('form').getByRole('button', { name: 'সেভ করুন' }).click();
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

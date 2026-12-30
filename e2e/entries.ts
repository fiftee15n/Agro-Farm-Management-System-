// A farmer's first days, entered by hand on a phone: node e2e/entries.ts [folder for screenshots]
// Every amount is checked against sums done on paper.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium, type Locator } from 'playwright-core';
import { buildApp } from '../server/src/app.ts';
import { openDb } from '../server/src/db.ts';
import { addDays, todayDate } from '../shared/calc.ts';
import { t } from '../web/src/bn.ts';

const shots = process.argv[2];
const db = await openDb({});
const app = await buildApp(db, { webDir: fileURLToPath(new URL('../web/dist', import.meta.url)) });
const url = await app.listen({ port: 0, host: '127.0.0.1' });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
page.setDefaultTimeout(6000);
const problems: string[] = [];
page.on('pageerror', (e) => problems.push(e.message));

const main = page.locator('main'), today = todayDate();
const go = async (path: string) => { await page.evaluate((p) => { location.hash = p; }, path); await page.waitForTimeout(80); };
const press = (name: string, where: Locator = page.locator('body')) => where.getByRole('button', { name, exact: true }).first().click();
const type = (label: string, value: string, where: Locator = page.locator('body')) => where.getByLabel(label, { exact: true }).first().fill(value);
const sees = (text: string, where: Locator = main) => where.getByText(text).first().waitFor();
const closed = () => page.getByRole('dialog').waitFor({ state: 'hidden' });
const save = async () => { await press(t.save, page.getByRole('dialog')); await closed(); };
const step = (s: string) => console.log('ok', s);

try {
  await page.goto(url);
  await press('খামার খুলুন');
  await type('খামারের নাম', 'পরীক্ষা খামার');
  await type('আপনার নাম', 'করিম');
  await type('মোবাইল নম্বর', '01712345678');
  await type('পাসওয়ার্ড', 'password1');
  await press('খামার খুলুন');
  await sees(t.home.none);

  await go('/sheds');
  await press(t.shed.add);
  await type(t.shed.name, 'উত্তর শেড');
  await save();

  await go('/stock');
  await press(t.stock.add);
  await type(t.f.name, 'গমের ভুসি');
  await save();
  await press(t.stock.buy);
  await page.getByLabel(t.f.itemId, { exact: true }).selectOption({ label: 'গমের ভুসি' });
  await type(t.f.qty, '১০০');
  await type(t.f.cost, '৪,০০০');
  await type(t.f.date, addDays(today, -10));
  await save();
  await sees('১০০ কেজি');
  step('feed bought: 100 kg for 4,000');

  await go('/cows/new');
  await type(t.f.tag, '১০১');
  await main.getByLabel(t.f.shedId, { exact: true }).selectOption({ label: 'উত্তর শেড' });
  await type(t.f.startDate, addDays(today, -10));
  await type(t.f.startWeight, '২০০');
  await type(t.f.price, '১,০০,০০০');
  await press(t.save, main);
  await main.getByText('২০০ কেজি').first().waitFor();
  const cow = new URL(page.url()).hash.slice(1);
  step('cow bought: 200 kg for 1,00,000');

  await go('/cows/new');
  await type(t.f.tag, '101');
  await type(t.f.price, '50000');
  await press(t.save, main);
  await sees(t.cow.tagTaken);
  step('the same tag is refused, in Bangla or English digits');

  await go('/work/feed');
  await press(t.feed.setPlan);
  await type(t.feed.perCow, '৪');
  await save();
  await press(t.feed.fillMissed);
  await main.getByText(t.feed.fillMissed).waitFor({ state: 'hidden' });
  await press(t.feed.asPlan);
  await sees(t.feed.given);
  await go('/stock');
  await sees('৬৮ কেজি');
  step('fed 4 kg for 8 days: 68 kg left');

  await go('/work/weigh');
  await type(`${t.f.weight} 101`, '২১০').catch(() => type(`${t.f.weight} ১০১`, '২১০'));
  await press(t.weigh.saveN(1), main);
  await go(cow);
  await sees('২১০ কেজি');
  await sees('১,০০০ গ্রাম');
  await sees('৳১,০১,২৮০');
  if (shots) await page.screenshot({ path: `${shots}/entries-cow.png`, fullPage: true });
  step('grew 1,000 g a day, cost is 1,01,280');

  await go(`/check?cow=${cow.split('/')[2]}`);
  await type(t.check.offer, '১১০০০০');
  await sees('৳৮,৭২০');
  if (shots) await page.screenshot({ path: `${shots}/entries-check.png`, fullPage: true });
  await main.getByRole('link', { name: t.check.sell }).click();
  await type(t.f.buyer, 'হাজী সাহেব');
  await type(t.f.got, '৬০০০০');
  await press(t.sale.save, main);
  await sees(t.sale.receipt);
  await sees('৳৮,৭২০');
  await sees('৳৫০,০০০');
  step('sold for 1,10,000: profit 8,720, buyer owes 50,000');

  await go('/money/dues');
  await press(t.money.received, main);
  await type(t.f.amount, '৬০০০০', page.getByRole('dialog'));
  await press(t.save, page.getByRole('dialog'));
  await sees(t.sale.tooMuch, page.getByRole('dialog'));
  await type(t.f.amount, '৫০০০০', page.getByRole('dialog'));
  await save();
  await sees(t.money.noGet);
  step('the rest is received, never more than is owed');

  await go('/staff');
  await press(t.staff.add);
  await type(t.f.name, 'কামাল');
  await type(t.f.pay, '১২০০০');
  await type(t.f.joined, addDays(today, -70));
  await save();
  await main.getByRole('link', { name: /কামাল/ }).click();
  await press(t.staff.advance, main);
  await type(t.f.amount, '২০০০', page.getByRole('dialog'));
  await save();
  await go('/salary');
  await press(t.salary.make, main);
  await type(t.f.advanceCut, '২০০০', page.getByRole('dialog'));
  await sees('৳১০,০০০', page.getByRole('dialog'));
  await type(t.f.payNow, '১০০০০', page.getByRole('dialog'));
  await save();
  await sees(t.salary.paid);
  step('salary 12,000 less 2,000 advance');

  const before = await main.innerText();
  await page.reload();
  await page.locator('main h1').waitFor();
  assert.equal(await main.innerText(), before);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  step('everything is still there after closing the app');

  await go('/settings');
  await press(t.settings.logout, main);
  await sees(t.settings.logoutLocal);
  await press(t.settings.logoutAnyway, main);
  await type('মোবাইল নম্বর', '01712345678');
  await type('পাসওয়ার্ড', 'password1');
  await press('লগ ইন করুন');
  await go('/money/sales');
  await sees('হাজী সাহেব');
  step('logging out does not lose entries that are only on this device');

  assert.deepEqual(problems, []);
  console.log('All entry checks passed');
} catch (e) {
  if (shots) await page.screenshot({ path: `${shots}/fail-entries.png`, fullPage: true });
  console.error(e, problems, page.url());
  process.exitCode = 1;
} finally { await browser.close(); await app.close(); await db.close(); }

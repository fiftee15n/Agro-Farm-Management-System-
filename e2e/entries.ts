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

  await go('/cows/new');
  await type(t.f.tag, '১০১');
  await type(t.cow.buyPrice, '৮০,০০০');
  await type(t.f.startWeight, '১৮০.৫');
  await type(t.f.boughtOn, addDays(today, -100));
  await type(t.f.routine, 'সকালে ভুসি ২ কেজি');
  await press(t.save, main);
  await sees('৳৮০,০০০');
  await sees('১৮০.৫ কেজি');
  await sees('সকালে ভুসি ২ কেজি');
  await sees('কোয়ারেন্টাইন');
  await press(t.cow.toMain, main);
  await sees(t.place.main);
  step('cow bought for 80,000 at 180.5 kg, then moved from quarantine to the main shed');

  await go('/cows/new');
  await type(t.f.tag, '১০১');
  await press(t.save, main);
  await sees(t.cow.tagTaken);
  await type(t.f.tag, '১০২');
  await type(t.cow.buyPrice, '৬০০০০');
  await press(t.save, main);
  await sees('৳৬০,০০০');
  step('a tag cannot be used twice');

  await press(t.medical.add, main);
  await type(t.medical.name, 'ক্ষুরারোগের টিকা', page.getByRole('dialog'));
  await type(t.f.next, addDays(today, 5), page.getByRole('dialog'));
  await page.getByRole('dialog').getByRole('switch').click();
  await save();
  await go('/');
  await sees('৫ দিন পর');
  await sees(t.medical.tags('101, 102'));
  await go('/cows');
  await main.getByRole('link', { name: '১০১' }).click();
  await sees('ক্ষুরারোগের টিকা');
  step('one vaccine entry for all cows, with a reminder');

  await go('/weigh');
  await main.getByLabel(/১০১/).fill('২২০');
  await main.getByLabel(/১০২/).fill('abc');
  await press(t.weigh.saveN(2), main);
  await sees(t.badNumber);
  await main.getByLabel(/১০২/).fill('');
  await press(t.weigh.saveN(1), main);
  await main.getByLabel(/১০১/).waitFor({ state: 'detached' });
  await go('/cows');
  await main.getByRole('link', { name: '১০১' }).click();
  await sees('৩৯.৫ কেজি');
  step('monthly weight: 220 kg, up 39.5 kg');
  if (shots) await page.screenshot({ path: `${shots}/entries-cow.png`, fullPage: true });

  await go('/expenses?new=1');
  await type(t.expense.name, 'গমের ভুসি');
  await type(t.f.qty, '৫০ বস্তা');
  await type(t.f.amount, '৪০,০০০');
  await save();
  await press(t.expense.add, main);
  await press(t.expense.kinds.medical, page.getByRole('dialog'));
  await type(t.expense.name, 'ভ্যাকসিন');
  await type(t.f.amount, '৩০০০');
  await type(t.f.date, addDays(today, 2));
  await press(t.save, page.getByRole('dialog'));
  await sees(t.errors.future, page.getByRole('dialog'));
  await type(t.f.date, today);
  await save();
  await sees('৳৪৩,০০০');
  step('feed 40,000 and medicine 3,000, future dates refused');

  await go('/staff');
  await press(t.staff.add);
  await type(t.f.name, 'কামাল');
  await type(t.f.pay, '১২০০০');
  await save();
  await press(t.staff.pay, main);
  await type(t.f.amount, '৫০০০');
  await save();
  await sees('৳৭,০০০ বাকি');
  await press(t.staff.pay, main);
  assert.equal(await page.getByLabel(t.f.amount, { exact: true }).inputValue(), '৭০০০');
  await save();
  await sees('বেতন দেওয়া হয়েছে');
  step('salary 12,000 paid in two parts');

  await go('/cows');
  await main.getByRole('listitem').filter({ hasText: '১০১' }).getByRole('button', { name: t.booking.add }).click();
  await type(t.booking.name, 'হাজী সাহেব');
  await type(t.booking.price, '১৩৫০০০');
  await type(t.f.advance, '২০০০০');
  await save();
  await sees(t.booking.by('হাজী সাহেব'));
  await go('/cows?show=booked');
  assert.equal(await main.getByRole('listitem').count(), 1);
  await main.getByRole('link', { name: '১০১' }).click();
  await press(t.sale.add, main);
  assert.equal(await page.getByLabel(t.sale.price, { exact: true }).inputValue(), '১৩৫০০০');
  await type(t.sale.weight, '২২৫');
  await save();
  await sees('৳৫৫,০০০');
  await sees('২২৫ কেজি');
  step('booked from the list, then sold for 135,000 at 225 kg');

  await go('/');
  // Cows 1,40,000 + feed 40,000 + medicine 3,000 + salary 12,000 = 1,95,000. Sold 1,35,000.
  for (const x of ['৳১,৯৫,০০০', '৳১,৩৫,০০০', '−৳৬০,০০০', '৳১,৪০,০০০', '৳৪০,০০০', '৳১২,০০০']) await sees(x);
  if (shots) await page.screenshot({ path: `${shots}/entries-home.png`, fullPage: true });
  step('the dashboard from Eid to Eid matches the sums on paper');

  await page.locator('header').getByText(t.sync.synced).waitFor();
  const saved = async () => Object.fromEntries((await db.query<{ entity: string; n: number }>('SELECT entity, count(*)::int AS n FROM records WHERE NOT deleted GROUP BY entity')).rows.map((r) => [r.entity, r.n]));
  assert.deepEqual(await saved(), { cows: 2, weights: 1, medical: 1, expenses: 2, staff: 1, salaries: 2 });
  const other = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
  await other.goto(url);
  await other.getByLabel('মোবাইল নম্বর').fill('01712345678');
  await other.getByLabel('পাসওয়ার্ড', { exact: true }).fill('password1');
  await other.getByRole('button', { name: 'লগ ইন করুন' }).click();
  await other.locator('main').getByText('৳১,৯৫,০০০').waitFor();
  step('everything is on the server and shows on a second device');

  assert.deepEqual(problems, []);
  console.log('All entry checks passed');
} catch (e) {
  if (shots) await page.screenshot({ path: `${shots}/fail-entries.png`, fullPage: true });
  console.error(e, problems, page.url());
  process.exitCode = 1;
} finally { await browser.close(); await app.close(); await db.close(); }

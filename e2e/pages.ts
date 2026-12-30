// Opens every page of the demo farm in Chrome: node e2e/pages.ts [folder for screenshots]
// Fails on a script error, an empty page, or a page wider than the screen.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { buildApp } from '../server/src/app.ts';
import { openDb } from '../server/src/db.ts';

const shots = process.argv[2];
const db = await openDb({});
const app = await buildApp(db, { webDir: fileURLToPath(new URL('../web/dist', import.meta.url)) });
const url = await app.listen({ port: 0, host: '127.0.0.1' });
const browser = await chromium.launch({ channel: 'chrome' });
const problems: string[] = [];
const fixed = ['/', '/cows', '/cows/new', '/work', '/work/feed', '/work/weigh', '/work/milk', '/work/attendance', '/work/tasks', '/health', '/breeding', '/reminders', '/money', '/money/sell', '/money/sales', '/money/dues', '/money/expenses', '/check', '/more', '/sheds', '/batches', '/stock', '/staff', '/salary', '/partners', '/eid', '/reports', '/settings', '/sync', '/nothing-here',
  ...['profit', 'cash', 'growth', 'feed', 'health', 'milk', 'breeding', 'sales', 'salary', 'compare'].map((r) => `/reports/${r}`)];
const sizes = { phone: { width: 390, height: 844 }, desktop: { width: 1440, height: 1000 } };

async function visit(size: keyof typeof sizes) {
  const page = await (await browser.newContext({ viewport: sizes[size], deviceScaleFactor: 1, serviceWorkers: 'block' })).newPage();
  page.setDefaultTimeout(8000);
  let at = '';
  const report = (m: string) => problems.push(`${size} ${at}: ${m}`);
  page.on('pageerror', (e) => report(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('401')) report(m.text()); });
  await page.goto(url);
  await page.getByRole('button', { name: 'নমুনা' }).click();
  await page.locator('main h1').waitFor();
  const links = new Set<string>();
  async function look(path: string) {
    at = path;
    await page.evaluate((p) => { location.hash = p; }, path);
    await page.waitForTimeout(140);
    const r = await page.evaluate(() => ({ text: document.querySelector('main')?.innerText.trim().length ?? 0, wide: document.documentElement.scrollWidth - innerWidth, bad: /undefined|NaN|\[object|null/.exec(document.body.innerText)?.[0], links: [...document.querySelectorAll('main a[href^="#/"]')].map((a) => a.getAttribute('href')!.slice(1)) }));
    if (r.text < 20) report('empty page');
    if (r.wide > 0) report(`${r.wide}px too wide`);
    if (r.bad) report(`shows "${r.bad}"`);
    r.links.forEach((l) => links.add(l));
    if (shots) await page.screenshot({ path: `${shots}/${size}-${path.slice(1).replace(/[/?=&]/g, '_') || 'home'}.png`, fullPage: true });
  }
  for (const p of fixed) await look(p);
  // One or two of each kind of detail page.
  const kinds: [RegExp, number][] = [[/^\/cows\/(?!new)[^/?]+$/, 12], [/^\/batches\/./, 3], [/^\/stock\/./, 3], [/^\/staff\/./, 2], [/^\/partners\/./, 2], [/^\/money\/sales\/./, 3], [/^\/salary\/./, 2]];
  for (const [kind, n] of kinds) {
    const found = [...links].filter((l) => kind.test(l)).slice(0, n);
    for (const p of found) await look(p);
    if (!found.length) report(`no link found for ${kind.source}`);
  }
  const cow = [...links].find((l) => kinds[0][0].test(l))!;
  await look(`${cow}/edit`);
  await look(`${cow}/card`);
}
try {
  await Promise.all([visit('phone'), visit('desktop')]);
  assert.deepEqual(problems, []);
  console.log('Every page opened on phone and desktop');
} catch (e) { console.error(e); process.exitCode = 1; } finally { await browser.close(); await app.close(); await db.close(); }

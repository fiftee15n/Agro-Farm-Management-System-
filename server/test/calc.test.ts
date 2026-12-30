import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, addMonths, calculate, expectedWeight, salaryDraft, tapeWeight, todayDate } from '../../shared/calc.ts';
import { schemas, TABLES, type Book, type Data, type Row, type Table } from '../../shared/model.ts';

let n = 0;
const T = 100; // poisha in a taka
const KG = 1000;
function make(parts: { [K in Table]?: (Partial<Data[K]> & { id?: string })[] }): Book {
  const base: { [K in Table]?: object } = {
    cows: { photo: null, sex: 'male', breed: 'cross', color: 'red', birthDate: null, category: 'fattening', batchId: null, source: 'bought', startDate: '2027-01-01', startWeight: null, price: 0, transport: 0, fee: 0, otherCost: 0, seller: '', sellerPhone: '', market: '', motherId: null, father: '', targetWeight: null, targetDate: null, note: '', places: [{ shedId: 's1', from: '2027-01-01' }], oldTags: [] },
    items: { name: 'Bran', kind: 'feed', unit: 'kg', lowAt: null, expiry: null, parts: [] },
    purchases: { itemId: 'bran', seller: '', phone: '', paid: 0, later: [], method: 'cash', cancelled: false },
    treatments: { problem: 'x', medicine: '', dose: '', days: null, vet: '', itemId: null, itemQty: null, cost: 0, status: 'recovered', nextCheck: null, milkUntil: null, meatUntil: null, note: '' },
    sales: { place: 'farm', buyer: 'B', phone: '', delivery: 0, fee: 0, note: '', cancelled: false },
    payments: { method: 'cash', cancelled: false }, expenses: { category: 'rent', note: '', cancelled: false },
    partners: { name: 'P', phone: '', scope: 'farm', scopeId: null }, weights: { method: 'scale' },
    staff: { name: 'S', phone: '', photo: null, address: '', nid: '', emergency: '', job: '', duties: '', joined: '2027-01-01', payType: 'monthly', active: true },
    advances: { note: '', cancelled: false }, salaries: { deduction: 0, overtime: 0, bonus: 0, advanceCut: 0, paid: [], cancelled: false },
    milkOut: { buyer: '', phone: '', paid: 0, later: [], cancelled: false }, breeding: { method: 'ai', bull: '', person: '', cost: 0, pregnant: false, calfId: null, note: '' },
  };
  return Object.fromEntries(TABLES.map((t) => [t, (parts[t] ?? []).map((r) => {
    const { id = `id${++n}`, ...data } = { ...base[t], ...r } as { id?: string };
    return { ...(schemas[t].parse(data) as object), id, rev: 0, deleted: false };
  })])) as unknown as Book;
}
/** The example in PROJECT_PLAN.md: 200 kg cow, 120 days, sold at 284 kg. */
const example = (over: Parameters<typeof make>[0] = {}) => make({
  cows: [{ id: 'c1', tag: '101', startWeight: 200 * KG, price: 100000 * T, transport: 2000 * T }],
  items: [{ id: 'bran' }],
  purchases: [{ date: '2027-01-01', qty: 2000 * KG, cost: 60000 * T }],
  feedings: Array.from({ length: 120 }, (_, i) => ({ shedId: 's1', date: addDays('2027-01-01', i), lines: [{ itemId: 'bran', qty: 6 * KG }] })),
  treatments: [{ cowId: 'c1', date: '2027-02-01', cost: 1400 * T }],
  expenses: ['01', '02', '03', '04'].map((m) => ({ date: `2027-${m}-05`, amount: 1500 * T })),
  sales: [{ id: 'sale', date: '2027-05-01', cows: [{ cowId: 'c1', weight: 284 * KG, price: 284 * 550 * T }] }],
  ...over,
});
const near = (a: number | null, b: number) => assert.ok(a !== null && Math.abs(a - b) < 1, `${a} is not ${b}`);

test('the example in the plan gives exactly the same result', () => {
  const [c] = calculate(example(), '2027-05-02').cows;
  assert.equal(c.days, 120);
  near(c.cost.feed, 21600 * T);
  near(c.cost.shared, 6000 * T);
  near(c.total, 131000 * T);
  near(c.profit, 25200 * T);
  assert.equal(c.dailyGain, 700);
  assert.equal(Math.round(c.breakEven / T / 284), 461);
  assert.equal(Math.round((c.cost.feed + c.cost.health + c.cost.shared) / T / 84), 345);
});

test('buying feed is not a cow cost until it is fed', () => {
  const b = example({ feedings: [], sales: [], expenses: [], treatments: [] });
  const r = calculate(b, '2027-02-01');
  near(r.cows[0].total, 102000 * T);
  assert.equal(r.stock[0].qty, 2000 * KG);
});

test('a cancelled sale brings the cow back', () => {
  const b = example();
  b.sales[0].cancelled = true;
  const r = calculate(b, '2027-05-02');
  assert.equal(r.cows[0].status, 'active');
  assert.equal(r.sales.length, 0);
});

test('a partner gets the share of the final profit', () => {
  const b = example({ partners: [{ id: 'p', percent: 40 }], partnerMoney: [{ partnerId: 'p', kind: 'profit', date: '2027-05-02', amount: 80 * T, cancelled: false }] });
  const [p] = calculate(b, '2027-05-02').partners;
  near(p.share, 10080 * T);
  near(p.due, 10000 * T);
});

test('feed is divided between cows that were in the shed that day', () => {
  const b = make({
    cows: [
      { id: 'a', tag: '1', places: [{ shedId: 's1', from: '2027-01-01' }, { shedId: 's2', from: '2027-01-02' }] },
      { id: 'b', tag: '2' },
      { id: 'c', tag: '3', startDate: '2027-01-02', places: [{ shedId: 's1', from: '2027-01-02' }] },
    ],
    items: [{ id: 'bran' }], purchases: [{ date: '2027-01-01', qty: 100 * KG, cost: 100 * T }],
    feedings: [1, 2].map((d) => ({ shedId: 's1', date: `2027-01-0${d}`, lines: [{ itemId: 'bran', qty: 10 * KG }] })),
  });
  assert.deepEqual(calculate(b, '2027-01-03').cows.map((c) => Math.round(c.cost.feed / T)), [5, 10, 5]);
});

test('feed price is the average of the stock on hand, and mixes use their parts', () => {
  const b = make({
    cows: [{ id: 'a', tag: '1' }],
    items: [{ id: 'bran' }, { id: 'cake' }, { id: 'mix', kind: 'mix', parts: [{ itemId: 'bran', qty: 3 * KG }, { itemId: 'cake', qty: 1 * KG }] }],
    purchases: [{ date: '2027-01-01', qty: 100 * KG, cost: 2000 * T }, { date: '2027-01-02', qty: 100 * KG, cost: 4000 * T }, { itemId: 'cake', date: '2027-01-01', qty: 100 * KG, cost: 6000 * T }],
    feedings: [{ shedId: 's1', date: '2027-01-03', lines: [{ itemId: 'mix', qty: 40 * KG }] }],
  });
  const r = calculate(b, '2027-01-03');
  near(r.cows[0].cost.feed, (30 * 30 + 10 * 60) * T);
  assert.deepEqual(r.stock.map((s) => s.qty / KG), [170, 90]);
});

test('milk income goes to cows by how much each gave', () => {
  const b = make({
    cows: [{ id: 'a', tag: '1', category: 'milking' }, { id: 'b', tag: '2', category: 'milking' }],
    milk: [{ date: '2027-01-02', cows: { a: { am: 4000, pm: 2000 }, b: { am: 2000, pm: 1000 } } }],
    milkOut: [{ date: '2027-01-02', use: 'sold', qty: 9000, rate: 70 * T }],
  });
  const r = calculate(b, '2027-01-03');
  assert.deepEqual(r.cows.map((c) => c.milkIncome / T), [420, 210]);
  assert.equal(r.receivable[0].due, 630 * T);
});

test('a medicine waiting period is shown until its last day', () => {
  const b = make({ cows: [{ id: 'a', tag: '1' }], treatments: [{ cowId: 'a', date: '2027-01-01', meatUntil: '2027-01-10' }] });
  assert.equal(calculate(b, '2027-01-10').cows[0].meatUntil, '2027-01-10');
  assert.equal(calculate(b, '2027-01-11').cows[0].meatUntil, null);
});

test('service, pregnancy and calving move the cow through its cycle', () => {
  const ev = (kind: Data['breeding']['kind'], date: string, pregnant = false) => ({ cowId: 'a', kind, date, pregnant });
  const at = (...e: ReturnType<typeof ev>[]) => calculate(make({ cows: [{ id: 'a', tag: '1', category: 'milking', sex: 'female' }], breeding: e }), '2027-03-01');
  assert.equal(at(ev('service', '2027-01-10')).cows[0].repro.state, 'served');
  assert.ok(at(ev('service', '2027-01-10')).reminders.some((r) => r.kind === 'pregnancy' && r.date === '2027-02-24'));
  const p = at(ev('service', '2027-01-10'), ev('check', '2027-02-25', true)).cows[0].repro;
  assert.deepEqual([p.state, p.due], ['pregnant', '2027-10-20']);
  assert.equal(at(ev('service', '2026-05-01'), ev('check', '2026-07-01', true), ev('calving', '2027-02-08')).cows[0].repro.calvings, 1);
});

test('salary counts absence and advances', () => {
  const b = make({
    staff: [{ id: 'm', pay: 15000 * T }, { id: 'd', payType: 'daily', pay: 500 * T }],
    attendance: [['01', 'present'], ['02', 'absent'], ['03', 'half']].map(([d, m]) => ({ date: `2027-04-${d}`, marks: { m, d: m } as Data['attendance']['marks'] })),
    advances: [{ staffId: 'm', date: '2027-04-02', amount: 3000 * T }],
  });
  const m = salaryDraft(b, b.staff[0] as Row<'staff'>, '2027-04');
  assert.deepEqual([m.base / T, m.deduction / T, m.advance / T], [15000, 750, 3000]);
  assert.equal(salaryDraft(b, b.staff[1] as Row<'staff'>, '2027-04').base / T, 750);
});

test('salary becomes a shared cost in its month', () => {
  const b = make({ cows: [{ id: 'a', tag: '1' }, { id: 'b', tag: '2', startDate: '2027-01-17' }], staff: [{ id: 'm', pay: 1 }], salaries: [{ staffId: 'm', month: '2027-01', base: 4600 * T, advanceCut: 600 * T }] });
  assert.deepEqual(calculate(b, '2027-02-10').cows.map((c) => Math.round(c.cost.shared / T)), [3100, 1500]);
});

test('dates and small helpers', () => {
  assert.equal(addDays('2027-02-28', 1), '2027-03-01');
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(todayDate(new Date('2027-01-01T20:00:00Z')), '2027-01-02');
  assert.equal(Math.round(tapeWeight(60, 50) / 1000), 272);
  const [c] = calculate(example({ sales: [], weights: [{ cowId: 'c1', date: '2027-03-02', weight: 242 * KG }] }), '2027-03-02').cows;
  assert.equal(expectedWeight(c, '2027-05-01', 0), 284 * KG);
});

test('a bill paid later is counted in the month the cash moved', () => {
  const c = calculate(make({ cows: [{ id: 'a', tag: '1', startDate: '2027-01-01' }], milkOut: [{ date: '2027-01-30', use: 'sold', qty: 10_000, rate: 70 * T, buyer: 'x', paid: 100 * T, later: [{ date: '2027-02-05', amount: 400 * T }] }] }), '2027-02-10');
  assert.deepEqual([c.month('2027-01').in / T, c.month('2027-02').in / T, c.receivable[0].due / T], [100, 400, 200]);
});

test('selling today gives the profit that was shown before the sale', () => {
  const day = '2027-01-20', base = {
    sheds: [{ id: 's', name: 's', capacity: null, note: '' }], cows: [{ id: 'a', tag: '1', startDate: '2027-01-10', price: 100_000 * T, places: [{ shedId: 's', from: '2027-01-10' }] }, { id: 'b', tag: '2', startDate: '2027-01-10' }],
    items: [{ id: 'bran' }], purchases: [{ date: '2027-01-10', qty: 100 * KG, cost: 4000 * T }], feedings: [{ shedId: 's', date: day, lines: [{ itemId: 'bran', qty: 4 * KG }] }],
    expenses: [{ date: '2027-01-15', amount: 2200 * T }],
  } satisfies Parameters<typeof make>[0];
  const shown = 110_000 * T - calculate(make(base), day).cows[0].breakEven;
  assert.equal(shown / T, 110_000 - 100_000 - 160 - 1100);
  assert.equal(calculate(make({ ...base, sales: [{ date: day, buyer: 'x', cows: [{ cowId: 'a', weight: null, price: 110_000 * T }] }] }), day).cows[0].profit, shown);
});

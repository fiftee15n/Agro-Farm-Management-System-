import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculate, moneyIn, paidFor, periods, todayDate } from '../../shared/calc.ts';
import { TABLES, type Book, type Data, type Row, type Table } from '../../shared/model.ts';

const T = 100, KG = 1000;
const row = <X extends Table>(id: string, data: Data[X]): Row<X> => ({ id, rev: 1, deleted: false, ...data });
const book = (b: Partial<Book>): Book => ({ ...(Object.fromEntries(TABLES.map((t) => [t, []])) as unknown as Book), ...b });
const cow = (id: string, over: Partial<Data['cows']> = {}) => row<'cows'>(id, {
  tag: id, photo: null, breed: 'deshi', sex: 'male', boughtOn: '2027-01-10', price: 80_000 * T, startWeight: 180 * KG, seller: '', place: 'main', placeSince: '2027-01-10', routine: '', note: '', booking: null, sale: null, death: null, ...over,
});
const sale = (date: string, price: number, weight: number | null = null) => ({ date, price: price * T, weight, buyer: '', phone: '' });
const expense = (category: Data['expenses']['category'], date: string, amount: number) => row<'expenses'>(category + date, { category, name: 'x', qty: '', date, amount: amount * T, note: '' });

test('the farm day changes at midnight in Bangladesh', () => {
  assert.equal(todayDate(new Date('2027-01-01T17:59:00Z')), '2027-01-01');
  assert.equal(todayDate(new Date('2027-01-01T18:01:00Z')), '2027-01-02');
});

test('the dashboard counts each cow in one place', () => {
  const c = calculate(book({ cows: [cow('1'), cow('2', { place: 'quarantine' }), cow('3', { booking: { name: 'a', phone: '', price: 0, advance: 0, date: '2027-02-01', note: '' } }), cow('4', { sale: sale('2027-02-01', 1) }), cow('5', { place: 'quarantine', death: { date: '2027-02-01', cause: '' } })] }), '2027-02-10');
  assert.deepEqual([c.active, c.main, c.quarantine, c.booked].map((l) => l.length), [3, 2, 1, 1]);
});

test('weights run from buying to sale, in date order', () => {
  const weights = [row<'weights'>('b', { cowId: '1', date: '2027-03-10', weight: 220 * KG }), row<'weights'>('a', { cowId: '1', date: '2027-02-10', weight: 200 * KG })];
  const [c] = calculate(book({ cows: [cow('1', { sale: sale('2027-04-10', 130_000, 245 * KG) })], weights }), '2027-06-01').cows;
  assert.deepEqual(c.weights.map((w) => w.weight / KG), [180, 200, 220, 245]);
  assert.equal(c.gain, 65 * KG);
  assert.equal(c.days, 90);
});

test('a cow is due for weighing once a month', () => {
  const b = book({ cows: [cow('1'), cow('2')], weights: [row<'weights'>('a', { cowId: '1', date: '2027-02-01', weight: 200 * KG })] });
  assert.deepEqual(calculate(b, '2027-01-31').toWeigh, []);
  assert.deepEqual(calculate(b, '2027-02-20').toWeigh.map((c) => c.cow.id), ['2']);
  assert.equal(calculate(b, '2027-03-01').toWeigh.length, 2);
});

test('the next dose is shown until it is given, and not for sold cows', () => {
  const dose = (id: string, cowIds: string[], date: string, next: string | null) => row<'medical'>(id, { cowIds, kind: 'vaccine', name: 'FMD', date, next, note: '' });
  const b = book({ cows: [cow('1'), cow('2'), cow('3', { sale: sale('2027-02-01', 1) })], medical: [dose('a', ['1', '2', '3'], '2027-01-15', '2027-06-15')] });
  assert.deepEqual(calculate(b, '2027-05-31').due, []);
  assert.deepEqual(calculate(b, '2027-06-01').due.map((d) => d.cows.length), [2]);
  b.medical.push(dose('b', ['1'], '2027-06-14', null));
  assert.deepEqual(calculate(b, '2027-06-20').due.map((d) => d.cows.map((c) => c.cow.id)), [['2']]);
});

test('a period runs from the day after one Eid to the next Eid', () => {
  const eids = ['2026-05-28', '2027-05-17'];
  assert.deepEqual(periods(eids, '2026-12-30').map((p) => [p.from, p.to]), [['2026-05-29', '2027-05-17'], [null, '2026-05-28']]);
  // The next Eid is not in the settings yet.
  assert.deepEqual(periods(eids, '2027-05-18').map((p) => [p.from, p.to])[0], ['2027-05-18', null]);
  assert.equal(periods(eids, '2027-05-17')[0].to, '2027-05-17');
});

test('money from one Eid to the next: every kind counted once, on its own day', () => {
  const b = book({
    cows: [cow('1', { sale: sale('2027-05-17', 140_000) }), cow('2'), cow('old', { boughtOn: '2026-05-28', price: 70_000 * T, sale: sale('2026-06-01', 95_000) }), cow('next', { boughtOn: '2027-05-18' })],
    expenses: [expense('feed', '2026-05-28', 999), expense('feed', '2026-05-29', 40_000), expense('feed', '2027-05-17', 10_000), expense('medical', '2027-01-01', 3_000), expense('other', '2027-01-02', 2_000), expense('other', '2027-05-18', 999)],
    salaries: [row<'salaries'>('s1', { staffId: 'k', month: '2026-05', date: '2026-06-01', amount: 12_000 * T, note: '' }), row<'salaries'>('s2', { staffId: 'k', month: '2027-05', date: '2027-06-01', amount: 12_000 * T, note: '' })],
  });
  const m = moneyIn(b, { from: '2026-05-29', to: '2027-05-17' });
  assert.deepEqual(m, {
    bought: 2, sold: 2, cows: 160_000 * T, feed: 50_000 * T, medical: 3_000 * T, salary: 12_000 * T, other: 2_000 * T,
    spent: 227_000 * T, sales: 235_000 * T, left: 8_000 * T,
  });
});

test('part payments of one month are added together', () => {
  const pay = (id: string, month: string, amount: number) => row<'salaries'>(id, { staffId: 'k', month, date: '2027-02-03', amount: amount * T, note: '' });
  assert.equal(paidFor(book({ salaries: [pay('a', '2027-01', 5000), pay('b', '2027-01', 7000), pay('c', '2027-02', 1000)] }), 'k', '2027-01'), 12_000 * T);
});

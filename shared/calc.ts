// Every calculation in the system. It only reads records, so a corrected entry corrects every total.
import { defaultPrefs, type Book, type Row } from './model.ts';

// ---------- dates ----------
const DAY = 86_400_000;
const toDays = (d: string) => Date.parse(`${d}T00:00:00Z`) / DAY;
export const addDays = (d: string, n: number) => new Date((toDays(d) + n) * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => toDays(b) - toDays(a);
/** Today in Bangladesh, whatever the phone's own time zone is. */
export const todayDate = (now = new Date()) => new Date(now.getTime() + 6 * 3_600_000).toISOString().slice(0, 10);
export const monthOf = (d: string) => d.slice(0, 7);
export const addMonths = (m: string, n: number) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)) - 1 + n, 1)).toISOString().slice(0, 7);

const sum = <T>(rows: T[], f: (r: T) => number) => rows.reduce((s, r) => s + f(r), 0);
const byDate = (a: { date: string }, b: { date: string }) => a.date.localeCompare(b.date);

// ---------- cows ----------
export type WeightPoint = { date: string; weight: number; from: 'start' | 'sale' | 'monthly'; row?: Row<'weights'> };
export type CowView = {
  cow: Row<'cows'>;
  status: 'active' | 'sold' | 'dead';
  /** Days on the farm, until it was sold or died. */
  days: number;
  /** Oldest first, starting with the weight when it was bought. */
  weights: WeightPoint[];
  weight: number | null;
  lastWeighed: string | null;
  gain: number | null;
  medical: Row<'medical'>[];
};
export type Due = { name: string; date: string; cows: CowView[] };

export function calculate(book: Book, today: string) {
  const cows = book.cows.map((cow): CowView => {
    const weights: WeightPoint[] = book.weights.filter((w) => w.cowId === cow.id).map((row) => ({ date: row.date, weight: row.weight, from: 'monthly' as const, row })).sort(byDate);
    if (cow.startWeight) weights.unshift({ date: cow.boughtOn, weight: cow.startWeight, from: 'start' });
    if (cow.sale?.weight) weights.push({ date: cow.sale.date, weight: cow.sale.weight, from: 'sale' });
    const last = weights.at(-1), end = cow.sale?.date ?? cow.death?.date ?? today;
    return {
      cow, status: cow.sale ? 'sold' : cow.death ? 'dead' : 'active', days: Math.max(0, daysBetween(cow.boughtOn, end)), weights,
      weight: last?.weight ?? null, lastWeighed: last?.date ?? null, gain: weights.length > 1 ? last!.weight - weights[0].weight : null,
      medical: book.medical.filter((m) => m.cowIds.includes(cow.id)).sort(byDate).reverse(),
    };
  }).sort((a, b) => a.cow.tag.localeCompare(b.cow.tag, 'bn', { numeric: true }));
  const active = cows.filter((c) => c.status === 'active');
  const eids = [...(book.prefs[0] ?? defaultPrefs).eids].sort();

  // The next dose counts only until the same thing is given again.
  const due = new Map<string, Due>();
  for (const c of active) for (const m of c.medical) {
    if (!m.next || daysBetween(today, m.next) > 14 || c.medical.some((x) => x.name === m.name && x.date > m.date)) continue;
    const key = `${m.next} ${m.name}`, d = due.get(key) ?? { name: m.name, date: m.next, cows: [] };
    if (!d.cows.includes(c)) d.cows.push(c);
    due.set(key, d);
  }
  return {
    cows, active, eids, periods: periods(eids, today), cowById: new Map(cows.map((c) => [c.cow.id, c])),
    main: active.filter((c) => c.cow.place === 'main'), quarantine: active.filter((c) => c.cow.place === 'quarantine'),
    booked: active.filter((c) => c.cow.booking),
    /** Every cow is weighed once a month. */
    toWeigh: active.filter((c) => !c.lastWeighed || monthOf(c.lastWeighed) < monthOf(today)),
    due: [...due.values()].sort(byDate),
  };
}
export type Totals = ReturnType<typeof calculate>;

// ---------- money from one Eid to the next ----------
/** Both days are included. null means no limit on that side. */
export type Period = { id: string; from: string | null; to: string | null; after: string | null; until: string | null };
/** Newest first. A period starts the day after one Eid and ends on the next Eid. */
export function periods(eids: string[], today: string): Period[] {
  const out: Period[] = eids.map((eid, i) => ({ id: eid, from: i ? addDays(eids[i - 1], 1) : null, to: eid, after: eids[i - 1] ?? null, until: eid }));
  const last = eids.at(-1)!;
  if (today > last) out.push({ id: 'now', from: addDays(last, 1), to: null, after: last, until: null });
  return out.filter((p) => !p.from || p.from <= today).reverse();
}
export const inPeriod = (p: Pick<Period, 'from' | 'to'>, date: string) => (!p.from || date >= p.from) && (!p.to || date <= p.to);

export function moneyIn(book: Book, p: Pick<Period, 'from' | 'to'>) {
  const bought = book.cows.filter((c) => inPeriod(p, c.boughtOn)), sold = book.cows.filter((c) => c.sale && inPeriod(p, c.sale.date));
  const kind = (k: string) => sum(book.expenses.filter((e) => e.category === k && inPeriod(p, e.date)), (e) => e.amount);
  const cows = sum(bought, (c) => c.price), feed = kind('feed'), medical = kind('medical'), other = kind('other');
  // Salary counts on the day it was paid, not in the month it was for.
  const salary = sum(book.salaries.filter((s) => inPeriod(p, s.date)), (s) => s.amount);
  const spent = cows + feed + medical + salary + other, sales = sum(sold, (c) => c.sale!.price);
  return { bought: bought.length, sold: sold.length, cows, feed, medical, salary, other, spent, sales, left: sales - spent };
}

export const paidFor = (book: Book, staffId: string, month: string) => sum(book.salaries.filter((s) => s.staffId === staffId && s.month === month), (s) => s.amount);

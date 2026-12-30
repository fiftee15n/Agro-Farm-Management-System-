// Every calculation in the system. It only reads records, so a corrected entry corrects every total.
import { defaultPrefs, type Book, type Data, type Row } from './model.ts';

// ---------- dates ----------
const DAY = 86_400_000;
const toDays = (d: string) => Date.parse(`${d}T00:00:00Z`) / DAY;
export const addDays = (d: string, n: number) => new Date((toDays(d) + n) * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => toDays(b) - toDays(a);
/** Today in Bangladesh, whatever the phone's own time zone is. */
export const todayDate = (now = new Date()) => new Date(now.getTime() + 6 * 3_600_000).toISOString().slice(0, 10);
export const monthOf = (d: string) => d.slice(0, 7);
export const daysInMonth = (m: string) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)), 0)).getUTCDate();
export const addMonths = (m: string, n: number) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)) - 1 + n, 1)).toISOString().slice(0, 7);

export type CowStatus = 'active' | 'sold' | 'dead';
export type CowView = {
  cow: Row<'cows'>;
  status: CowStatus;
  endDate: string | null;
  shedId: string | null;
  days: number;
  weights: { date: string; weight: number; method: 'scale' | 'tape' | 'start' }[];
  weight: number | null;
  lastWeighed: string | null;
  gain: number | null;
  /** Grams a day since the first weight, and between the last two weights. */
  dailyGain: number | null;
  recentGain: number | null;
  cost: { buy: number; feed: number; health: number; breeding: number; shared: number };
  total: number;
  feedKg: number;
  milk: number;
  milkIncome: number;
  sale: { sale: Row<'sales'>; price: number; weight: number | null; costs: number } | null;
  profit: number | null;
  /** Lowest total price without a loss. */
  breakEven: number;
  milkUntil: string | null;
  meatUntil: string | null;
  sick: boolean;
  repro: Repro;
};
export type Repro = { state: 'open' | 'served' | 'pregnant'; served: string | null; due: string | null; lastCalving: string | null; lastHeat: string | null; dry: boolean; calvings: number; services: number };
export type Stock = { item: Row<'items'>; qty: number; avg: number; perDay: number; low: boolean };
export type Totals = ReturnType<typeof calculate>;

const live = <T extends { cancelled: boolean }>(rows: T[]) => rows.filter((r) => !r.cancelled);
const byDate = <T extends { date: string }>(rows: T[]) => [...rows].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
const sum = <T>(rows: T[], f: (r: T) => number) => rows.reduce((s, r) => s + f(r), 0);
function groupBy<T>(rows: T[], key: (r: T) => string) {
  const m = new Map<string, T[]>();
  for (const r of rows) { const k = key(r); const g = m.get(k); if (g) g.push(r); else m.set(k, [r]); }
  return m;
}
export const shedOn = (cow: Row<'cows'>, date: string) => {
  let shed: string | null = null;
  for (const p of cow.places) if (p.from <= date) shed = p.shedId;
  return shed;
};
/** Paid that day plus everything paid later. */
export const paidOn = (r: { paid: number; later: { amount: number }[] }) => r.paid + r.later.reduce((s, l) => s + l.amount, 0);
export const salaryNet = (s: Data['salaries']) => s.base - s.deduction + s.overtime + s.bonus - s.advanceCut;
export const milkOf = (m: { am: number; pm: number }) => m.am + m.pm;

export function calculate(book: Book, today: string) {
  const prefs: Data['prefs'] = book.prefs[0] ?? defaultPrefs;
  const sales = live(book.sales);
  const saleOf = new Map(sales.flatMap((s) => s.cows.map((c) => [c.cowId, { sale: s, line: c }] as const)));
  const deathOf = new Map(book.deaths.map((d) => [d.cowId, d]));
  const endOf = (c: Row<'cows'>) => saleOf.get(c.id)?.sale.date ?? deathOf.get(c.id)?.date ?? null;
  /** The day a cow leaves still counts: it ate that morning. */
  const on = (c: Row<'cows'>, date: string) => { const e = endOf(c); return c.startDate <= date && (e === null || date <= e); };

  // ---------- stock and feed price: average price of what was on hand that day ----------
  const items = new Map(book.items.map((i) => [i.id, i]));
  const hand = new Map<string, { qty: number; avg: number }>();
  const buys = live(book.purchases);
  // Feed used before its purchase was written down still needs a price.
  const firstPrice = new Map<string, number>();
  for (const p of byDate(buys)) if (!firstPrice.has(p.itemId)) firstPrice.set(p.itemId, p.cost / p.qty);
  const used30 = new Map<string, number>();
  const since30 = addDays(today, -30);
  const take = (itemId: string, qty: number, date: string): number => {
    const item = items.get(itemId);
    if (!item || !qty) return 0;
    if (item.kind === 'mix') {
      const all = sum(item.parts, (p) => p.qty);
      return all ? sum(item.parts.filter((p) => items.get(p.itemId)?.kind !== 'mix'), (p) => take(p.itemId, (qty * p.qty) / all, date)) : 0;
    }
    const h = hand.get(itemId) ?? { qty: 0, avg: firstPrice.get(itemId) ?? 0 };
    hand.set(itemId, { qty: h.qty - qty, avg: h.avg });
    if (date > since30) used30.set(itemId, (used30.get(itemId) ?? 0) + qty);
    return qty * h.avg;
  };
  const feedCost = new Map<string, number>(), feedQty = new Map<string, number>(), healthCost = new Map<string, number>();
  const add = (m: Map<string, number>, k: string, v: number) => m.set(k, (m.get(k) ?? 0) + v);
  type Event = { date: string; order: number; run: () => void };
  const events: Event[] = [
    ...buys.map((p) => ({ date: p.date, order: 0, run: () => {
      const h = hand.get(p.itemId) ?? { qty: 0, avg: 0 };
      const left = Math.max(0, h.qty);
      hand.set(p.itemId, { qty: h.qty + p.qty, avg: (left * h.avg + p.cost) / (left + p.qty) });
    } })),
    ...book.feedings.map((f) => ({ date: f.date, order: 1, run: () => {
      const cost = sum(f.lines, (l) => take(l.itemId, l.qty, f.date));
      const kg = sum(f.lines, (l) => (items.get(l.itemId)?.unit === 'kg' ? l.qty : 0));
      const cows = book.cows.filter((c) => on(c, f.date) && shedOn(c, f.date) === f.shedId);
      for (const c of cows) { add(feedCost, c.id, cost / cows.length); add(feedQty, c.id, kg / cows.length); }
    } })),
    ...book.treatments.map((t) => ({ date: t.date, order: 1, run: () => add(healthCost, t.cowId, t.cost + (t.itemId && t.itemQty ? take(t.itemId, t.itemQty, t.date) : 0)) })),
  ];
  events.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.order - b.order)).forEach((e) => e.run());
  for (const v of book.vaccinations) for (const c of v.cowIds) add(healthCost, c, v.cost / v.cowIds.length);
  const breedCost = new Map<string, number>();
  for (const b of book.breeding) add(breedCost, b.cowId, b.cost);

  // ---------- shared cost: each month divided by the days every cow was here ----------
  const sharedByMonth = new Map<string, number>();
  for (const e of live(book.expenses)) add(sharedByMonth, monthOf(e.date), e.amount);
  for (const s of live(book.salaries)) add(sharedByMonth, s.month, s.base - s.deduction + s.overtime + s.bonus);
  const daysIn = (c: Row<'cows'>, month: string) => {
    const from = c.startDate > `${month}-01` ? c.startDate : `${month}-01`;
    const monthEnd = addDays(`${addMonths(month, 1)}-01`, 0);
    const end = endOf(c), stop = [end && addDays(end, 1), monthEnd, addDays(today, 1)].filter((d): d is string => !!d).sort()[0];
    return Math.max(0, daysBetween(from, stop));
  };
  const sharedCost = new Map<string, number>();
  for (const [month, cost] of sharedByMonth) {
    const days = book.cows.map((c) => [c.id, daysIn(c, month)] as const);
    const all = sum(days, (d) => d[1]);
    if (all) for (const [cow, d] of days) if (d) add(sharedCost, cow, (cost * d) / all);
  }

  // ---------- milk ----------
  const milkQty = new Map<string, number>(), milkMoney = new Map<string, number>();
  const soldOn = new Map<string, number>();
  for (const m of live(book.milkOut)) if (m.use === 'sold') add(soldOn, m.date, (m.qty / 1000) * m.rate);
  const milkDays = byDate(book.milk).map((d) => {
    const total = sum(Object.values(d.cows), milkOf);
    for (const [cow, m] of Object.entries(d.cows)) {
      add(milkQty, cow, milkOf(m));
      if (total) add(milkMoney, cow, ((soldOn.get(d.date) ?? 0) * milkOf(m)) / total);
    }
    return { date: d.date, am: sum(Object.values(d.cows), (m) => m.am), pm: sum(Object.values(d.cows), (m) => m.pm), total, cows: d.cows };
  });

  // ---------- each cow ----------
  const weightsOf = groupBy(byDate(book.weights), (w) => w.cowId);
  const treatmentsOf = groupBy(book.treatments, (t) => t.cowId);
  const breedingOf = groupBy(byDate(book.breeding), (b) => b.cowId);
  const latest = (dates: (string | null)[]) => dates.filter((d): d is string => !!d && d >= today).sort().at(-1) ?? null;

  const cows = book.cows.map((cow): CowView => {
    const endDate = endOf(cow), sold = saleOf.get(cow.id);
    const weights: CowView['weights'] = (weightsOf.get(cow.id) ?? []).map((w) => ({ date: w.date, weight: w.weight, method: w.method }));
    if (cow.startWeight && weights[0]?.date !== cow.startDate) weights.unshift({ date: cow.startDate, weight: cow.startWeight, method: 'start' });
    if (sold?.line.weight && weights.at(-1)?.date !== sold.sale.date) weights.push({ date: sold.sale.date, weight: sold.line.weight, method: 'scale' });
    const first = weights[0], last = weights.at(-1), prev = weights.at(-2);
    const perDay = (a?: { date: string; weight: number }, b?: { date: string; weight: number }) =>
      a && b && daysBetween(a.date, b.date) > 0 ? (b.weight - a.weight) / daysBetween(a.date, b.date) : null;
    const cost = {
      buy: cow.price + cow.transport + cow.fee + cow.otherCost, feed: feedCost.get(cow.id) ?? 0, health: healthCost.get(cow.id) ?? 0,
      breeding: breedCost.get(cow.id) ?? 0, shared: sharedCost.get(cow.id) ?? 0,
    };
    const total = cost.buy + cost.feed + cost.health + cost.breeding + cost.shared;
    const milkIncome = milkMoney.get(cow.id) ?? 0;
    const saleTotal = sold ? sum(sold.sale.cows, (c) => c.price) : 0;
    const costs = sold ? ((sold.sale.delivery + sold.sale.fee) * (saleTotal ? sold.line.price / saleTotal : 1 / sold.sale.cows.length)) : 0;
    const care = treatmentsOf.get(cow.id) ?? [];
    return {
      cow, status: sold ? 'sold' : deathOf.has(cow.id) ? 'dead' : 'active', endDate, shedId: cow.places.at(-1)?.shedId ?? null,
      days: Math.max(0, daysBetween(cow.startDate, endDate ?? today)), weights, weight: last?.weight ?? null, lastWeighed: last?.date ?? null,
      gain: first && last && weights.length > 1 ? last.weight - first.weight : null, dailyGain: perDay(first, last), recentGain: perDay(prev, last),
      cost, total, feedKg: feedQty.get(cow.id) ?? 0, milk: milkQty.get(cow.id) ?? 0, milkIncome,
      sale: sold ? { sale: sold.sale, price: sold.line.price, weight: sold.line.weight, costs } : null,
      profit: sold ? sold.line.price + milkIncome - costs - total : deathOf.has(cow.id) ? milkIncome - total : null,
      breakEven: Math.max(0, total - milkIncome),
      milkUntil: latest(care.map((t) => t.milkUntil)), meatUntil: latest(care.map((t) => t.meatUntil)), sick: care.some((t) => t.status === 'ongoing'),
      repro: reproOf(breedingOf.get(cow.id) ?? [], prefs),
    };
  });
  const cowById = new Map(cows.map((c) => [c.cow.id, c]));
  const active = cows.filter((c) => c.status === 'active');

  const stock: Stock[] = book.items.filter((i) => i.kind !== 'mix').map((item) => {
    const h = hand.get(item.id) ?? { qty: 0, avg: 0 };
    return { item, ...h, perDay: (used30.get(item.id) ?? 0) / 30, low: item.lowAt !== null && h.qty <= item.lowAt };
  });
  const priceOf = (itemId: string): number => {
    const item = items.get(itemId);
    if (item?.kind === 'mix') { const all = sum(item.parts, (p) => p.qty); return all ? sum(item.parts, (p) => (p.qty / all) * (items.get(p.itemId)?.kind === 'mix' ? 0 : priceOf(p.itemId))) : 0; }
    return hand.get(itemId)?.avg ?? 0;
  };

  // ---------- money ----------
  const paidOf = new Map<string, number>();
  for (const p of live(book.payments)) add(paidOf, p.saleId, p.amount);
  const saleViews = byDate(sales).reverse().map((sale) => {
    const total = sum(sale.cows, (c) => c.price), paid = paidOf.get(sale.id) ?? 0;
    return { sale, total, paid, due: total - paid, profit: sum(sale.cows, (c) => cowById.get(c.cowId)?.profit ?? 0) };
  });
  const milkValue = (m: Data['milkOut']) => Math.round((m.qty / 1000) * m.rate);
  const receivable = [
    ...saleViews.filter((s) => s.due > 0).map((s) => ({ kind: 'sale' as const, id: s.sale.id, who: s.sale.buyer, phone: s.sale.phone, date: s.sale.date, due: s.due })),
    ...live(book.milkOut).filter((m) => m.use === 'sold' && milkValue(m) > paidOn(m)).map((m) => ({ kind: 'milk' as const, id: m.id, who: m.buyer, phone: m.phone, date: m.date, due: milkValue(m) - paidOn(m) })),
  ];
  const payable = [
    ...buys.filter((p) => p.cost > paidOn(p)).map((p) => ({ kind: 'purchase' as const, id: p.id, who: p.seller, phone: p.phone, date: p.date, due: p.cost - paidOn(p) })),
    ...live(book.salaries).filter((s) => salaryNet(s) > sum(s.paid, (p) => p.amount)).map((s) => ({ kind: 'salary' as const, id: s.id, who: book.staff.find((x) => x.id === s.staffId)?.name ?? '', phone: '', date: `${s.month}-28`, due: salaryNet(s) - sum(s.paid, (p) => p.amount) })),
  ];

  type Cash = { date: string; amount: number; kind: string };
  const cashIn: Cash[] = [
    ...live(book.payments).filter((p) => sales.some((s) => s.id === p.saleId)).map((p) => ({ date: p.date, amount: p.amount, kind: 'sale' })),
    ...live(book.milkOut).filter((m) => m.use === 'sold').flatMap((m) => [{ date: m.date, amount: m.paid, kind: 'milk' }, ...m.later.map((l) => ({ ...l, kind: 'milk' }))]),
    ...live(book.incomes).map((i) => ({ date: i.date, amount: i.amount, kind: 'other' })),
    ...live(book.partnerMoney).filter((p) => p.kind === 'invest').map((p) => ({ date: p.date, amount: p.amount, kind: 'partner' })),
  ].filter((c) => c.amount > 0);
  const cashOut: Cash[] = [
    ...book.cows.map((c) => ({ date: c.startDate, amount: c.price + c.transport + c.fee + c.otherCost, kind: 'cow' })),
    ...buys.flatMap((p) => [{ date: p.date, amount: p.paid, kind: 'feed' }, ...p.later.map((l) => ({ ...l, kind: 'feed' }))]),
    ...book.treatments.map((t) => ({ date: t.date, amount: t.cost, kind: 'health' })),
    ...book.vaccinations.map((v) => ({ date: v.date, amount: v.cost, kind: 'health' })),
    ...book.breeding.map((b) => ({ date: b.date, amount: b.cost, kind: 'health' })),
    ...live(book.expenses).map((e) => ({ date: e.date, amount: e.amount, kind: 'expense' })),
    ...sales.map((s) => ({ date: s.date, amount: s.delivery + s.fee, kind: 'expense' })),
    ...live(book.advances).map((a) => ({ date: a.date, amount: a.amount, kind: 'salary' })),
    ...live(book.salaries).flatMap((s) => s.paid.map((p) => ({ date: p.date, amount: p.amount, kind: 'salary' }))),
    ...live(book.partnerMoney).filter((p) => p.kind !== 'invest').map((p) => ({ date: p.date, amount: p.amount, kind: 'partner' })),
  ].filter((c) => c.amount > 0);
  const month = (m: string) => {
    const inM = cashIn.filter((c) => monthOf(c.date) === m), outM = cashOut.filter((c) => monthOf(c.date) === m);
    const ended = cows.filter((c) => c.endDate && monthOf(c.endDate) === m);
    return { month: m, in: sum(inM, (c) => c.amount), out: sum(outM, (c) => c.amount), inBy: tally(inM), outBy: tally(outM), sold: ended.filter((c) => c.status === 'sold'), dead: ended.filter((c) => c.status === 'dead'), profit: sum(ended, (c) => c.profit ?? 0) };
  };

  // ---------- partners ----------
  const partners = book.partners.map((partner) => {
    const mine = cows.filter((c) => partner.scope === 'farm' || (partner.scope === 'batch' ? c.cow.batchId === partner.scopeId : c.cow.id === partner.scopeId));
    const profit = sum(mine, (c) => c.profit ?? 0);
    const money = live(book.partnerMoney).filter((m) => m.partnerId === partner.id);
    const of = (k: string) => sum(money.filter((m) => m.kind === k), (m) => m.amount);
    const share = Math.round((profit * partner.percent) / 100);
    return { partner, cows: mine.length, finished: mine.filter((c) => c.profit !== null).length, profit, share, invested: of('invest'), returned: of('return'), paid: of('profit'), due: share - of('profit') };
  });

  return { today, prefs, cows, active, cowById, stock, priceOf, sales: saleViews, receivable, payable, month, partners, milkDays, milkValue, reminders: reminders(book, active, stock, prefs, today) };
}
function tally(rows: { kind: string; amount: number }[]) {
  const m: Record<string, number> = {};
  for (const r of rows) m[r.kind] = (m[r.kind] ?? 0) + r.amount;
  return m;
}

function reproOf(events: Row<'breeding'>[], prefs: Data['prefs']): Repro {
  const r: Repro = { state: 'open', served: null, due: null, lastCalving: null, lastHeat: null, dry: false, calvings: 0, services: 0 };
  for (const e of events) {
    if (e.kind === 'heat') r.lastHeat = e.date;
    if (e.kind === 'service') { r.state = 'served'; r.served = e.date; r.due = addDays(e.date, prefs.carryDays); r.services++; }
    if (e.kind === 'check') { if (e.pregnant) r.state = 'pregnant'; else { r.state = 'open'; r.due = null; r.served = null; } }
    if (e.kind === 'loss') { r.state = 'open'; r.due = null; r.served = null; r.dry = false; }
    if (e.kind === 'dry') r.dry = true;
    if (e.kind === 'calving') { r.state = 'open'; r.due = null; r.served = null; r.dry = false; r.lastCalving = e.date; r.calvings++; r.services = 0; }
  }
  return r;
}

export type Reminder = { kind: 'vaccine' | 'check' | 'weigh' | 'heat' | 'pregnancy' | 'dry' | 'calving' | 'stock' | 'expiry' | 'feed'; date: string; cowIds: string[]; name: string; refId: string };
/** Everything due within a week, oldest first. */
function reminders(book: Book, active: CowView[], stock: Stock[], prefs: Data['prefs'], today: string): Reminder[] {
  const out: Reminder[] = [], soon = addDays(today, 7), here = new Set(active.map((c) => c.cow.id));
  const push = (kind: Reminder['kind'], date: string, cowIds: string[], name = '', refId = '') => { if (date <= soon) out.push({ kind, date, cowIds, name, refId }); };
  for (const v of book.vaccines) {
    const last = new Map<string, string | null>();
    for (const g of byDate(book.vaccinations.filter((x) => x.vaccineId === v.id))) for (const c of g.cowIds) last.set(c, g.next);
    const due = groupBy([...last].filter(([c, d]) => d && here.has(c)), ([, d]) => d!);
    for (const [date, cows] of due) push('vaccine', date, cows.map(([c]) => c), v.name, v.id);
  }
  for (const t of book.treatments) if (t.status === 'ongoing' && t.nextCheck && here.has(t.cowId)) push('check', t.nextCheck, [t.cowId], t.problem, t.id);
  const late = active.filter((c) => c.cow.category === 'fattening' && daysBetween(c.lastWeighed ?? c.cow.startDate, today) >= prefs.weighEvery);
  if (late.length) push('weigh', today, late.map((c) => c.cow.id));
  for (const c of active) {
    const r = c.repro;
    if (r.state === 'served') { push('heat', addDays(r.served!, prefs.heatDays), daysBetween(r.served!, today) <= prefs.heatDays + 3 ? [c.cow.id] : []); push('pregnancy', addDays(r.served!, prefs.checkDays), [c.cow.id]); }
    if (r.state === 'pregnant') {
      if (!r.dry && c.cow.category === 'milking') push('dry', addDays(r.due!, -prefs.dryDays), [c.cow.id]);
      push('calving', addDays(r.due!, -prefs.calmDays), [c.cow.id], r.due!);
    }
  }
  for (const s of stock) {
    if (s.low) push('stock', today, [], s.item.name, s.item.id);
    if (s.item.expiry && s.qty > 0) push('expiry', s.item.expiry, [], s.item.name, s.item.id);
  }
  const fed = new Set(book.feedings.filter((f) => f.date === today).map((f) => f.shedId));
  const hungry = book.plans.filter((p) => p.lines.length && !fed.has(p.shedId) && active.some((c) => c.shedId === p.shedId));
  if (hungry.length) push('feed', today, [], String(hungry.length));
  return out.filter((r) => r.kind !== 'heat' || r.cowIds.length).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** Expected weight on a date if the cow keeps gaining as it does now. */
export function expectedWeight(c: CowView, date: string, fallbackGain: number) {
  if (c.weight === null) return null;
  return Math.max(0, Math.round(c.weight + (c.dailyGain ?? fallbackGain) * Math.max(0, daysBetween(c.lastWeighed!, date))));
}
/** What the cow will have cost by a date, if the last days' costs continue. */
export function expectedCost(c: CowView, today: string, date: string) {
  const perDay = c.days > 0 ? (c.cost.feed + c.cost.health + c.cost.shared) / c.days : 0;
  return c.breakEven + perDay * Math.max(0, daysBetween(today, date));
}
/** Weight from a tape: chest girth and body length in inches, result in grams. */
export const tapeWeight = (girth: number, length: number) => Math.round((girth * girth * length * 453.592) / 300);

export function salaryDraft(book: Book, staff: Row<'staff'>, month: string) {
  const marks = book.attendance.filter((a) => monthOf(a.date) === month).map((a) => a.marks[staff.id]).filter(Boolean);
  const count = (m: string) => marks.filter((x) => x === m).length;
  const absent = count('absent') + count('half') / 2, worked = count('present') + count('leave') + count('half') / 2;
  const base = staff.payType === 'monthly' ? staff.pay : Math.round(staff.pay * worked);
  const deduction = staff.payType === 'monthly' ? Math.min(base, Math.round((staff.pay / daysInMonth(month)) * absent)) : 0;
  return { base, deduction, absent, worked, advance: advanceLeft(book, staff.id) };
}
export const advanceLeft = (book: Book, staffId: string) =>
  sum(live(book.advances).filter((a) => a.staffId === staffId), (a) => a.amount) - sum(live(book.salaries).filter((s) => s.staffId === staffId), (s) => s.advanceCut);

import { useState } from 'react';
import { daysBetween, expectedCost, expectedWeight, monthOf, milkOf, salaryNet, addMonths } from '../../../shared/calc.ts';
import type { Row } from '../../../shared/model.ts';
import cowImg from '../assets/cow.webp';
import { bnDigits, date, gainText, kg, litre, maund, monthName, num, qty, shortDate, t, taka } from '../bn.ts';
import { toast, useFarm } from '../farm.ts';
import { CowLine, FormDialog } from '../form.tsx';
import { ConfirmButton, Empty, Icon, Page, Panel, Stat } from '../ui.tsx';
import { CowCard, Missing } from './Cows.tsx';
import { MonthPick } from './Money.tsx';

export function usePrefs() {
  const { calc, book, store, me } = useFarm();
  return { prefs: calc.prefs, save: (change: Partial<typeof calc.prefs>) => { const { id: _i, rev: _r, deleted: _d, ...rest } = { id: '', rev: 0, deleted: false, ...calc.prefs }; return store.save('prefs', book.prefs[0]?.id ?? me.farm.id, { ...rest, ...change }); } };
}
export function Eid() {
  const { calc, me, today } = useFarm(), { prefs, save } = usePrefs(), [edit, setEdit] = useState(false);
  const left = daysBetween(today, prefs.eidDate);
  const rows = calc.active.filter((c) => c.cow.category === 'fattening').map((c) => { const w = expectedWeight(c, prefs.eidDate, prefs.targetGain), cost = expectedCost(c, today, prefs.eidDate), gap = w && c.cow.targetWeight ? c.cow.targetWeight - w : null; return { c, w, cost, gap }; }).sort((a, b) => (b.gap ?? -1e9) - (a.gap ?? -1e9));
  const withTarget = rows.filter((r) => r.gap !== null), ok = withTarget.filter((r) => r.gap! <= 0).length;
  return (
    <Page title={t.eid.title} back="/more" actions={<button className="btn-plain" onClick={() => setEdit(true)}><Icon name="calendar" />{t.eid.changeDate}</button>}>
      <div className="mb-5 flex flex-wrap items-end gap-x-10 gap-y-3"><p><span className="text-7xl leading-[1.1] font-semibold">{num(Math.max(0, left))}</span> <span className="text-xl text-stone-600">{t.eid.left}</span></p><p className="text-stone-600">{t.eid.date(date(prefs.eidDate))}<br />{t.eid.moon}</p></div>
      {rows.length ? <>
        <div className="panel mb-4 grid grid-cols-2 gap-5 lg:grid-cols-4"><Stat label={t.eid.onTrack} value={withTarget.length ? t.eid.okCount(ok, withTarget.length) : '—'} /><Stat label={t.eid.total} value={kg(rows.reduce((s, r) => s + (r.w ?? 0), 0))} sub={maund(rows.reduce((s, r) => s + (r.w ?? 0), 0), me.farm.maundKg)} /><Stat label={t.eid.costs} value={taka(rows.reduce((s, r) => s + r.cost, 0))} /><p className="self-center text-sm text-stone-500">{t.eid.help}</p></div>
        <div className="grid gap-4 lg:grid-cols-2">{rows.map(({ c, w, cost, gap }) => <a key={c.cow.id} href={`#/cows/${c.cow.id}`} className="panel p-5! transition-colors hover:bg-stone-50"><div className="flex items-center justify-between gap-3"><CowLine c={c} sub={c.weight ? `${t.today} ${kg(c.weight)}` : t.cow.noWeight} />{gap === null ? <span className="chip-calm">{t.eid.noTarget}</span> : gap <= 0 ? <span className="chip-good">{t.eid.onTrack}</span> : <span className="chip-warn">{t.eid.behind(kg(gap))}</span>}</div><div className="mt-4 grid grid-cols-2 gap-4"><Stat label={t.eid.expect} value={w ? kg(w) : '—'} sub={c.cow.targetWeight ? `${t.weigh.target} ${kg(c.cow.targetWeight)}` : undefined} /><Stat label={t.eid.even} value={taka(cost)} sub={w ? t.cow.perKg(taka((cost / w) * 1000)) : undefined} /></div></a>)}</div>
      </> : <Empty image={cowImg} title={t.eid.none}><a className="btn-main" href="#/cows/new">{t.cow.add}</a></Empty>}
      {edit && <FormDialog title={t.eid.changeDate} onClose={() => setEdit(false)} initial={{ eidDate: prefs.eidDate }} fields={[{ key: 'eidDate', type: 'date', required: true, hint: t.eid.moon }]} onSave={async (v) => { await save({ eidDate: v.eidDate }); toast(t.saved); }} />}
    </Page>
  );
}

function BatchDialog({ row, onClose }: { row?: Row<'batches'>; onClose: () => void }) {
  const { store } = useFarm();
  return <FormDialog title={row?.name ?? t.batch.add} onClose={onClose} initial={row ?? { name: '', targetDate: null, targetWeight: null, note: '' }} fields={[{ key: 'name', label: t.batch.name, placeholder: t.batch.ph, required: true }, { key: 'targetWeight', type: 'kg', blank: true, half: true }, { key: 'targetDate', type: 'date', half: true }, { key: 'note', type: 'area' }]} onSave={async (v) => { await store.save('batches', row?.id ?? null, { name: v.name.slice(0, 100), targetDate: v.targetDate, targetWeight: v.targetWeight, note: v.note }); toast(t.saved); }} />;
}
function useBatch(id: string) {
  const { calc } = useFarm();
  const cows = calc.cows.filter((c) => c.cow.batchId === id), gains = cows.filter((c) => c.dailyGain !== null), ended = cows.filter((c) => c.profit !== null);
  return { cows, sold: cows.filter((c) => c.status === 'sold').length, gain: gains.length ? gains.reduce((s, c) => s + c.dailyGain!, 0) / gains.length : null, cost: cows.reduce((s, c) => s + c.total, 0), profit: ended.length ? ended.reduce((s, c) => s + c.profit!, 0) : null };
}
function BatchCard({ b }: { b: Row<'batches'> }) {
  const x = useBatch(b.id);
  return <a href={`#/batches/${b.id}`} className="panel transition-colors hover:bg-stone-50"><p className="text-xl font-semibold">{b.name}</p><p className="mb-4 text-stone-600">{t.cow.count(x.cows.length)}{x.sold > 0 && `, ${t.batch.soldOf(x.sold, x.cows.length)}`}</p><div className="grid grid-cols-2 gap-4"><Stat label={t.batch.avgGain} value={gainText(x.gain)} />{x.profit !== null ? <Stat label={x.profit < 0 ? t.cow.loss : t.cow.profit} value={taka(Math.abs(x.profit))} tone={x.profit < 0 ? 'bad' : 'good'} /> : <Stat label={t.batch.invested} value={taka(x.cost)} />}</div></a>;
}
export function Batches() {
  const { book } = useFarm(), [add, setAdd] = useState(false);
  return <Page title={t.batch.title} back="/more" actions={book.batches.length > 0 && <button className="btn-main" onClick={() => setAdd(true)}><Icon name="plus" />{t.batch.add}</button>}>{book.batches.length ? <div className="grid gap-4 sm:grid-cols-2">{book.batches.map((b) => <BatchCard key={b.id} b={b} />)}</div> : <Empty image={cowImg} title={t.batch.empty} sub={t.batch.emptySub}><button className="btn-main" onClick={() => setAdd(true)}>{t.batch.add}</button></Empty>}{add && <BatchDialog onClose={() => setAdd(false)} />}</Page>;
}
export function BatchPage({ id }: { id: string }) {
  const { book, store } = useFarm(), x = useBatch(id), [edit, setEdit] = useState(false), b = book.batches.find((y) => y.id === id);
  if (!b) return <Missing />;
  return (
    <Page title={b.name} back="/batches" sub={[b.targetWeight && t.batch.targetFor(kg(b.targetWeight)), b.targetDate && date(b.targetDate)].filter(Boolean).join(', ')} actions={<><button className="btn-plain" onClick={() => setEdit(true)}>{t.edit}</button><a className="btn-main" href={`#/cows/new?batch=${id}`}><Icon name="plus" />{t.cow.add}</a></>}>
      <div className="panel mb-5 grid grid-cols-2 gap-5 lg:grid-cols-4"><Stat label={t.nav.cows} value={t.cow.count(x.cows.length)} sub={x.sold ? t.batch.soldOf(x.sold, x.cows.length) : undefined} /><Stat label={t.batch.avgGain} value={gainText(x.gain)} /><Stat label={t.batch.invested} value={taka(x.cost)} />{x.profit !== null && <Stat label={x.profit < 0 ? t.sale.loss : t.sale.profit} value={taka(Math.abs(x.profit))} tone={x.profit < 0 ? 'bad' : 'good'} />}</div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{x.cows.map((c) => <CowCard key={c.cow.id} c={c} />)}</div>
      {!x.cows.length && <ConfirmButton label={t.delete} sure={t.sureDelete} onConfirm={() => { void store.remove('batches', id); location.hash = '#/batches'; }} />}
      {edit && <BatchDialog row={b} onClose={() => setEdit(false)} />}
    </Page>
  );
}

// ---------- reports ----------
type Cell = string | number | null;
type Report = { head: string[]; rows: Cell[][]; total?: Cell[]; monthly?: boolean; words?: number };
export type ReportName = keyof typeof t.report.names;
export const reportNames = Object.keys(t.report.names) as ReportName[];
function useReport(name: ReportName, month: string): Report {
  const { calc, book, today } = useFarm();
  const inMonth = (d: string) => monthOf(d) === month, item = (id: string) => book.items.find((i) => i.id === id);
  const sum = <T,>(a: T[], f: (x: T) => number) => a.reduce((s, x) => s + f(x), 0);
  if (name === 'profit') { const c = calc.cows.filter((x) => x.profit !== null).sort((a, b) => b.profit! - a.profit!); return { head: [t.f.tag, t.f.breed, t.cow.days, t.costs.buy, t.costs.feed, t.cow.cost, t.cow.soldFor, t.cow.profit], rows: c.map((x) => [bnDigits(x.cow.tag), t.breed[x.cow.breed], t.cow.daysN(x.days), taka(x.cost.buy), taka(x.cost.feed), taka(x.total), x.sale ? taka(x.sale.price) : t.status.dead, taka(x.profit!)]), total: [t.total, '', '', taka(sum(c, (x) => x.cost.buy)), taka(sum(c, (x) => x.cost.feed)), taka(sum(c, (x) => x.total)), taka(sum(c, (x) => x.sale?.price ?? 0)), taka(sum(c, (x) => x.profit!))] }; }
  if (name === 'cash') { const m = Array.from({ length: 12 }, (_, i) => calc.month(addMonths(monthOf(today), -i))).filter((x) => x.in || x.out); return { head: [t.report.month, t.money.in, t.money.out, t.money.left, t.money.soldProfit], rows: m.map((x) => [monthName(x.month), taka(x.in), taka(x.out), taka(x.in - x.out), x.sold.length || x.dead.length ? taka(x.profit) : '—']), total: [t.total, taka(sum(m, (x) => x.in)), taka(sum(m, (x) => x.out)), taka(sum(m, (x) => x.in - x.out)), taka(sum(m, (x) => x.profit))] }; }
  if (name === 'growth') return { head: [t.f.tag, t.f.breed, t.cow.first, t.cow.weight, t.cow.totalGain, t.cow.gain, t.cow.recent, t.costs.perKgGain], rows: calc.active.filter((c) => c.cow.category === 'fattening').sort((a, b) => (b.dailyGain ?? 0) - (a.dailyGain ?? 0)).map((c) => [bnDigits(c.cow.tag), t.breed[c.cow.breed], c.weights[0] ? kg(c.weights[0].weight) : '—', c.weight ? kg(c.weight) : '—', c.gain !== null ? kg(c.gain) : '—', gainText(c.dailyGain), gainText(c.recentGain), c.gain && c.gain > 0 ? taka(((c.cost.feed + c.cost.health + c.cost.shared) / c.gain) * 1000) : '—']) };
  if (name === 'feed') { const used = new Map<string, number>(); for (const f of book.feedings.filter((x) => inMonth(x.date))) for (const l of f.lines) used.set(l.itemId, (used.get(l.itemId) ?? 0) + l.qty); const r = [...used].map(([id, q]) => ({ id, q, cost: q * calc.priceOf(id) })).sort((a, b) => b.cost - a.cost); return { monthly: true, head: [t.f.itemId, t.f.qty, t.feed.cost], rows: r.map((x) => [item(x.id)?.name ?? '', qty(x.q, item(x.id)?.unit ?? 'kg'), taka(x.cost)]), total: [t.total, '', taka(sum(r, (x) => x.cost))] }; }
  if (name === 'health') { const r = [...book.treatments.filter((x) => inMonth(x.date)).map((x) => ({ d: x.date, who: bnDigits(calc.cowById.get(x.cowId)?.cow.tag ?? ''), what: x.problem, more: x.medicine, cost: x.cost })), ...book.vaccinations.filter((x) => inMonth(x.date)).map((x) => ({ d: x.date, who: t.cow.count(x.cowIds.length), what: book.vaccines.find((v) => v.id === x.vaccineId)?.name ?? '', more: '', cost: x.cost }))].sort((a, b) => b.d.localeCompare(a.d)); return { monthly: true, words: 4, head: [t.f.date, t.f.cowId, t.f.problem, t.f.medicine, t.costs.health], rows: r.map((x) => [shortDate(x.d), x.who, x.what, x.more, taka(x.cost)]), total: [t.total, '', '', '', taka(sum(r, (x) => x.cost))] }; }
  if (name === 'milk') { const d = calc.milkDays.filter((x) => inMonth(x.date)).reverse(), out = book.milkOut.filter((m) => !m.cancelled && m.use === 'sold'); return { monthly: true, head: [t.f.date, t.milk.am, t.milk.pm, t.milk.total, t.milk.use.sold, t.milk.income], rows: d.map((x) => { const s = out.filter((m) => m.date === x.date); return [shortDate(x.date), litre(x.am), litre(x.pm), litre(x.total), litre(sum(s, (m) => m.qty)), taka(sum(s, calc.milkValue))]; }), total: [t.total, litre(sum(d, (x) => x.am)), litre(sum(d, (x) => x.pm)), litre(sum(d, (x) => milkOf(x))), litre(sum(out.filter((m) => inMonth(m.date)), (m) => m.qty)), taka(sum(out.filter((m) => inMonth(m.date)), calc.milkValue))] }; }
  if (name === 'breeding') return { words: 6, head: [t.f.tag, t.f.result, t.breeding.kind.service, t.f.next, t.breeding.lastCalving, t.breeding.calvings], rows: calc.active.filter((c) => c.cow.sex === 'female').map((c) => [bnDigits(c.cow.tag), t.breeding.state[c.repro.state], c.repro.served ? date(c.repro.served) : '—', c.repro.due ? date(c.repro.due) : '—', c.repro.lastCalving ? date(c.repro.lastCalving) : '—', t.breeding.times(c.repro.calvings)]) };
  if (name === 'sales') return { words: 3, head: [t.f.date, t.f.buyer, t.nav.cows, t.sale.total, t.sale.paid, t.sale.due, t.cow.profit], rows: calc.sales.map((s) => [date(s.sale.date), s.sale.buyer, s.sale.cows.map((c) => bnDigits(calc.cowById.get(c.cowId)?.cow.tag ?? '')).join(', '), taka(s.total), taka(s.paid), taka(s.due), taka(s.profit)]), total: [t.total, '', '', taka(sum(calc.sales, (s) => s.total)), taka(sum(calc.sales, (s) => s.paid)), taka(sum(calc.sales, (s) => s.due)), taka(sum(calc.sales, (s) => s.profit))] };
  if (name === 'salary') { const r = book.salaries.filter((s) => !s.cancelled && s.month === month), paid = (s: (typeof r)[number]) => sum(s.paid, (p) => p.amount); return { monthly: true, head: [t.f.name, t.salary.base, t.salary.deduction, t.f.advanceCut, t.salary.net, t.salary.paid, t.salary.due], rows: r.map((s) => [book.staff.find((x) => x.id === s.staffId)?.name ?? '', taka(s.base + s.overtime + s.bonus), taka(s.deduction), taka(s.advanceCut), taka(salaryNet(s)), taka(paid(s)), taka(salaryNet(s) - paid(s))]), total: [t.total, taka(sum(r, (s) => s.base + s.overtime + s.bonus)), taka(sum(r, (s) => s.deduction)), taka(sum(r, (s) => s.advanceCut)), taka(sum(r, salaryNet)), taka(sum(r, paid)), taka(sum(r, (s) => salaryNet(s) - paid(s)))] }; }
  const groups = Object.entries(t.breed).map(([k, label]) => ({ label, cows: calc.cows.filter((c) => c.cow.breed === k && c.cow.category === 'fattening') })).filter((g) => g.cows.length);
  return { head: [t.f.breed, t.nav.cows, t.batch.avgGain, t.costs.perKgGain, t.cow.profit], rows: groups.map((g) => { const w = g.cows.filter((c) => c.dailyGain !== null), kgs = sum(g.cows, (c) => Math.max(0, c.gain ?? 0)), e = g.cows.filter((c) => c.profit !== null); return [g.label, t.cow.count(g.cows.length), w.length ? gainText(sum(w, (c) => c.dailyGain!) / w.length) : '—', kgs ? taka((sum(g.cows, (c) => c.cost.feed + c.cost.health + c.cost.shared) / kgs) * 1000) : '—', e.length ? taka(sum(e, (c) => c.profit!) / e.length) : '—']; }) };
}
export function ReportPage({ name }: { name: ReportName }) {
  const { today, me } = useFarm(), [month, setMonth] = useState(monthOf(today)), r = useReport(name, month), side = (i: number) => (i >= (r.words ?? (['cash', 'milk', 'salary', 'feed', 'compare'].includes(name) ? 1 : 2)) ? 'n' : '');
  function save() {
    // A leading = + - @ would run as a formula when the file is opened, so those cells are kept as text.
    const cell = (v: Cell) => { const s = String(v ?? ''); return `"${(/^[=+\-@\t]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
    const text = [r.head, ...r.rows, ...(r.total && r.rows.length ? [r.total] : [])].map((x) => x.map(cell).join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF', text], { type: 'text/csv' })); a.download = `${t.report.names[name]} ${today}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  return (
    <Page title={t.report.names[name]} sub={t.report.subs[name]} back="/reports" actions={<><button className="btn-plain" onClick={save} disabled={!r.rows.length}>{t.excel}</button><button className="btn-main" onClick={() => print()}><Icon name="print" />{t.print}</button></>}>
      {r.monthly && <div className="mb-4"><MonthPick month={month} onChange={setMonth} max={monthOf(today)} /></div>}
      <p className="mb-2 hidden print:block">{me.farm.name}, {r.monthly ? monthName(month) : date(today)}</p>
      <Panel>{r.rows.length ? <div className="-mx-3 overflow-x-auto"><table className="w-full"><thead><tr>{r.head.map((h, i) => <th key={h} className={side(i)}>{h}</th>)}</tr></thead><tbody>{r.rows.map((x, i) => <tr key={i}>{x.map((c, j) => <td key={j} className={`${side(j)} ${j ? '' : 'font-semibold'}`}>{c}</td>)}</tr>)}</tbody>{r.total && <tfoot><tr>{r.total.map((c, j) => <td key={j} className={`border-stone-300 font-semibold ${side(j)}`}>{c}</td>)}</tr></tfoot>}</table></div> : <p className="py-4 text-stone-600">{t.report.empty}</p>}</Panel>
    </Page>
  );
}
export function Reports() {
  return <Page title={t.report.title} back="/more"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{reportNames.map((n) => <a key={n} href={`#/reports/${n}`} className="panel flex items-center justify-between gap-3 p-5! transition-colors hover:bg-stone-50"><span><b className="block text-lg font-semibold">{t.report.names[n]}</b><span className="text-stone-600">{t.report.subs[n]}</span></span><Icon name="arrow" size={18} /></a>)}</div></Page>;
}

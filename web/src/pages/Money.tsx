import { useState } from 'react';
import { addMonths, monthOf, type CowView, type Totals } from '../../../shared/calc.ts';
import { EXPENSES, METHODS, type Data, type Row } from '../../../shared/model.ts';
import moneyImg from '../assets/money.webp';
import staffImg from '../assets/staff.webp';
import { bnDigits, date, kg, maund, monthName, monthShort, num, readNumber, shortDate, t, taka, takaShort } from '../bn.ts';
import { Columns, series } from '../charts.tsx';
import { go, toast, useFarm } from '../farm.ts';
import { CowPicker, CowLine, DateField, FormDialog, Segment } from '../form.tsx';
import { Alert, Bar, ConfirmButton, Empty, Field, Icon, Page, Panel, Rows, Stat, Tag } from '../ui.tsx';
import { options } from './cowForms.tsx';
import { Missing } from './Cows.tsx';
import { ConfirmSmall, LinkRow } from './Work.tsx';

export function MonthPick({ month, onChange, max }: { month: string; onChange: (m: string) => void; max: string }) {
  return <div className="no-print inline-flex items-center rounded-full bg-white"><button className="grid size-12 rotate-180 place-items-center" aria-label={monthName(addMonths(month, -1))} onClick={() => onChange(addMonths(month, -1))}><Icon name="arrow" size={18} /></button><span className="min-w-36 text-center font-semibold" aria-live="polite">{monthName(month)}</span><button className="grid size-12 place-items-center disabled:opacity-30" disabled={month >= max} aria-label={monthName(addMonths(month, 1))} onClick={() => onChange(addMonths(month, 1))}><Icon name="arrow" size={18} /></button></div>;
}
export function CashChart({ calc }: { calc: Totals }) {
  const now = monthOf(calc.today), rows = [5, 4, 3, 2, 1, 0].map((n) => calc.month(addMonths(now, -n)));
  return <Columns label={t.home.cash} names={[t.money.in, t.money.out]} colors={[series[0], series[1]]} format={takaShort} rows={rows.map((m) => ({ label: monthShort(m.month), values: [m.in, m.out] }))} />;
}
function Kinds({ by }: { by: Record<string, number> }) {
  const rows = Object.entries(by).sort((a, b) => b[1] - a[1]), top = rows[0]?.[1] ?? 1;
  return rows.length ? <ul className="grid gap-3">{rows.map(([k, v]) => <li key={k}><div className="mb-1 flex justify-between gap-3"><span className="text-stone-600">{t.money.kinds[k]}</span><b className="font-semibold">{taka(v)}</b></div><Bar value={v / top} /></li>)}</ul> : <p className="text-stone-600">{t.report.empty}</p>;
}

export function Money() {
  const { calc, today } = useFarm();
  const [month, setMonth] = useState(monthOf(today)), [open, setOpen] = useState<'expense' | 'income' | null>(null);
  const m = calc.month(month), left = m.in - m.out, get = calc.receivable.reduce((s, r) => s + r.due, 0), give = calc.payable.reduce((s, r) => s + r.due, 0);
  return (
    <Page title={t.money.title} actions={<><button className="btn-plain" onClick={() => setOpen('income')}>{t.money.income}</button><button className="btn-plain" onClick={() => setOpen('expense')}>{t.money.expense}</button><a className="btn-main" href="#/money/sell">{t.money.sell}</a></>}>
      <div className="mb-4"><MonthPick month={month} onChange={setMonth} max={monthOf(today)} /></div>
      <div className="panel mb-4 grid grid-cols-2 gap-5 lg:grid-cols-4"><Stat label={t.money.in} value={taka(m.in)} /><Stat label={t.money.out} value={taka(m.out)} /><Stat label={left < 0 ? t.money.short : t.money.left} value={taka(Math.abs(left))} tone={left < 0 ? 'bad' : 'good'} /><Stat label={t.money.soldProfit} value={m.sold.length || m.dead.length ? taka(m.profit) : '—'} tone={m.profit < 0 ? 'bad' : undefined} sub={m.sold.length ? t.cow.count(m.sold.length) : undefined} /></div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel title={t.home.cash} sub={t.money.cashHelp}><CashChart calc={calc} /></Panel>
        <div className="panel p-3!"><LinkRow to="/money/dues" icon="card" title={t.money.dues} sub={`${t.money.get} ${taka(get)}, ${t.money.give} ${taka(give)}`} /><LinkRow to="/money/sales" icon="cow" title={t.money.sales} sub={t.cow.count(calc.sales.reduce((s, x) => s + x.sale.cows.length, 0))} /><LinkRow to="/money/expenses" icon="list" title={t.money.expenses} /><LinkRow to="/salary" icon="people" title={t.salary.title} />{calc.prefs.partners && <LinkRow to="/partners" icon="people" title={t.partner.title} />}<LinkRow to="/check" icon="search" title={t.check.title} /></div>
        <Panel title={t.money.where}><Kinds by={m.outBy} /></Panel><Panel title={t.money.from}><Kinds by={m.inBy} /></Panel>
      </div>
      {open && <EntryDialog kind={open} onClose={() => setOpen(null)} />}
    </Page>
  );
}
export function EntryDialog({ kind, onClose }: { kind: 'expense' | 'income'; onClose: () => void }) {
  const { store, today } = useFarm(), out = kind === 'expense';
  return <FormDialog title={out ? t.money.expense : t.money.income} onClose={onClose} initial={{ category: out ? 'electricity' : 'dung', date: today, amount: 0, note: '' }}
    fields={[{ key: 'category', label: t.f.kind, type: 'segment', options: out ? options(EXPENSES, t.money.expenseKinds) : options(['dung', 'other'], t.money.incomeKinds) }, { key: 'amount', type: 'money', required: true, half: true }, { key: 'date', type: 'date', required: true, half: true }, { key: 'note', type: 'area' }]}
    onSave={async (v) => { if (v.date > today) return { date: t.errors.invalid }; const row = { category: v.category, date: v.date, amount: v.amount, note: v.note, cancelled: false }; if (out) await store.save('expenses', null, row as Data['expenses']); else await store.save('incomes', null, row as Data['incomes']); toast(t.saved); }} />;
}
export function Expenses() {
  const { book, today, store } = useFarm();
  const [month, setMonth] = useState(monthOf(today)), [open, setOpen] = useState<'expense' | 'income' | null>(null);
  const list = <T extends 'expenses' | 'incomes'>(table: T, names: Record<string, string>) => {
    const rows = (book[table] as Row<'expenses'>[]).filter((e) => monthOf(e.date) === month).sort((a, b) => b.date.localeCompare(a.date));
    return rows.length ? <><ul className="divide-y divide-stone-100">{rows.map((e) => <li key={e.id} className={`flex items-center justify-between gap-3 py-2 ${e.cancelled ? 'text-stone-500 line-through' : ''}`}><span><b className="font-semibold">{names[e.category]}</b><span className="block text-sm">{shortDate(e.date)}{e.note && `, ${e.note}`}</span></span><span className="flex items-center font-medium">{taka(e.amount)}{!e.cancelled && <ConfirmSmall label={t.cancel} onConfirm={() => void store.patch(table, e as never, { cancelled: true } as never)} />}</span></li>)}</ul><p className="mt-3 flex justify-between border-t border-stone-200 pt-3 font-semibold"><span>{t.total}</span><span>{taka(rows.filter((e) => !e.cancelled).reduce((s, e) => s + e.amount, 0))}</span></p></> : <p className="text-stone-600">{t.report.empty}</p>;
  };
  return <Page title={t.money.expenses} back="/money" actions={<><button className="btn-plain" onClick={() => setOpen('income')}>{t.money.income}</button><button className="btn-main" onClick={() => setOpen('expense')}><Icon name="plus" />{t.money.expense}</button></>}><div className="mb-4"><MonthPick month={month} onChange={setMonth} max={monthOf(today)} /></div><div className="grid items-start gap-4 lg:grid-cols-2"><Panel title={t.money.kinds.expense}>{list('expenses', t.money.expenseKinds)}</Panel><Panel title={t.money.kinds.other}>{list('incomes', t.money.incomeKinds)}</Panel></div>{open && <EntryDialog kind={open} onClose={() => setOpen(null)} />}</Page>;
}

/** What selling at a price would mean for one cow. */
export function outcome(c: CowView, price: number, extra = 0) { return price - extra - c.breakEven; }
const Result = ({ value }: { value: number }) => <span className={value < 0 ? 'chip-bad' : 'chip-good'}>{value < 0 ? t.cow.loss : t.cow.profit} {taka(Math.abs(value))}</span>;

type SellLine = { id: string; weight: string; price: string };
export function Sell({ query }: { query: URLSearchParams }) {
  const { calc, store, today } = useFarm();
  const start = query.get('cow'), first = start ? calc.cowById.get(start) : null;
  const line = (c: CowView, price = ''): SellLine => ({ id: c.cow.id, weight: c.weight ? num(c.weight / 1000) : '', price });
  const [lines, setLines] = useState<SellLine[]>(first?.status === 'active' ? [line(first, query.get('price') ?? '')] : []);
  const [mode, setMode] = useState<'fixed' | 'perKg'>('fixed'), [rate, setRate] = useState(''), [v, setV] = useState({ date: today, place: 'farm', buyer: '', phone: '', delivery: '', fee: '', paid: '', method: 'cash', note: '' }), [bad, setBad] = useState(''), [sure, setSure] = useState(false), [picking, setPicking] = useState(!first), [busy, setBusy] = useState(false);
  const money = (s: string) => Math.round((readNumber(s) ?? 0) * 100), set = (k: keyof typeof v) => (x: string) => setV((o) => ({ ...o, [k]: x }));
  const rows = lines.map((l) => { const c = calc.cowById.get(l.id)!, weight = Math.round((readNumber(l.weight) ?? 0) * 1000); return { l, c, weight, price: mode === 'perKg' ? Math.round((weight / 1000) * money(rate)) : money(l.price) }; });
  const total = rows.reduce((s, r) => s + (r.price || 0), 0), costs = money(v.delivery) + money(v.fee), profit = rows.reduce((s, r) => s + outcome(r.c, r.price || 0), 0) - costs;
  const blocked = rows.filter((r) => r.c.meatUntil && r.c.meatUntil >= v.date);
  async function save() {
    const paid = money(v.paid);
    if (!rows.length) return setBad(t.sale.needCow);
    if (rows.some((r) => !(r.price > 0))) return setBad(t.sale.needPrice);
    if ([paid, costs, ...rows.map((r) => r.weight)].some(Number.isNaN)) return setBad(t.badNumber);
    if (!v.buyer.trim()) return setBad(`${t.f.buyer}: ${t.required}`);
    if (v.date > today || rows.some((r) => r.c.cow.startDate > v.date)) return setBad(`${t.f.date}: ${t.errors.invalid}`);
    if (paid > total) return setBad(`${t.f.got}: ${t.sale.tooMuch}`);
    if (blocked.length && !sure) return setBad(t.sale.anyway);
    setBusy(true);
    const id = await store.save('sales', null, { date: v.date, place: v.place as never, buyer: v.buyer.trim(), phone: v.phone.trim(), cows: rows.map((r) => ({ cowId: r.c.cow.id, weight: r.weight || null, price: r.price })), delivery: money(v.delivery), fee: money(v.fee), note: v.note.trim(), cancelled: false });
    if (paid) await store.save('payments', null, { saleId: id, date: v.date, amount: paid, method: v.method as never, cancelled: false });
    toast(t.saved); go(`/money/sales/${id}`);
  }
  return (
    <Page title={t.sale.title} back="/money">
      <form noValidate className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]" onSubmit={(e) => { e.preventDefault(); if (!busy) void save(); }}>
        <Panel title={t.sale.pick}>
          <div className="mb-4 grid gap-4 sm:grid-cols-2"><Segment label={t.f.method} value={mode} onChange={(x) => setMode(x as never)} options={[['fixed', t.sale.fixed], ['perKg', t.sale.perKg]]} />{mode === 'perKg' && <Field label={t.sale.rate} inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />}</div>
          <ul className="grid gap-3">{rows.map((r, i) => (
            <li key={r.l.id} className="tile"><div className="flex items-center"><CowLine c={r.c} sub={`${t.cow.even} ${taka(r.c.breakEven)}`} /><button type="button" className="grid size-11 place-items-center text-stone-500" aria-label={`${r.c.cow.tag}: ${t.delete}`} onClick={() => setLines(lines.filter((_, j) => j !== i))}><Icon name="close" size={18} /></button></div>
              <div className="mt-3 grid grid-cols-2 gap-3"><Field label={t.f.weight} inputMode="decimal" value={r.l.weight} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, weight: e.target.value } : x)))} />{mode === 'fixed' ? <Field label={t.sale.price} inputMode="decimal" value={r.l.price} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} /> : <Stat label={t.sale.price} value={taka(r.price || 0)} />}</div>
              {r.price > 0 && <p className="mt-3 flex flex-wrap items-center gap-2"><Result value={outcome(r.c, r.price)} />{r.weight > 0 && mode === 'fixed' && <span className="text-sm text-stone-600">{t.cow.perKg(taka((r.price / r.weight) * 1000))}</span>}</p>}
              {r.c.meatUntil && <div className="mt-3"><Alert>{t.cow.noMeat(date(r.c.meatUntil))}</Alert></div>}</li>
          ))}</ul>
          <div className="mt-4">{picking || !rows.length ? <CowPicker label={t.sale.addCow} value={null} cows={calc.active.filter((c) => !lines.some((l) => l.id === c.cow.id))} onChange={(id) => { if (id) { setLines([...lines, line(calc.cowById.get(id)!)]); setPicking(false); } }} /> : <button type="button" className="btn-soft" onClick={() => setPicking(true)}><Icon name="plus" />{t.sale.addCow}</button>}</div>
        </Panel>
        <Panel>
          <div className="mb-5 grid grid-cols-2 gap-4"><Stat label={t.sale.total} value={taka(total)} />{total > 0 && <Stat label={profit < 0 ? t.sale.loss : t.sale.profit} value={taka(Math.abs(profit))} tone={profit < 0 ? 'bad' : 'good'} />}</div>
          <div className="grid gap-4">
            <Segment label={t.f.place} value={v.place} onChange={set('place')} options={options(['farm', 'haat', 'online'], t.sale.place)} />
            <Field label={t.f.buyer} value={v.buyer} maxLength={100} onChange={(e) => set('buyer')(e.target.value)} /><Field label={t.f.phone} type="tel" inputMode="tel" maxLength={20} value={v.phone} onChange={(e) => set('phone')(e.target.value)} />
            <div className="grid grid-cols-2 items-end gap-3"><Field label={t.f.delivery} inputMode="decimal" value={v.delivery} onChange={(e) => set('delivery')(e.target.value)} /><Field label={t.f.sellFee} inputMode="decimal" value={v.fee} onChange={(e) => set('fee')(e.target.value)} /></div>
            <Field label={t.f.got} inputMode="decimal" value={v.paid} onChange={(e) => set('paid')(e.target.value)} hint={total > 0 ? `${t.sale.due} ${taka(Math.max(0, total - (money(v.paid) || 0)))}` : undefined} /><Segment label={t.f.method} value={v.method} onChange={set('method')} options={options(METHODS, t.method)} />
            <DateField label={t.f.date} value={v.date} max={today} onChange={(d) => set('date')(d || today)} />
            {blocked.length > 0 && <label className="flex items-start gap-3 rounded-[12px] bg-brick-100 p-4 font-medium text-brick-700"><input type="checkbox" className="mt-1 size-5 accent-brick-700" checked={sure} onChange={(e) => setSure(e.target.checked)} />{t.sale.sure}</label>}
            {bad && <Alert>{bad}</Alert>}<button className="btn-main" disabled={busy}>{t.sale.save}</button>
          </div>
        </Panel>
      </form>
    </Page>
  );
}
export function Sales() {
  const { calc } = useFarm();
  return (
    <Page title={t.money.sales} back="/money" actions={<a className="btn-main" href="#/money/sell"><Icon name="plus" />{t.money.sell}</a>}>
      {calc.sales.length ? <div className="panel p-3!">{calc.sales.map((s) => <a key={s.sale.id} href={`#/money/sales/${s.sale.id}`} className="row flex-wrap"><span className="min-w-0 flex-1"><b className="font-semibold">{s.sale.buyer}</b><span className="block text-sm text-stone-600">{date(s.sale.date)}, {t.sale.buyerTotal(s.sale.cows.length)}</span></span><span className="text-right"><b className="block font-semibold">{taka(s.total)}</b><span className={s.profit < 0 ? 'chip-bad' : 'chip-good'}>{s.profit < 0 ? t.cow.loss : t.cow.profit} {taka(Math.abs(s.profit))}</span></span>{s.due > 0 && <span className="chip-warn">{t.stock.due(taka(s.due))}</span>}</a>)}</div> : <Empty image={moneyImg} title={t.sale.none}><a className="btn-main" href="#/money/sell">{t.money.sell}</a></Empty>}
    </Page>
  );
}
function PayDialog({ title, due, onPay, onClose }: { title: string; due: number; onPay: (amount: number, date: string, method: Data['payments']['method']) => Promise<unknown>; onClose: () => void }) {
  const { today } = useFarm();
  return <FormDialog title={title} onClose={onClose} initial={{ amount: due, date: today, method: 'cash' }} fields={[{ key: 'amount', type: 'money', required: true, hint: `${t.sale.due} ${taka(due)}` }, { key: 'method', type: 'segment', options: options(METHODS, t.method) }, { key: 'date', type: 'date', required: true }]} onSave={async (v) => { if (v.amount > due) return { amount: t.sale.tooMuch }; if (v.date > today) return { date: t.errors.invalid }; await onPay(v.amount, v.date, v.method); toast(t.saved); }} />;
}
export function SaleReceipt({ id }: { id: string }) {
  const { calc, book, me, store } = useFarm();
  const [pay, setPay] = useState(false);
  const s = calc.sales.find((x) => x.sale.id === id);
  if (!s) return <Missing />;
  const payments = book.payments.filter((p) => p.saleId === id && !p.cancelled).sort((a, b) => a.date.localeCompare(b.date));
  return (
    <Page title={t.sale.receipt} back="/money/sales" actions={<>{s.due > 0 && <button className="btn-plain" onClick={() => setPay(true)}>{t.sale.getPaid}</button>}<button className="btn-main" onClick={() => print()}><Icon name="print" />{t.print}</button></>}>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] print:block">
        <article className="panel">
          <div className="flex flex-wrap justify-between gap-4 border-b border-stone-200 pb-4"><div><p className="text-2xl font-semibold">{me.farm.name}</p><p className="text-stone-600">{me.user.name}</p></div><p className="text-right text-stone-600">{date(s.sale.date)}<br />{t.sale.place[s.sale.place]}</p></div>
          <p className="py-4"><span className="text-stone-600">{t.f.buyer}</span><b className="block text-lg font-semibold">{s.sale.buyer}</b>{bnDigits(s.sale.phone)}</p>
          <div className="-mx-3 overflow-x-auto"><table className="w-full"><thead><tr><th>{t.f.tag}</th><th className="max-sm:hidden print:table-cell">{t.f.breed}</th><th className="n">{t.cow.weight}</th><th className="n">{t.sale.price}</th></tr></thead><tbody>{s.sale.cows.map((l) => { const c = calc.cowById.get(l.cowId); return <tr key={l.cowId}><td><Tag>{c?.cow.tag ?? ''}</Tag></td><td className="max-sm:hidden print:table-cell">{c && t.breed[c.cow.breed]}</td><td className="n">{l.weight ? kg(l.weight) : '—'}</td><td className="n font-medium">{taka(l.price)}</td></tr>; })}</tbody></table></div>
          <div className="mt-4 ml-auto max-w-xs"><Rows rows={[[t.sale.total, taka(s.total)], [t.sale.paid, taka(s.paid)], [t.sale.due, taka(s.due)]]} /></div>
          <div className="mt-14 hidden justify-between print:flex"><span className="border-t border-stone-900 px-6 pt-1">{t.f.buyer}</span><span className="border-t border-stone-900 px-6 pt-1">{t.sale.signature}</span></div>
        </article>
        <div className="no-print grid gap-4">
          <Panel title={s.profit < 0 ? t.sale.loss : t.sale.profit}><p className={`text-3xl font-semibold ${s.profit < 0 ? 'text-brick-700' : 'text-lime-800'}`}>{taka(Math.abs(s.profit))}</p><div className="mt-2">{s.sale.cows.map((l) => { const c = calc.cowById.get(l.cowId); return c && <a key={l.cowId} className="row -mx-3 w-auto" href={`#/cows/${l.cowId}`}><span className="flex-1"><Tag>{c.cow.tag}</Tag></span><Result value={c.profit ?? 0} /></a>; })}</div></Panel>
          <Panel title={t.sale.payments}>{payments.length ? <ul className="divide-y divide-stone-100">{payments.map((p) => <li key={p.id} className="flex items-center justify-between py-1.5"><span>{shortDate(p.date)}, {t.method[p.method]}</span><span className="flex items-center font-medium">{taka(p.amount)}<ConfirmSmall label={t.cancel} onConfirm={() => void store.patch('payments', p, { cancelled: true })} /></span></li>)}</ul> : <p className="text-stone-600">{t.none}</p>}</Panel>
          <div><ConfirmButton label={t.sale.undo} sure={t.sureCancel} onConfirm={async () => { for (const p of payments) await store.patch('payments', p, { cancelled: true }); await store.patch('sales', s.sale, { cancelled: true }); toast(t.saved); go('/money/sales'); }} /><p className="mt-2 text-sm text-stone-600">{t.sale.undoHelp}</p></div>
        </div>
      </div>
      {pay && <PayDialog title={t.sale.getPaid} due={s.due} onClose={() => setPay(false)} onPay={(amount, d, method) => store.save('payments', null, { saleId: id, date: d, amount, method, cancelled: false })} />}
    </Page>
  );
}
type Due = Totals['receivable'][number] | Totals['payable'][number];
/** Everything one person owes for milk, or is owed for goods, is paid together. */
function together(rows: Due[]) {
  const groups = new Map<string, { kind: Due['kind']; who: string; phone: string; date: string; due: number; parts: Due[] }>();
  for (const r of [...rows].sort((a, b) => a.date.localeCompare(b.date))) {
    const key = (r.kind === 'milk' || r.kind === 'purchase') && r.who ? `${r.kind}|${r.who}|${r.phone}` : r.id, g = groups.get(key);
    if (g) { g.due += r.due; g.parts.push(r); } else groups.set(key, { kind: r.kind, who: r.who, phone: r.phone, date: r.date, due: r.due, parts: [r] });
  }
  return [...groups.values()];
}
export function Dues() {
  const { calc, book, store } = useFarm();
  const [pay, setPay] = useState<{ title: string; due: number; parts: Due[] } | null>(null);
  const record = async (amount: number, d: string, method: Data['payments']['method']) => {
    // The oldest is settled first.
    let left = amount;
    for (const r of pay!.parts) {
      const x = { date: d, amount: Math.min(left, r.due) };
      if (!x.amount) break;
      left -= x.amount;
      if (r.kind === 'sale') await store.save('payments', null, { saleId: r.id, ...x, method, cancelled: false });
      if (r.kind === 'milk') { const m = book.milkOut.find((y) => y.id === r.id)!; await store.patch('milkOut', m, { later: [...m.later, x] }); }
      if (r.kind === 'purchase') { const p = book.purchases.find((y) => y.id === r.id)!; await store.patch('purchases', p, { later: [...p.later, x] }); }
      if (r.kind === 'salary') { const s = book.salaries.find((y) => y.id === r.id)!; await store.patch('salaries', s, { paid: [...s.paid, x] }); }
    }
  };
  const side = (rows: Due[], title: string, none: string, button: string) => (
    <Panel title={title} sub={rows.length ? taka(rows.reduce((s, r) => s + r.due, 0)) : undefined}>
      {rows.length ? <ul className="divide-y divide-stone-100">{together(rows).map((r) => (
        <li key={r.parts[0].id} className="flex flex-wrap items-center gap-3 py-3">
          <span className="min-w-0 flex-1"><b className="font-semibold">{r.who || t.money.kinds[r.kind]}</b><span className="block text-sm text-stone-600">{t.money.kinds[r.kind]}, {r.parts.length > 1 ? t.money.since(date(r.date), r.parts.length) : date(r.date)}</span>{r.phone && <a className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-forest-700" href={`tel:${r.phone}`}><Icon name="phone" size={16} />{bnDigits(r.phone)}</a>}</span>
          <span className="text-right"><b className="block text-lg font-semibold">{taka(r.due)}</b><button className="btn-soft mt-1 min-h-11 px-4" onClick={() => setPay({ title: button, due: r.due, parts: r.parts })}>{button}</button></span>
        </li>))}</ul> : <p className="text-stone-600">{none}</p>}
    </Panel>
  );
  return <Page title={t.money.dues} back="/money"><div className="grid items-start gap-4 lg:grid-cols-2">{side(calc.receivable, t.money.get, t.money.noGet, t.money.received)}{side(calc.payable, t.money.give, t.money.noGive, t.money.gave)}</div>{pay && <PayDialog title={pay.title} due={pay.due} onPay={record} onClose={() => setPay(null)} />}</Page>;
}

export function PriceCheck({ query }: { query: URLSearchParams }) {
  const { calc, me } = useFarm();
  const [id, setId] = useState(query.get('cow')), [text, setText] = useState('');
  const c = id ? calc.cowById.get(id) : null, price = Math.round((readNumber(text) ?? 0) * 100), result = c ? outcome(c, price) : 0;
  return (
    <Page title={t.check.title} sub={t.check.sub} back="/money">
      <div className="panel mx-auto grid max-w-xl gap-5">
        <CowPicker label={t.f.cowId} value={c?.status === 'active' ? id : null} onChange={setId} cows={calc.active} />
        {c?.status === 'active' && <>
          {c.meatUntil && <Alert>{t.cow.noMeat(date(c.meatUntil))}</Alert>}
          <div><label htmlFor="offer" className="mb-1.5 block text-[15px] font-semibold">{t.check.offer}</label><input id="offer" className="field h-20 text-center text-4xl font-semibold" inputMode="decimal" maxLength={12} value={text} onChange={(e) => setText(e.target.value)} autoFocus /></div>
          {Number.isNaN(price) ? <Alert>{t.badNumber}</Alert> : price > 0 && <div role="status" className={`rounded-xl p-6 text-center ${result < 0 ? 'bg-brick-100 text-brick-700' : 'bg-lime-200 text-lime-800'}`}><p className="text-lg font-medium">{result < 0 ? t.check.loss : t.check.profit}</p><p className="text-5xl leading-tight font-semibold">{taka(Math.abs(result))}</p>{c.weight && <p className="mt-1">{t.check.perKg} {taka((price / c.weight) * 1000)}</p>}</div>}
          <Rows rows={[[t.check.even, <b key="e" className="text-lg">{taka(c.breakEven)}</b>], [t.cow.weight, c.weight && `${kg(c.weight)} (${maund(c.weight, me.farm.maundKg)})`], [t.check.meat, c.weight && kg((c.weight * calc.prefs.meatPercent) / 100)], [t.cow.cost, taka(c.total)]]} />
          {price > 0 && <a className="btn-main" href={`#/money/sell?cow=${id}&price=${encodeURIComponent(text)}`}>{t.check.sell}</a>}
        </>}
      </div>
    </Page>
  );
}

// ---------- partners ----------
function PartnerDialog({ row, onClose }: { row?: Row<'partners'>; onClose: () => void }) {
  const { store, book, calc } = useFarm();
  return <FormDialog title={row ? t.partner.edit : t.partner.add} onClose={onClose} initial={{ ...(row ?? { name: '', phone: '', scope: 'farm', percent: 0 }), batchId: row?.scope === 'batch' ? row.scopeId : null, cowId: row?.scope === 'cow' ? row.scopeId : null }}
    fields={[{ key: 'name', required: true }, { key: 'phone', type: 'phone' }, { key: 'scope', type: 'segment', options: options(['farm', 'batch', 'cow'], t.partner.scope) }, { key: 'batchId', type: 'select', required: true, options: book.batches.map((b) => [b.id, b.name]), show: (v) => v.scope === 'batch' }, { key: 'cowId', type: 'cow', required: true, cows: calc.cows, show: (v) => v.scope === 'cow' }, { key: 'percent', type: 'number', required: true, hint: t.partner.help }]}
    onSave={async (v) => { if (v.percent < 0.1 || v.percent > 100) return { percent: t.badNumber }; await store.save('partners', row?.id ?? null, { name: v.name.slice(0, 100), phone: v.phone, scope: v.scope, scopeId: v.scope === 'batch' ? v.batchId : v.scope === 'cow' ? v.cowId : null, percent: v.percent }); toast(t.saved); }} />;
}
export function Partners() {
  const { calc } = useFarm(), [add, setAdd] = useState(false);
  return <Page title={t.partner.title} back="/money" actions={calc.partners.length > 0 && <button className="btn-main" onClick={() => setAdd(true)}><Icon name="plus" />{t.partner.add}</button>}>{calc.partners.length ? <div className="grid gap-4 sm:grid-cols-2">{calc.partners.map((p) => <a key={p.partner.id} href={`#/partners/${p.partner.id}`} className="panel transition-colors hover:bg-stone-50"><p className="text-xl font-semibold">{p.partner.name}</p><p className="mb-4 text-stone-600">{t.partner.scope[p.partner.scope]}, {t.partner.of(p.partner.percent)}</p><div className="grid grid-cols-2 gap-4"><Stat label={t.partner.invested} value={taka(p.invested)} /><Stat label={t.partner.due} value={taka(Math.max(0, p.due))} /></div></a>)}</div> : <Empty image={staffImg} title={t.partner.empty} sub={t.partner.help}><button className="btn-main" onClick={() => setAdd(true)}>{t.partner.add}</button></Empty>}{add && <PartnerDialog onClose={() => setAdd(false)} />}</Page>;
}
export function PartnerPage({ id }: { id: string }) {
  const { calc, book, store, me, today } = useFarm(), [open, setOpen] = useState<'edit' | 'money' | null>(null);
  const p = calc.partners.find((x) => x.partner.id === id);
  if (!p) return <Missing />;
  const { partner } = p, money = book.partnerMoney.filter((m) => m.partnerId === id && !m.cancelled).sort((a, b) => b.date.localeCompare(a.date));
  const about = partner.scope === 'batch' ? book.batches.find((b) => b.id === partner.scopeId)?.name : partner.scope === 'cow' ? t.remind.tag(calc.cowById.get(partner.scopeId!)?.cow.tag ?? '') : t.partner.scope.farm;
  return (
    <Page title={partner.name} sub={`${about}, ${t.partner.of(partner.percent)}`} back="/partners" actions={<><button className="btn-plain" onClick={() => setOpen('edit')}>{t.edit}</button><button className="btn-plain" onClick={() => print()}><Icon name="print" />{t.print}</button><button className="btn-main" onClick={() => setOpen('money')}>{t.partner.addMoney}</button></>}>
      <p className="mb-3 hidden font-semibold print:block">{me.farm.name}, {t.partner.statement}, {date(today)}</p>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title={t.partner.statement} sub={t.partner.finished(p.finished, p.cows)}><Rows rows={[[t.partner.invested, taka(p.invested)], [t.partner.returned, taka(p.returned)], [p.profit < 0 ? t.sale.loss : t.sale.profit, taka(Math.abs(p.profit))], [p.share < 0 ? t.partner.lossShare : t.partner.share, taka(Math.abs(p.share))], [t.partner.paid, taka(p.paid)], [t.partner.due, <b key="d" className="text-lg">{taka(Math.max(0, p.due))}</b>]]} /><p className="mt-3 text-sm text-stone-500">{t.partner.help}</p></Panel>
        <Panel title={t.sale.payments}>{money.length ? <ul className="divide-y divide-stone-100">{money.map((m) => <li key={m.id} className="flex items-center justify-between gap-3 py-2"><span><b className="font-semibold">{t.partner.kinds[m.kind]}</b><span className="block text-sm text-stone-600">{date(m.date)}</span></span><span className="flex items-center font-medium">{taka(m.amount)}<span className="no-print"><ConfirmSmall label={t.cancel} onConfirm={() => void store.patch('partnerMoney', m, { cancelled: true })} /></span></span></li>)}</ul> : <p className="text-stone-600">{t.none}</p>}</Panel>
      </div>
      {open === 'edit' && <PartnerDialog row={partner} onClose={() => setOpen(null)} />}
      {open === 'money' && <FormDialog title={t.partner.addMoney} onClose={() => setOpen(null)} initial={{ kind: p.due > 0 ? 'profit' : 'invest', amount: Math.max(0, p.due), date: today }} fields={[{ key: 'kind', type: 'segment', options: options(['invest', 'profit', 'return'], t.partner.kinds) }, { key: 'amount', type: 'money', required: true }, { key: 'date', type: 'date', required: true }]} onSave={async (v) => { if (v.date > today) return { date: t.errors.invalid }; await store.save('partnerMoney', null, { partnerId: id, kind: v.kind, date: v.date, amount: v.amount, cancelled: false }); toast(t.saved); }} />}
    </Page>
  );
}

import { useState } from 'react';
import { inPeriod, moneyIn } from '../../../shared/calc.ts';
import { EXPENSES, type Data, type Row } from '../../../shared/model.ts';
import { date, t, taka } from '../bn.ts';
import { toast, useFarm } from '../farm.ts';
import { FormDialog } from '../form.tsx';
import { ConfirmButton, Empty, Icon, Page, Stat, Tabs } from '../ui.tsx';
import { usePeriod } from './Home.tsx';

type Kind = Data['expenses']['category'];
const tone = { feed: 'chip-warn', medical: 'chip-info', other: 'chip-calm' };
export function Expenses({ add }: { add: boolean }) {
  const { book } = useFarm(), { period, select } = usePeriod();
  const [kind, setKind] = useState<Kind | 'all'>('all'), [open, setOpen] = useState<Row<'expenses'> | 'new' | null>(add ? 'new' : null);
  const m = moneyIn(book, period);
  const list = book.expenses.filter((e) => (kind === 'all' || e.category === kind) && inPeriod(period, e.date)).sort((a, b) => b.date.localeCompare(a.date));
  const button = <button className="btn-main" onClick={() => setOpen('new')}><Icon name="plus" />{t.expense.add}</button>;
  return (
    <Page title={t.expense.title} actions={<>{select}{button}</>}>
      <div className="panel mb-4 grid grid-cols-2 gap-5 lg:grid-cols-4"><Stat label={t.expense.kinds.feed} value={taka(m.feed)} /><Stat label={t.expense.kinds.medical} value={taka(m.medical)} /><Stat label={t.expense.kinds.other} value={taka(m.other)} /><Stat label={t.money.spent} value={taka(m.feed + m.medical + m.other)} /></div>
      <div className="mb-4"><Tabs label={t.f.category} value={kind} onChange={setKind} options={[['all', t.all], ...EXPENSES.map((k) => [k, t.expense.kinds[k]] as const)]} /></div>
      {list.length ? <div className="panel p-3!">{list.map((e) => (
        <button key={e.id} type="button" className="row" onClick={() => setOpen(e)}>
          <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><b className="font-semibold [overflow-wrap:anywhere]">{e.name}</b><span className={tone[e.category]}>{t.expense.kinds[e.category]}</span></span><span className="block text-sm text-stone-600">{[date(e.date), e.qty, e.note].filter(Boolean).join(', ')}</span></span>
          <b className="shrink-0 font-semibold">{taka(e.amount)}</b>
        </button>
      ))}</div> : <Empty title={t.expense.none}>{button}</Empty>}
      <p className="mt-4 text-stone-600">{t.expense.auto}</p>
      {open && <ExpenseDialog row={open === 'new' ? null : open} first={kind === 'all' ? 'feed' : kind} onClose={() => setOpen(null)} />}
    </Page>
  );
}
function ExpenseDialog({ row, first, onClose }: { row: Row<'expenses'> | null; first: Kind; onClose: () => void }) {
  const { store, today } = useFarm();
  return <FormDialog title={row ? t.expense.edit : t.expense.add} onClose={onClose} initial={row ?? { category: first, name: '', qty: '', amount: 0, date: today, note: '' }}
    fields={[{ key: 'category', type: 'segment', options: EXPENSES.map((k) => [k, t.expense.kinds[k]] as const) }, { key: 'name', label: t.expense.name, required: true, placeholder: t.expense.namePh.feed }, { key: 'qty', half: true, placeholder: t.expense.qtyPh }, { key: 'amount', type: 'money', required: true, half: true }, { key: 'date', type: 'date', required: true, past: true }, { key: 'note', type: 'area' }]}
    onSave={async (v) => { await store.save('expenses', row?.id ?? null, { category: v.category, name: v.name.slice(0, 100), qty: v.qty, date: v.date, amount: v.amount, note: v.note }); toast(t.saved); }}
    footer={row && <ConfirmButton label={t.delete} sure={t.sureDelete} onConfirm={() => { void store.remove('expenses', row.id); onClose(); }} />} />;
}

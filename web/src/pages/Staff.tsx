import { useState } from 'react';
import { addMonths, monthOf, paidFor } from '../../../shared/calc.ts';
import type { Data, Row } from '../../../shared/model.ts';
import { bnDigits, date, monthName, t, taka } from '../bn.ts';
import { go, toast, useFarm } from '../farm.ts';
import { FormDialog } from '../form.tsx';
import { Alert, ConfirmButton, Empty, Icon, Page, Panel, Rows, Stat } from '../ui.tsx';
import { Missing } from './Cows.tsx';

type Person = Row<'staff'>;
const Face = ({ s, size }: { s: Person; size: number }) => (s.photo ? <img src={s.photo} alt="" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} /> : <span className="sky grid shrink-0 place-items-center rounded-full text-xl font-semibold text-forest-700" style={{ width: size, height: size }} aria-hidden="true">{[...new Intl.Segmenter('bn').segment(s.name)][0]?.segment}</span>);

/** This month's salary: paid, partly paid, or not yet. */
function PayChip({ s }: { s: Person }) {
  const { book, today } = useFarm(), month = monthOf(today), paid = paidFor(book, s.id, month), name = monthName(month).split(' ')[0];
  if (!s.active) return <span className="chip-calm">{t.staff.left}</span>;
  if (!paid) return <span className="chip-warn">{t.staff.unpaid(name)}</span>;
  return paid < s.pay ? <span className="chip-warn">{t.staff.part(taka(s.pay - paid), name)}</span> : <span className="chip-good">{t.staff.paid(name)}</span>;
}

export function StaffList() {
  const { book } = useFarm();
  const [add, setAdd] = useState(false), [pay, setPay] = useState<Person | null>(null);
  const list = [...book.staff].sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name, 'bn'));
  const button = <button className="btn-main" onClick={() => setAdd(true)}><Icon name="plus" />{t.staff.add}</button>;
  return (
    <Page title={t.staff.title} actions={list.length > 0 && button}>
      {list.length ? <ul className="grid gap-4 md:grid-cols-2">{list.map((s) => (
        <li key={s.id} className="panel relative flex flex-col gap-4 transition-colors hover:bg-stone-50">
          <a href={`#/staff/${s.id}`} className="flex items-center gap-4 after:absolute after:inset-0 after:rounded-2xl"><Face s={s} size={60} /><span className="min-w-0"><b className="block text-lg font-semibold [overflow-wrap:anywhere]">{s.name}</b><span className="block text-stone-600">{[s.job, s.pay && t.staff.monthly(taka(s.pay))].filter(Boolean).join(', ')}</span>{s.phone && <span className="block text-stone-600">{bnDigits(s.phone)}</span>}</span></a>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3"><PayChip s={s} />{s.active && <button className="btn-soft relative z-1 min-h-11" onClick={() => setPay(s)}>{t.staff.pay}</button>}</div>
        </li>
      ))}</ul> : <Empty title={t.staff.empty} sub={t.staff.emptySub}>{button}</Empty>}
      {add && <StaffDialog onClose={() => setAdd(false)} />}{pay && <PayDialog s={pay} onClose={() => setPay(null)} />}
    </Page>
  );
}

export function StaffPage({ id }: { id: string }) {
  const { book, store } = useFarm();
  const [open, setOpen] = useState<'edit' | 'pay' | Row<'salaries'> | null>(null);
  const s = book.staff.find((x) => x.id === id);
  if (!s) return <Missing />;
  const paid = book.salaries.filter((x) => x.staffId === id).sort((a, b) => b.date.localeCompare(a.date)), close = () => setOpen(null);
  return (
    <Page title="" back="/staff">
      <section className="-mt-6 flex flex-wrap items-center gap-5"><Face s={s} size={88} /><div className="min-w-0"><h1 className="text-3xl font-semibold [overflow-wrap:anywhere]">{s.name}</h1><p className="mb-1.5 text-stone-600">{s.job}</p><PayChip s={s} /></div><div className="flex flex-wrap gap-2.5 sm:ml-auto"><button className="btn-main" onClick={() => setOpen('pay')}>{t.staff.pay}</button><button className="btn-plain" onClick={() => setOpen('edit')}>{t.staff.edit}</button></div></section>
      <div className="mt-6 grid items-start gap-4 lg:grid-cols-2">
        <Panel title={t.staff.edit}><Rows rows={[[t.f.phone, s.phone && <a className="underline underline-offset-4" href={`tel:${s.phone}`}>{bnDigits(s.phone)}</a>], [t.f.pay.split(' (')[0], s.pay ? taka(s.pay) : ''], [t.f.joined, date(s.joined)], [t.f.address, s.address], [t.f.note, s.note]]} /></Panel>
        <Panel title={t.staff.history}>{paid.length ? <><Stat label={t.staff.total} value={taka(paid.reduce((n, x) => n + x.amount, 0))} /><ul className="mt-3 divide-y divide-stone-100">{paid.map((x) => <li key={x.id} className="flex items-center justify-between gap-3 py-2.5"><span className="min-w-0"><b className="font-semibold">{monthName(x.month)}</b><span className="block text-sm text-stone-600">{[t.staff.given(date(x.date)), x.note].filter(Boolean).join(', ')}</span></span><span className="flex shrink-0 items-center gap-2"><b className="font-semibold">{taka(x.amount)}</b><button className="min-h-11 px-2 font-medium text-stone-600" onClick={() => setOpen(x)}>{t.edit}</button></span></li>)}</ul></> : <p className="text-stone-600">{t.staff.none}</p>}</Panel>
      </div>
      <div className="mt-5">{paid.length ? <p className="text-stone-600">{t.staff.inUse}</p> : <ConfirmButton label={t.delete} sure={t.sureDelete} onConfirm={() => { void store.remove('staff', id); go('/staff'); }} />}</div>
      {open === 'edit' ? <StaffDialog s={s} onClose={close} /> : open === 'pay' ? <PayDialog s={s} onClose={close} /> : open && <PayDialog s={s} row={open} onClose={close} />}
    </Page>
  );
}

function StaffDialog({ s, onClose }: { s?: Person; onClose: () => void }) {
  const { store, today } = useFarm();
  return <FormDialog title={s ? t.staff.edit : t.staff.add} wide onClose={onClose} initial={s ?? { name: '', phone: '', photo: null, job: '', address: '', joined: today, pay: 0, active: true, note: '' }}
    fields={[{ key: 'name', required: true }, { key: 'job', half: true, placeholder: t.staff.jobPh }, { key: 'phone', type: 'phone', half: true }, { key: 'pay', type: 'money', half: true }, { key: 'joined', type: 'date', required: true, half: true }, { key: 'address', placeholder: t.optional }, { key: 'photo', type: 'photo' }, { key: 'note', type: 'area' }, ...(s ? [{ key: 'active', type: 'toggle' as const }] : [])]}
    onSave={async (v) => { const { id: _i, rev: _r, deleted: _d, ...data } = v; await store.save('staff', s?.id ?? null, { ...data, name: v.name.slice(0, 100) } as Data['staff']); toast(t.saved); }} />;
}
function PayDialog({ s, row, onClose }: { s: Person; row?: Row<'salaries'>; onClose: () => void }) {
  const { store, today, book } = useFarm(), month = monthOf(today);
  const months = Array.from({ length: 13 }, (_, i) => addMonths(month, 1 - i));
  if (row && !months.includes(row.month)) months.push(row.month);
  const before = (m: string) => paidFor(book, s.id, m) - (row?.month === m ? row.amount : 0);
  return <FormDialog title={t.staff.payTitle(s.name)} onClose={onClose} initial={row ?? { month, amount: Math.max(0, s.pay - before(month)), date: today, note: '' }}
    fields={[{ key: 'month', type: 'select', required: true, options: months.map((m) => [m, monthName(m)] as const) }, { key: 'amount', type: 'money', required: true }, { key: 'date', type: 'date', required: true, past: true, label: t.staff.when }, { key: 'note', type: 'area' }]}
    extra={(v) => before(v.month) > 0 && <Alert tone="info">{t.staff.already(taka(before(v.month)))}</Alert>}
    onSave={async (v) => { await store.save('salaries', row?.id ?? null, { staffId: s.id, month: v.month, date: v.date, amount: v.amount, note: v.note }); toast(t.saved); }}
    footer={row && <ConfirmButton label={t.delete} sure={t.sureDelete} onConfirm={() => { void store.remove('salaries', row.id); onClose(); }} />} />;
}

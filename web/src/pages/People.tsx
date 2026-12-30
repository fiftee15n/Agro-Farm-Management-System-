import { useState } from 'react';
import { addMonths, advanceLeft, monthOf, salaryDraft, salaryNet } from '../../../shared/calc.ts';
import { MARKS, type Data, type Row } from '../../../shared/model.ts';
import staffImg from '../assets/staff.webp';
import { bnDigits, date, monthName, num, t, taka } from '../bn.ts';
import { toast, useFarm } from '../farm.ts';
import { FormDialog } from '../form.tsx';
import { ConfirmButton, Empty, Icon, Page, Panel, Rows, Stat } from '../ui.tsx';
import { options } from './cowForms.tsx';
import { Missing } from './Cows.tsx';
import { MonthPick } from './Money.tsx';
import { ConfirmSmall } from './Work.tsx';

export const Face = ({ s, size = 56 }: { s: Row<'staff'>; size?: number }) => (s.photo ? <img src={s.photo} alt="" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} /> : <span className="sky grid shrink-0 place-items-center rounded-full text-xl font-semibold text-forest-700" style={{ width: size, height: size }} aria-hidden="true">{[...new Intl.Segmenter('bn').segment(s.name)][0]?.segment}</span>);
const payText = (s: Row<'staff'>) => `${s.payType === 'monthly' ? t.staff.perMonth : t.staff.perDay} ${taka(s.pay)}`;
const paidSum = (s: Data['salaries']) => s.paid.reduce((x, p) => x + p.amount, 0);

function StaffDialog({ row, onClose }: { row?: Row<'staff'>; onClose: () => void }) {
  const { store, today } = useFarm();
  return <FormDialog wide title={row ? t.staff.edit : t.staff.add} onClose={onClose} initial={row ?? { name: '', phone: '', photo: null, address: '', nid: '', emergency: '', job: '', duties: '', joined: today, payType: 'monthly', pay: 0 }}
    fields={[{ key: 'photo', type: 'photo' }, { key: 'name', required: true, half: true }, { key: 'job', half: true }, { key: 'phone', type: 'phone', half: true }, { key: 'emergency', type: 'phone', half: true }, { key: 'payType', type: 'segment', options: options(['monthly', 'daily'], { monthly: t.staff.monthly, daily: t.staff.daily }), half: true }, { key: 'pay', type: 'money', required: true, half: true }, { key: 'joined', type: 'date', required: true, half: true }, { key: 'nid', half: true }, { key: 'address', type: 'area' }, { key: 'duties', type: 'area' }]}
    onSave={async (v) => { const { id: _i, rev: _r, deleted: _d, ...data } = v; await store.save('staff', row?.id ?? null, { ...data, name: v.name.slice(0, 100), active: row?.active ?? true } as Data['staff']); toast(t.saved); }} />;
}
export function Staff() {
  const { book } = useFarm(), [add, setAdd] = useState(false);
  return <Page title={t.staff.title} back="/more" actions={book.staff.length > 0 && <><a className="btn-plain" href="#/salary">{t.salary.title}</a><button className="btn-main" onClick={() => setAdd(true)}><Icon name="plus" />{t.staff.add}</button></>}>{book.staff.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[...book.staff].sort((a, b) => Number(b.active) - Number(a.active)).map((s) => <a key={s.id} href={`#/staff/${s.id}`} className="panel flex items-center gap-4 transition-colors hover:bg-stone-50"><Face s={s} size={64} /><span className="min-w-0"><b className="block text-lg font-semibold">{s.name}</b><span className="block text-stone-600">{s.job}</span><span className="block text-stone-600">{payText(s)}</span>{!s.active && <span className="chip-calm">{t.staff.left}</span>}</span></a>)}</div> : <Empty image={staffImg} title={t.staff.empty} sub={t.staff.emptySub}><button className="btn-main" onClick={() => setAdd(true)}>{t.staff.add}</button></Empty>}{add && <StaffDialog onClose={() => setAdd(false)} />}</Page>;
}
export function StaffPage({ id }: { id: string }) {
  const { book, store, today } = useFarm(), [open, setOpen] = useState<'edit' | 'advance' | null>(null);
  const s = book.staff.find((x) => x.id === id);
  if (!s) return <Missing />;
  const month = monthOf(today), marks = book.attendance.filter((a) => monthOf(a.date) === month).map((a) => a.marks[id]), left = advanceLeft(book, id);
  const advances = book.advances.filter((a) => a.staffId === id && !a.cancelled).sort((a, b) => b.date.localeCompare(a.date)), salaries = book.salaries.filter((x) => x.staffId === id && !x.cancelled).sort((a, b) => b.month.localeCompare(a.month));
  return (
    <Page title="" back="/staff">
      <div className="-mt-6 mb-5 flex flex-wrap items-center gap-5"><Face s={s} size={96} /><div className="min-w-0 flex-1"><h1 className="text-3xl font-semibold">{s.name}</h1><p className="text-lg text-stone-600">{[s.job, payText(s)].filter(Boolean).join(', ')}</p></div><div className="flex flex-wrap gap-2.5">{s.phone && <a className="btn-plain" href={`tel:${s.phone}`}><Icon name="phone" />{t.staff.call}</a>}<button className="btn-plain" onClick={() => setOpen('edit')}>{t.edit}</button><button className="btn-main" onClick={() => setOpen('advance')}>{t.staff.advance}</button></div></div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title={`${t.staff.attendance}, ${monthName(month)}`}><div className="grid grid-cols-4 gap-3">{MARKS.map((m) => <Stat key={m} label={t.staff.marks[m]} value={num(marks.filter((x) => x === m).length)} />)}</div></Panel>
        <Panel title={t.staff.advances} sub={`${t.staff.advanceLeft} ${taka(left)}`}>{advances.length ? <ul className="divide-y divide-stone-100">{advances.map((a) => <li key={a.id} className="flex items-center justify-between py-1.5"><span>{date(a.date)}{a.note && <span className="block text-sm text-stone-600">{a.note}</span>}</span><span className="flex items-center font-medium">{taka(a.amount)}{a.amount <= left && <ConfirmSmall label={t.cancel} onConfirm={() => void store.patch('advances', a, { cancelled: true })} />}</span></li>)}</ul> : <p className="text-stone-600">{t.staff.noAdvance}</p>}</Panel>
        <Panel title={t.salary.history}>{salaries.length ? salaries.map((x) => <a key={x.id} className="row" href={`#/salary/${x.id}`}><span className="flex-1">{monthName(x.month)}</span><b className="font-semibold">{taka(salaryNet(x))}</b>{salaryNet(x) > paidSum(x) && <span className="chip-warn">{t.stock.due(taka(salaryNet(x) - paidSum(x)))}</span>}</a>) : <p className="text-stone-600">{t.none}</p>}</Panel>
        <Panel title={t.cow.tabs.info}><Rows rows={[[t.f.phone, bnDigits(s.phone)], [t.f.emergency, bnDigits(s.emergency)], [t.f.joined, date(s.joined)], [t.f.nid, bnDigits(s.nid)], [t.f.address, s.address], [t.f.duties, s.duties]]} /><div className="mt-4">{s.active ? <ConfirmButton label={t.staff.stop} sure={t.staff.stop} onConfirm={() => void store.patch('staff', s, { active: false })} /> : <button className="btn-soft" onClick={() => void store.patch('staff', s, { active: true })}>{t.staff.restart}</button>}</div></Panel>
      </div>
      {open === 'edit' && <StaffDialog row={s} onClose={() => setOpen(null)} />}
      {open === 'advance' && <FormDialog title={t.staff.advance} onClose={() => setOpen(null)} initial={{ amount: 0, date: today, note: '' }} fields={[{ key: 'amount', type: 'money', required: true }, { key: 'date', type: 'date', required: true }, { key: 'note', type: 'area' }]} onSave={async (v) => { if (v.date > today) return { date: t.errors.invalid }; await store.save('advances', null, { staffId: id, date: v.date, amount: v.amount, note: v.note, cancelled: false }); toast(t.saved); }} />}
    </Page>
  );
}

export function Salary() {
  const { book, today, store } = useFarm();
  const [month, setMonth] = useState(addMonths(monthOf(today), Number(today.slice(8)) < 20 ? -1 : 0)), [make, setMake] = useState<Row<'staff'> | null>(null), [pay, setPay] = useState<Row<'salaries'> | null>(null);
  const done = (id: string) => book.salaries.find((s) => s.staffId === id && s.month === month && !s.cancelled);
  const staff = book.staff.filter((s) => done(s.id) || (s.active && monthOf(s.joined) <= month)), draft = make && salaryDraft(book, make, month);
  return (
    <Page title={t.salary.title} back="/more">
      {!book.staff.length ? <Empty image={staffImg} title={t.staff.empty} sub={t.staff.emptySub}><a className="btn-main" href="#/staff">{t.staff.add}</a></Empty> : <>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4"><MonthPick month={month} onChange={setMonth} max={monthOf(today)} /><p className="text-stone-600">{t.salary.monthTotal} <b className="text-xl font-semibold text-stone-900">{taka(staff.reduce((s, x) => s + (done(x.id) ? salaryNet(done(x.id)!) : 0), 0))}</b></p></div>
        <div className="grid items-start gap-4 lg:grid-cols-2">{staff.map((s) => {
          const x = done(s.id), d = salaryDraft(book, s, month), net = x ? salaryNet(x) : d.base - d.deduction, due = x ? net - paidSum(x) : 0;
          return <section key={s.id} className="panel"><div className="flex items-center gap-3"><Face s={s} /><div className="min-w-0 flex-1"><h2 className="text-lg font-semibold">{s.name}</h2><p className="text-stone-600">{payText(s)}</p></div>{x && <span className={due > 0 ? 'chip-warn' : 'chip-good'}>{due > 0 ? t.stock.due(taka(due)) : t.salary.paid}</span>}</div>
            <div className="my-4 flex flex-wrap items-end justify-between gap-3"><Stat label={t.salary.net} value={taka(net)} /><p className="text-stone-600">{s.payType === 'daily' ? t.salary.worked(d.worked) : t.salary.absent(d.absent)}{d.advance > 0 && <span className="block">{t.staff.advanceLeft} {taka(d.advance)}</span>}</p></div>
            <div className="flex flex-wrap gap-2.5">{x ? <>{due > 0 && <button className="btn-main" onClick={() => setPay(x)}>{t.salary.pay}</button>}<a className="btn-soft" href={`#/salary/${x.id}`}>{t.salary.slip}</a></> : <button className="btn-main" onClick={() => setMake(s)}>{t.salary.make}</button>}</div></section>;
        })}</div></>}
      {make && draft && <FormDialog title={`${make.name}, ${monthName(month)}`} onClose={() => setMake(null)} initial={{ base: draft.base, deduction: draft.deduction, overtime: 0, bonus: 0, advanceCut: 0, payNow: 0 }}
        fields={[{ key: 'base', label: t.salary.base, type: 'money', half: true }, { key: 'deduction', label: t.salary.deduction, type: 'money', half: true, hint: draft.absent ? t.salary.absent(draft.absent) : undefined }, { key: 'overtime', type: 'money', half: true }, { key: 'bonus', type: 'money', half: true }, ...(draft.advance > 0 ? [{ key: 'advanceCut', type: 'money' as const, half: true, hint: `${t.staff.advanceLeft} ${taka(draft.advance)}` }] : []), { key: 'payNow', type: 'money', half: true }]}
        extra={(v) => <p className="rounded-[12px] bg-stone-50 px-4 py-3"><span className="text-stone-600">{t.salary.net}</span><b className="block text-2xl font-semibold">{taka(v.base - v.deduction + v.overtime + v.bonus - v.advanceCut || 0)}</b><span className="text-sm text-stone-500">{t.salary.lockHelp}</span></p>}
        onSave={async (v) => { const net = v.base - v.deduction + v.overtime + v.bonus - v.advanceCut; if (v.advanceCut > draft.advance) return { advanceCut: t.sale.tooMuch }; if (net < 0) return { deduction: t.sale.tooMuch }; if (v.payNow > net) return { payNow: t.sale.tooMuch }; await store.save('salaries', null, { staffId: make.id, month, base: v.base, deduction: v.deduction, overtime: v.overtime, bonus: v.bonus, advanceCut: v.advanceCut, paid: v.payNow ? [{ date: today, amount: v.payNow }] : [], cancelled: false }); toast(t.saved); }} />}
      {pay && <FormDialog title={t.salary.pay} onClose={() => setPay(null)} initial={{ amount: salaryNet(pay) - paidSum(pay), date: today }} fields={[{ key: 'amount', type: 'money', required: true }, { key: 'date', type: 'date', required: true }]} onSave={async (v) => { if (v.amount > salaryNet(pay) - paidSum(pay)) return { amount: t.sale.tooMuch }; await store.patch('salaries', pay, { paid: [...pay.paid, { date: v.date, amount: v.amount }] }); toast(t.saved); }} />}
    </Page>
  );
}
export function Slip({ id }: { id: string }) {
  const { book, me, store } = useFarm();
  const x = book.salaries.find((s) => s.id === id && !s.cancelled), s = book.staff.find((p) => p.id === x?.staffId);
  if (!x || !s) return <Missing />;
  const net = salaryNet(x);
  return (
    <Page title={t.salary.slip} back="/salary" actions={<button className="btn-main" onClick={() => print()}><Icon name="print" />{t.print}</button>}>
      <article className="panel mx-auto max-w-xl"><div className="border-b border-stone-200 pb-4"><p className="text-2xl font-semibold">{me.farm.name}</p><p className="text-stone-600">{monthName(x.month)}</p></div><p className="py-4 text-lg"><b className="font-semibold">{s.name}</b><span className="block text-base text-stone-600">{s.job}</span></p>
        <Rows rows={[[t.salary.base, taka(x.base)], [t.salary.deduction, x.deduction ? `− ${taka(x.deduction)}` : null], [t.f.overtime, x.overtime ? taka(x.overtime) : null], [t.f.bonus, x.bonus ? taka(x.bonus) : null], [t.f.advanceCut, x.advanceCut ? `− ${taka(x.advanceCut)}` : null], [t.salary.net, <b key="n" className="text-xl">{taka(net)}</b>], ...x.paid.map((p): [string, string] => [`${t.salary.paid}, ${date(p.date)}`, taka(p.amount)]), [t.salary.due, taka(net - paidSum(x))]]} />
        <div className="mt-14 hidden justify-between print:flex"><span className="border-t border-stone-900 px-6 pt-1">{s.name}</span><span className="border-t border-stone-900 px-6 pt-1">{t.sale.signature}</span></div></article>
      <div className="no-print mt-4 text-center"><ConfirmButton label={t.salary.undo} sure={t.sureCancel} onConfirm={() => { void store.patch('salaries', x, { cancelled: true }); location.hash = '#/salary'; }} /></div>
    </Page>
  );
}

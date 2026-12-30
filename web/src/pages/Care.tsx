import { useState } from 'react';
import { addDays, daysBetween, type CowView, type Reminder } from '../../../shared/calc.ts';
import cowImg from '../assets/cow.webp';
import healthImg from '../assets/health.webp';
import { date, num, shortDate, t, when } from '../bn.ts';
import { go, toast, useFarm } from '../farm.ts';
import { CowLine, FormDialog } from '../form.tsx';
import { Empty, Icon, Page, Panel, Tabs, type IconName } from '../ui.tsx';
import { BreedingDialog, GiveVaccineDialog, options, TreatmentDialog } from './cowForms.tsx';
import { TreatmentRow } from './Cows.tsx';

export function Health() {
  const { book, calc, store } = useFarm();
  const [open, setOpen] = useState<'treat' | 'vaccine' | null>(null), [give, setGive] = useState<string | null>(null);
  const rows = [...book.treatments].sort((a, b) => b.date.localeCompare(a.date)), now = rows.filter((r) => r.status === 'ongoing' && calc.cowById.get(r.cowId)?.status === 'active'), old = rows.filter((r) => r.status === 'recovered').slice(0, 15);
  return (
    <Page title={t.health.title} back="/work" actions={calc.active.length > 0 && <button className="btn-main" onClick={() => setOpen('treat')}><Icon name="plus" />{t.health.add}</button>}>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="grid gap-4">
          <Panel title={t.health.now}>{now.length ? <ul className="divide-y divide-stone-100">{now.map((r) => <TreatmentRow key={r.id} row={r} showCow />)}</ul> : <div className="grid justify-items-center text-center"><img src={healthImg} alt="" className="h-32 w-auto" /><p className="text-stone-600">{t.health.none}</p></div>}</Panel>
          {old.length > 0 && <Panel title={t.health.history}><ul className="divide-y divide-stone-100">{old.map((r) => <TreatmentRow key={r.id} row={r} showCow />)}</ul></Panel>}
        </div>
        <Panel title={t.health.vaccines} sub={t.health.vetHelp} action={<button className="btn-soft shrink-0" onClick={() => setOpen('vaccine')}><Icon name="plus" /><span className="sr-only sm:not-sr-only">{t.health.addVaccine}</span></button>}>
          <ul className="divide-y divide-stone-100">{book.vaccines.map((v) => {
            const shots = book.vaccinations.filter((x) => x.vaccineId === v.id).sort((a, b) => b.date.localeCompare(a.date)), due = calc.reminders.find((r) => r.kind === 'vaccine' && r.refId === v.id);
            return <li key={v.id} className="flex items-center gap-3 py-3"><div className="min-w-0 flex-1"><p className="font-semibold">{v.name}</p><p className="text-sm text-stone-600">{shots[0] ? `${t.health.last(date(shots[0].date))} (${t.cow.count(shots[0].cowIds.length)})` : t.health.never}</p><p className="text-sm text-stone-600">{v.everyDays ? t.health.every(v.everyDays) : t.health.once}</p>{due && <span className="chip-warn mt-1">{t.cow.count(due.cowIds.length)}, {shortDate(due.date)}</span>}</div><button className="btn-soft px-4" onClick={() => setGive(v.id)}>{t.done}</button></li>;
          })}</ul>
          {!book.vaccines.length && <button className="btn-main mt-2" onClick={async () => { for (const name of t.health.starter) await store.save('vaccines', null, { name, kind: 'vaccine', everyDays: null }); await store.save('vaccines', null, { name: t.health.dewormName, kind: 'deworm', everyDays: null }); }}>{t.health.starters}</button>}
        </Panel>
      </div>
      {open === 'treat' && <TreatmentDialog onClose={() => setOpen(null)} />}
      {open === 'vaccine' && <FormDialog title={t.health.addVaccine} onClose={() => setOpen(null)} initial={{ name: '', kind: 'vaccine', everyDays: null }} fields={[{ key: 'name', required: true }, { key: 'kind', type: 'segment', options: options(['vaccine', 'deworm'], t.health.vaccineKind) }, { key: 'everyDays', type: 'int', blank: true, hint: t.health.vetHelp }]} onSave={async (v) => { if (v.everyDays !== null && (v.everyDays < 1 || v.everyDays > 3650)) return { everyDays: t.badNumber }; await store.save('vaccines', null, { name: v.name.slice(0, 100), kind: v.kind, everyDays: v.everyDays }); toast(t.saved); }} />}
      {give && <GiveVaccineDialog vaccineId={give} onClose={() => setGive(null)} />}
    </Page>
  );
}

export function Breeding() {
  const { calc } = useFarm();
  const [state, setState] = useState<'all' | CowView['repro']['state']>('all'), [open, setOpen] = useState<CowView | 'any' | null>(null);
  const cows = calc.active.filter((c) => c.cow.sex === 'female'), list = cows.filter((c) => state === 'all' || c.repro.state === state).sort((a, b) => (a.repro.due ?? '9').localeCompare(b.repro.due ?? '9'));
  const info = (c: CowView) => (c.repro.state === 'pregnant' ? t.breeding.due(date(c.repro.due!)) : c.repro.state === 'served' ? t.breeding.checkOn(date(addDays(c.repro.served!, calc.prefs.checkDays))) : c.repro.lastCalving ? `${t.breeding.lastCalving} ${date(c.repro.lastCalving)}` : t.breeding.noneCow);
  return (
    <Page title={t.breeding.title} back="/work" actions={cows.length > 0 && <button className="btn-main" onClick={() => setOpen('any')}><Icon name="plus" />{t.breeding.add}</button>}>
      {!cows.length ? <Empty image={cowImg} title={t.breeding.none}><a className="btn-main" href="#/cows/new">{t.cow.add}</a></Empty> : (
        <>
          <div className="mb-4"><Tabs label={t.breeding.title} value={state} onChange={setState} options={[['all', `${t.all} (${num(cows.length)})`], ...(['pregnant', 'served', 'open'] as const).map((s) => [s, `${t.breeding.state[s]} (${num(cows.filter((c) => c.repro.state === s).length)})`] as const)]} /></div>
          <div className="grid gap-4 sm:grid-cols-2">{list.map((c) => <div key={c.cow.id} className="panel p-4!"><a href={`#/cows/${c.cow.id}`}><CowLine c={c} sub={info(c)} /></a><div className="mt-3 flex items-center justify-between gap-3"><span className={c.repro.state === 'pregnant' ? 'chip-info' : c.repro.state === 'served' ? 'chip-warn' : 'chip-calm'}>{c.repro.dry ? t.breeding.dry : t.breeding.state[c.repro.state]}</span><button className="btn-soft min-h-11 px-4" onClick={() => setOpen(c)}>{t.breeding.add}</button></div></div>)}</div>
        </>
      )}
      {open && <BreedingDialog c={open === 'any' ? undefined : open} onClose={() => setOpen(null)} onCalf={(e, m, d) => go(`/cows/new?mother=${m}&date=${d}&event=${e}`)} />}
    </Page>
  );
}

const icons: Record<Reminder['kind'], IconName> = { vaccine: 'health', check: 'health', weigh: 'scale', heat: 'heart', pregnancy: 'heart', dry: 'milk', calving: 'heart', stock: 'box', expiry: 'box', feed: 'feed' };
export function ReminderRow({ r }: { r: Reminder }) {
  const { calc, today } = useFarm();
  const n = daysBetween(today, r.date), one = r.cowIds.length === 1 ? r.cowIds[0] : null;
  const text = { vaccine: () => t.remind.vaccine(r.name), check: () => t.remind.check(r.name), weigh: () => t.remind.weigh, heat: () => t.remind.heat, pregnancy: () => t.remind.pregnancy, dry: () => t.remind.dry, calving: () => t.remind.calving(date(r.name)), stock: () => t.remind.stock(r.name), expiry: () => t.remind.expiry(r.name), feed: () => t.remind.feed(num(Number(r.name))) }[r.kind]();
  const to = { stock: `/stock/${r.refId}`, expiry: `/stock/${r.refId}`, feed: '/work/feed', weigh: '/work/weigh', vaccine: '/health' }[r.kind as string] ?? (one ? `/cows/${one}` : '/breeding');
  const who = one ? t.remind.tag(calc.cowById.get(one)?.cow.tag ?? '') : r.cowIds.length ? t.remind.manyCows(r.cowIds.length) : '';
  return <a className="row" href={`#${to}`}><span className="grid size-11 shrink-0 place-items-center rounded-full bg-stone-100 text-forest-700"><Icon name={icons[r.kind]} /></span><span className="min-w-0 flex-1"><span className="block font-semibold">{text}</span>{who && <span className="block text-sm text-stone-600">{who}</span>}</span><span className={n < 0 ? 'chip-bad' : n === 0 ? 'chip-warn' : 'chip-calm'}>{when(n)}</span></a>;
}
export function Reminders() {
  const { calc } = useFarm();
  return <Page title={t.remind.title} back="/">{calc.reminders.length ? <div className="panel p-3!">{calc.reminders.map((r, i) => <ReminderRow key={i} r={r} />)}</div> : <Empty image={healthImg} title={t.remind.none} />}</Page>;
}

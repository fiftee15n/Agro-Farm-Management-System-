import { useState } from 'react';
import type { CowView } from '../../../shared/calc.ts';
import { addDays, daysBetween, milkOf } from '../../../shared/calc.ts';
import type { Data } from '../../../shared/model.ts';
import cowImg from '../assets/cow.webp';
import { age, date, gainText, kg, litre, maund, shortDate, t, taka } from '../bn.ts';
import { Columns, LineChart, series, Split } from '../charts.tsx';
import { go, toast, useFarm } from '../farm.ts';
import { matchTag, RecordForm } from '../form.tsx';
import { Alert, Avatar, coats, ConfirmButton, Dialog, Empty, Icon, Page, Panel, Rows, Stat, Tabs, Tag } from '../ui.tsx';
import { BreedingDialog, BulkDialog, DeathDialog, emptyCow, MoveDialog, placed, RetagDialog, tagTaken, TreatmentDialog, useCowFields, WeighDialog } from './cowForms.tsx';

export function flags(c: CowView, target: number): { text: string; tone: string }[] {
  const out: { text: string; tone: string }[] = [];
  if (c.status !== 'active') return [{ text: t.status[c.status], tone: c.status === 'dead' ? 'chip-bad' : 'chip-calm' }];
  if (c.sick) out.push({ text: t.cow.sick, tone: 'chip-bad' });
  if (c.repro.state === 'pregnant') out.push({ text: t.cow.pregnant, tone: 'chip-info' });
  if (c.cow.category === 'fattening') {
    if (c.cow.targetWeight && c.weight && c.weight >= c.cow.targetWeight) out.push({ text: t.cow.ready, tone: 'chip-good' });
    else if (c.recentGain !== null && c.recentGain < 0) out.push({ text: t.cow.losing, tone: 'chip-bad' });
    else if (c.dailyGain !== null && c.dailyGain < target) out.push({ text: t.cow.slow, tone: 'chip-warn' });
  }
  return out;
}
export function CowCard({ c }: { c: CowView }) {
  const { calc, book } = useFarm();
  return (
    <a href={`#/cows/${c.cow.id}`} className="grid grid-cols-[104px_minmax(0,1fr)] overflow-hidden rounded-2xl bg-white transition-colors hover:bg-stone-50">
      <span className="sky relative min-h-32"><img src={c.cow.photo ?? coats[c.cow.color]} alt="" loading="lazy" className={`absolute inset-0 size-full ${c.cow.photo ? 'object-cover' : 'object-contain object-bottom'}`} /></span>
      <span className="flex min-w-0 flex-col items-start p-4">
        <Tag>{c.cow.tag}</Tag>
        <span className="mt-1.5 truncate text-sm text-stone-600">{t.breed[c.cow.breed]}, {book.sheds.find((s) => s.id === c.shedId)?.name ?? t.cow.noShed}</span>
        <span className="mt-0.5 text-lg font-semibold">{c.weight ? kg(c.weight) : t.cow.noWeight}</span>
        {c.cow.category === 'fattening' && c.dailyGain !== null && <span className="text-sm text-stone-600">{t.cow.perDay} {gainText(c.dailyGain)}</span>}
        <span className="mt-auto flex flex-wrap gap-1.5 pt-2 empty:hidden">{flags(c, calc.prefs.targetGain).slice(0, 2).map((f) => <span key={f.text} className={f.tone}>{f.text}</span>)}</span>
      </span>
    </a>
  );
}

export function Cows() {
  const { calc, book } = useFarm();
  const [q, setQ] = useState(''), [cat, setCat] = useState<'all' | Data['cows']['category']>('all'), [status, setStatus] = useState<'active' | 'sold' | 'dead'>('active'), [shed, setShed] = useState('');
  const [bulk, setBulk] = useState(false);
  const list = calc.cows.filter((c) => c.status === status && (cat === 'all' || c.cow.category === cat) && (!shed || c.shedId === shed) && matchTag(c, q)).sort((a, b) => a.cow.tag.localeCompare(b.cow.tag, 'bn', { numeric: true }));
  const actions = <><button className="btn-plain" onClick={() => setBulk(true)}>{t.cow.bulk}</button><a className="btn-main" href="#/cows/new"><Icon name="plus" />{t.cow.add}</a></>;
  return (
    <Page title={t.nav.cows} sub={t.cow.count(calc.active.length)} actions={book.cows.length > 0 && actions}>
      {book.cows.length === 0 ? <Empty image={cowImg} title={t.cow.empty} sub={t.home.noneSub}>{actions}</Empty> : (
        <>
          <div className="mb-3 grid grid-cols-2 gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px]">
            <label className="relative max-md:col-span-2"><span className="absolute top-3.5 left-4 text-stone-500"><Icon name="search" /></span><input className="field border-white bg-white pl-12" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.home.find} aria-label={t.home.find} /></label>
            <select className="field border-white bg-white" aria-label={t.f.shedId} value={shed} onChange={(e) => setShed(e.target.value)}><option value="">{t.f.shedId}: {t.all}</option>{book.sheds.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            <select className="field border-white bg-white" aria-label={t.f.result} value={status} onChange={(e) => setStatus(e.target.value as never)}>{(['active', 'sold', 'dead'] as const).map((s) => <option key={s} value={s}>{t.status[s]}</option>)}</select>
          </div>
          <div className="mb-5"><Tabs label={t.f.category} value={cat} onChange={setCat} options={[['all', t.all], ['fattening', t.cat.fattening], ['milking', t.cat.milking], ['breeding', t.cat.breeding]]} /></div>
          {list.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((c) => <CowCard key={c.cow.id} c={c} />)}</div>
            : <Empty title={t.cow.emptyFilter}><button className="btn-soft" onClick={() => { setQ(''); setCat('all'); setShed(''); setStatus('active'); }}>{t.cow.clear}</button></Empty>}
        </>
      )}
      {bulk && <BulkDialog onClose={() => setBulk(false)} />}
    </Page>
  );
}

/** Add or edit. A calf opens this with its mother and birthday already filled. */
export function CowEdit({ id, query }: { id?: string; query: URLSearchParams }) {
  const { store, today, calc, book } = useFarm();
  const fields = useCowFields();
  const c = id ? calc.cowById.get(id) : undefined;
  if (id && !c) return <Missing />;
  const mother = query.get('mother'), born = query.get('date'), event = query.get('event');
  const initial = c ? { ...c.cow, shedId: c.shedId } : { ...emptyCow(today), shedId: mother ? calc.cowById.get(mother)?.shedId : null, ...(mother ? { source: 'born', motherId: mother, startDate: born, birthDate: born, category: 'breeding', breed: calc.cowById.get(mother)?.cow.breed } : {}), batchId: query.get('batch') };
  return (
    <Page title={c ? t.cow.edit : mother ? t.breeding.calf : t.cow.add} back={c ? `/cows/${id}` : '/cows'}>
      <Panel className="mx-auto max-w-3xl">
        <RecordForm
          initial={initial} fields={[{ key: 'photo', type: 'photo' }, ...(c ? [] : [{ key: 'tag', required: true }]), ...fields.identity.filter((f) => !c || f.key !== 'shedId'), ...fields.origin, ...fields.target]}
          onSave={async (v) => {
            if (!c && tagTaken(book.cows, v.tag)) return { tag: t.cow.tagTaken };
            if (v.tag.length > 30) return { tag: t.errors.invalid };
            if (v.startDate > today) return { startDate: t.errors.invalid };
            const { shedId, id: _id, rev: _rev, deleted: _d, ...data } = v;
            const bought = v.source === 'bought';
            // The first place always starts on arrival, even when the arrival date is corrected later.
            const places = c ? c.cow.places.map((p, i) => (i ? p : { ...p, from: v.startDate })) : placed([], shedId, v.startDate);
            const row = { ...data, places, ...(bought ? { motherId: null, father: '' } : { price: 0, transport: 0, fee: 0, otherCost: 0, seller: '', sellerPhone: '', market: '' }) } as Data['cows'];
            const saved = await store.save('cows', id ?? null, row);
            const ev = event && book.breeding.find((b) => b.id === event);
            if (ev) await store.patch('breeding', ev, { calfId: saved });
            toast(t.saved); go(`/cows/${saved}`);
          }}
        />
      </Panel>
    </Page>
  );
}
export const Missing = () => <Empty title={t.notFound}><a className="btn-soft" href="#/">{t.nav.home}</a></Empty>;

type Tab = keyof typeof t.cow.tabs;
type Open = 'weigh' | 'treat' | 'breed' | 'move' | 'retag' | 'dead' | 'more' | null;
export function CowPage({ id }: { id: string }) {
  const { calc, book, today, me, store } = useFarm();
  const [tab, setTab] = useState<Tab>('weight'), [open, setOpen] = useState<Open>(null);
  const c = calc.cowById.get(id);
  if (!c) return <Missing />;
  const { cow } = c, female = cow.sex === 'female', on = c.status === 'active', close = () => setOpen(null);
  const shed = book.sheds.find((s) => s.id === c.shedId), batch = book.batches.find((b) => b.id === cow.batchId);
  const tabs = (['weight', 'cost', 'health', ...(female ? ['milk', 'breed'] : []), 'info', 'time'] as Tab[]).map((k) => [k, t.cow.tabs[k]] as const);
  const profit = c.profit ?? 0;
  return (
    <Page title="" back="/cows">
      <section className="-mt-6 grid items-center gap-x-8 gap-y-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <img src={cow.photo ?? coats[cow.color]} alt="" className={cow.photo ? 'aspect-square w-full max-w-80 justify-self-center rounded-2xl object-cover' : 'scene h-60 w-auto justify-self-center object-contain lg:h-80'} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5"><h1><Tag big>{cow.tag}</Tag></h1>{flags(c, calc.prefs.targetGain).map((f) => <span key={f.text} className={f.tone}>{f.text}</span>)}</div>
          <p className="mt-2 text-lg text-stone-600">{[t.breed[cow.breed], t.sex[cow.sex], cow.birthDate && age(daysBetween(cow.birthDate, c.endDate ?? today)), t.cat[cow.category], shed?.name, batch?.name].filter(Boolean).join(', ')}</p>
          <p className="mt-4 flex flex-wrap items-baseline gap-x-3"><span className="text-6xl leading-tight font-semibold">{c.weight ? kg(c.weight) : '—'}</span>{c.weight ? <span className="text-lg text-stone-600">{maund(c.weight, me.farm.maundKg)}, {shortDate(c.lastWeighed!)}</span> : <span className="text-stone-600">{t.cow.noWeight}</span>}</p>
          {on && <div className="mt-4 flex flex-wrap gap-2.5">
            <button className="btn-main" onClick={() => setOpen('weigh')}><Icon name="scale" />{t.weigh.add}</button>
            <button className="btn-plain" onClick={() => setOpen('treat')}><Icon name="health" />{t.health.add}</button>
            <button className="btn-plain" onClick={() => setOpen('more')}>{t.cow.more}</button>
          </div>}
        </div>
      </section>
      {on && (c.meatUntil || c.milkUntil) && <div className="mt-5 grid gap-2">{c.meatUntil && <Alert>{t.cow.noMeat(date(c.meatUntil))}</Alert>}{c.milkUntil && <Alert>{t.cow.noMilk(date(c.milkUntil))}</Alert>}</div>}
      <div className="panel mt-5 grid grid-cols-2 gap-5 lg:grid-cols-4">
        <Stat label={t.cow.gain} value={gainText(c.dailyGain)} sub={c.recentGain !== null && c.weights.length > 2 ? `${t.cow.recent} ${gainText(c.recentGain)}` : undefined} />
        <Stat label={t.cow.days} value={t.cow.daysN(c.days)} sub={shortDate(cow.startDate)} />
        <Stat label={t.cow.cost} value={taka(c.total)} />
        {c.sale ? <Stat label={profit < 0 ? t.cow.loss : t.cow.profit} value={taka(Math.abs(profit))} tone={profit < 0 ? 'bad' : 'good'} sub={`${t.cow.soldFor} ${taka(c.sale.price)}`} />
          : c.status === 'dead' ? <Stat label={t.cow.loss} value={taka(Math.abs(profit))} tone="bad" />
          : <Stat label={t.cow.even} value={taka(c.breakEven)} sub={c.weight ? t.cow.perKg(taka((c.breakEven / c.weight) * 1000)) : undefined} />}
      </div>
      <div className="mt-5 mb-4"><Tabs label={t.details} value={tab} onChange={setTab} options={tabs} /></div>
      {tab === 'weight' && <WeightTab c={c} />}
      {tab === 'cost' && <CostTab c={c} />}
      {tab === 'health' && <HealthTab c={c} />}
      {tab === 'milk' && <MilkTab c={c} />}
      {tab === 'breed' && <BreedTab c={c} add={on ? () => setOpen('breed') : undefined} />}
      {tab === 'info' && <InfoTab c={c} />}
      {tab === 'time' && <TimeTab c={c} />}

      {open === 'weigh' && <WeighDialog c={c} onClose={close} />}
      {open === 'treat' && <TreatmentDialog c={c} onClose={close} />}
      {open === 'breed' && <BreedingDialog c={c} onClose={close} onCalf={(e, m, d) => go(`/cows/new?mother=${m}&date=${d}&event=${e}`)} />}
      {open === 'move' && <MoveDialog c={c} onClose={close} />}
      {open === 'retag' && <RetagDialog c={c} onClose={close} />}
      {open === 'dead' && <DeathDialog c={c} onClose={close} />}
      {open === 'more' && (
        <Dialog title={t.cow.more} onClose={close}>
          <div className="grid gap-1">
            <a className="row bg-stone-50" href={`#/money/sell?cow=${id}`}><Icon name="money" />{t.cow.sell}</a>
            <a className="row bg-stone-50" href={`#/check?cow=${id}`}><Icon name="search" />{t.check.title}</a>
            <a className="row bg-stone-50" href={`#/cows/${id}/card`}><Icon name="card" />{t.cow.card}</a>
            <a className="row bg-stone-50" href={`#/cows/${id}/edit`}><Icon name="settings" />{t.cow.edit}</a>
            {female && <button className="row bg-stone-50" onClick={() => setOpen('breed')}><Icon name="heart" />{t.breeding.add}</button>}
            <button className="row bg-stone-50" onClick={() => setOpen('move')}><Icon name="shed" />{t.cow.move}</button>
            <button className="row bg-stone-50" onClick={() => setOpen('retag')}><Icon name="card" />{t.cow.retag}</button>
            <button className="row bg-stone-50 text-brick-700" onClick={() => setOpen('dead')}><Icon name="close" />{t.cow.dead}</button>
          </div>
        </Dialog>
      )}
      {c.status === 'dead' && <div className="mt-5"><ConfirmButton label={t.death.undo} sure={t.death.undo} onConfirm={() => void store.remove('deaths', book.deaths.find((d) => d.cowId === id)!.id)} /></div>}
      {c.sale && <a className="btn-plain mt-5" href={`#/money/sales/${c.sale.sale.id}`}>{t.sale.receipt}</a>}
    </Page>
  );
}

function WeightTab({ c }: { c: CowView }) {
  const { store, book, today } = useFarm();
  const target = c.cow.targetWeight;
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <Panel title={t.weigh.chart} sub={c.gain !== null ? `${t.cow.totalGain} ${c.gain < 0 ? '−' : ''}${kg(Math.abs(c.gain))}` : undefined}>
        {c.weights.length > 1 ? <LineChart label={t.weigh.chart} name={t.cow.weight} format={kg} target={target ? { value: target, name: t.weigh.target } : null} points={c.weights.map((w) => ({ x: daysBetween(c.cow.startDate, w.date), label: shortDate(w.date), value: w.weight }))} /> : <p className="py-6 text-stone-600">{t.weigh.once}</p>}
      </Panel>
      <Panel title={t.cow.tabs.weight}>
        <ul className="divide-y divide-stone-100">
          {[...c.weights].reverse().map((w, i, all) => {
            const prev = all[i + 1], row = book.weights.find((x) => x.cowId === c.cow.id && x.date === w.date);
            return <li key={w.date} className="flex items-center justify-between gap-2 py-2"><span><b className="font-semibold">{kg(w.weight)}</b><span className="block text-sm text-stone-500">{shortDate(w.date)}, {t.weigh[w.method]}</span></span><span className="flex items-center gap-1 text-sm text-stone-600">{prev && `${t.cow.perDay} ${gainText((w.weight - prev.weight) / daysBetween(prev.date, w.date))}`}{row && row.date >= addDays(today, -7) && <button aria-label={`${kg(w.weight)}: ${t.delete}`} className="grid size-11 place-items-center text-stone-500" onClick={() => void store.remove('weights', row.id)}><Icon name="close" size={16} /></button>}</span></li>;
          })}
          {!c.weights.length && <li className="text-stone-600">{t.cow.noWeight}</li>}
        </ul>
      </Panel>
    </div>
  );
}
export const costParts = (cost: CowView['cost']) => [
  { name: t.costs.buy, value: cost.buy, color: series[0] }, { name: t.costs.feed, value: cost.feed, color: series[1] }, { name: t.costs.shared, value: cost.shared, color: series[2] }, { name: `${t.costs.health}${cost.breeding ? `, ${t.costs.breeding}` : ''}`, value: cost.health + cost.breeding, color: series[3] },
];
function CostTab({ c }: { c: CowView }) {
  const care = c.cost.feed + c.cost.health + c.cost.shared, gain = c.gain && c.gain > 0 ? c.gain / 1000 : null;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title={t.costs.title} sub={`${t.total} ${taka(c.total)}`}><Split label={t.costs.title} parts={costParts(c.cost)} format={taka} /><p className="mt-3 text-sm text-stone-500">{t.costs.sharedHelp}</p></Panel>
      <Panel title={t.details}><Rows rows={[
        [t.costs.perKgGain, gain && taka(care / gain)], [t.costs.feedPerKg, gain && c.feedKg ? kg(c.feedKg / gain) : null], [t.costs.eaten, c.feedKg ? kg(c.feedKg) : null], [t.costs.milkIn, c.milkIncome ? taka(c.milkIncome) : null],
        ...(c.sale ? [[t.cow.soldFor, taka(c.sale.price)], [t.costs.sellCost, taka(c.sale.costs)], [(c.profit ?? 0) < 0 ? t.cow.loss : t.cow.profit, taka(Math.abs(c.profit ?? 0))]] as [string, string][] : [[t.cow.even, taka(c.breakEven)]] as [string, string][]),
      ]} /></Panel>
    </div>
  );
}
export function TreatmentRow({ row, showCow }: { row: ReturnType<typeof useFarm>['book']['treatments'][number]; showCow?: boolean }) {
  const { calc, store } = useFarm();
  const [edit, setEdit] = useState(false);
  const c = calc.cowById.get(row.cowId);
  return (
    <li className="py-3">
      <div className="flex items-start gap-3">
        {showCow && c && <a href={`#/cows/${c.cow.id}`}><Avatar cow={c.cow} size={52} /></a>}
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2">{showCow && c && <Tag>{c.cow.tag}</Tag>}<b className="font-semibold">{row.problem}</b><span className={row.status === 'ongoing' ? 'chip-warn' : 'chip-good'}>{t.health[row.status]}</span></p>
          <p className="text-stone-600">{[date(row.date), row.medicine, row.dose, row.days && t.cow.daysN(row.days), row.vet, row.cost && taka(row.cost)].filter(Boolean).join(', ')}</p>
          {row.nextCheck && <p className="text-sm text-stone-600">{t.f.nextCheck} {date(row.nextCheck)}</p>}
          {row.note && <p className="text-sm text-stone-600">{row.note}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            {row.status === 'ongoing' && <button className="btn-soft min-h-11 px-4" onClick={() => { void store.patch('treatments', row, { status: 'recovered', nextCheck: null }); toast(t.saved); }}><Icon name="check" size={18} />{t.health.recovered}</button>}
            <button className="min-h-11 px-3 font-medium text-stone-600" onClick={() => setEdit(true)}>{t.edit}</button>
          </div>
        </div>
      </div>
      {edit && <TreatmentDialog row={row} onClose={() => setEdit(false)} />}
    </li>
  );
}
function HealthTab({ c }: { c: CowView }) {
  const { book } = useFarm();
  const care = book.treatments.filter((x) => x.cowId === c.cow.id).sort((a, b) => b.date.localeCompare(a.date));
  const shots = book.vaccinations.filter((v) => v.cowIds.includes(c.cow.id)).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title={t.cow.tabs.health}>{care.length ? <ul className="divide-y divide-stone-100">{care.map((r) => <TreatmentRow key={r.id} row={r} />)}</ul> : <p className="text-stone-600">{t.health.noneCow}</p>}</Panel>
      <Panel title={t.health.vaccines}>{shots.length ? <Rows rows={shots.map((s) => [book.vaccines.find((v) => v.id === s.vaccineId)?.name ?? '', <>{date(s.date)}{s.next && <span className="block text-sm font-normal text-stone-500">{t.f.next} {date(s.next)}</span>}</>])} /> : <p className="text-stone-600">{t.health.never}</p>}</Panel>
    </div>
  );
}
function MilkTab({ c }: { c: CowView }) {
  const { calc } = useFarm();
  const days = calc.milkDays.filter((d) => d.cows[c.cow.id]).slice(-30);
  if (!days.length) return <Panel><p className="text-stone-600">{t.milk.noneCow}</p></Panel>;
  const total = days.reduce((s, d) => s + milkOf(d.cows[c.cow.id]), 0);
  return (
    <Panel title={t.milk.chart} sub={`${t.milk.total} ${litre(c.milk)}, ${t.cow.perDay} ${litre(total / days.length)}`}>
      <Columns stacked label={t.milk.chart} names={[t.milk.am, t.milk.pm]} format={litre} rows={days.map((d) => ({ label: shortDate(d.date), values: [d.cows[c.cow.id].am, d.cows[c.cow.id].pm] }))} />
    </Panel>
  );
}
function BreedTab({ c, add }: { c: CowView; add?: () => void }) {
  const { book, calc } = useFarm();
  const r = c.repro, events = book.breeding.filter((b) => b.cowId === c.cow.id).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title={t.breeding.state[r.state]} sub={r.due ? t.breeding.due(date(r.due)) : undefined} action={add && <button className="btn-soft shrink-0" onClick={add}><Icon name="plus" />{t.breeding.add}</button>}>
        <Rows rows={[[t.breeding.lastCalving, r.lastCalving && date(r.lastCalving)], [t.breeding.calvings, r.calvings ? t.breeding.times(r.calvings) : null], [t.breeding.services, r.services ? t.breeding.times(r.services) : null], [t.breeding.kind.check, r.state === 'served' ? date(addDays(r.served!, calc.prefs.checkDays)) : null]]} />
      </Panel>
      <Panel title={t.cow.tabs.time}>
        {events.length ? <ul className="divide-y divide-stone-100">{events.map((e) => <li key={e.id} className="py-2.5"><p className="font-semibold">{t.breeding.kind[e.kind]}{e.kind === 'check' && `: ${e.pregnant ? t.breeding.yes : t.breeding.no}`}</p><p className="text-stone-600">{[date(e.date), e.kind === 'service' && t.breeding.method[e.method], e.bull, e.person, e.note].filter(Boolean).join(', ')}</p>{e.calfId && calc.cowById.get(e.calfId) && <a className="inline-flex min-h-11 items-center font-medium text-forest-700 underline underline-offset-4" href={`#/cows/${e.calfId}`}>{t.breeding.calf}</a>}</li>)}</ul> : <p className="text-stone-600">{t.breeding.noneCow}</p>}
      </Panel>
    </div>
  );
}
function InfoTab({ c }: { c: CowView }) {
  const { book, calc } = useFarm();
  const { cow } = c, mother = cow.motherId && calc.cowById.get(cow.motherId), calves = calc.cows.filter((x) => x.cow.motherId === cow.id);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title={t.cow.identity}><Rows rows={[[t.f.breed, t.breed[cow.breed]], [t.f.color, t.color[cow.color]], [t.f.sex, t.sex[cow.sex]], [t.f.category, t.cat[cow.category]], [t.f.birthDate, cow.birthDate && date(cow.birthDate)], [t.f.batchId, book.batches.find((b) => b.id === cow.batchId)?.name], [t.f.motherId, mother && <a className="underline underline-offset-4" href={`#/cows/${mother.cow.id}`}>{t.remind.tag(mother.cow.tag)}</a>], [t.f.father, cow.father], [t.breeding.calf, calves.length ? calves.map((x) => <a key={x.cow.id} className="ml-3 underline underline-offset-4" href={`#/cows/${x.cow.id}`}>{x.cow.tag}</a>) : null], [t.f.targetWeight, cow.targetWeight && kg(cow.targetWeight)], [t.f.targetDate, cow.targetDate && date(cow.targetDate)], ...cow.oldTags.map((o): [string, string] => [t.cow.oldTag(o.tag), date(o.until)]), [t.f.note, cow.note]]} /></Panel>
      {cow.source === 'bought' && <Panel title={t.cow.buying}><Rows rows={[[t.f.startDate, date(cow.startDate)], [t.f.startWeight, cow.startWeight && kg(cow.startWeight)], [t.f.price, taka(cow.price)], [t.f.transport, cow.transport ? taka(cow.transport) : null], [t.f.fee, cow.fee ? taka(cow.fee) : null], [t.f.otherCost, cow.otherCost ? taka(cow.otherCost) : null], [t.f.market, cow.market], [t.f.seller, cow.seller], [t.f.sellerPhone, cow.sellerPhone]]} /></Panel>}
    </div>
  );
}
function TimeTab({ c }: { c: CowView }) {
  const { book } = useFarm();
  const id = c.cow.id, shed = (s: string | null) => book.sheds.find((x) => x.id === s)?.name ?? t.cow.noShed;
  const events: [string, string][] = [
    [c.cow.startDate, c.cow.source === 'born' ? t.event.bornHere : t.event.arrived],
    ...c.cow.places.slice(1).map((p): [string, string] => [p.from, t.event.moved(shed(p.shedId))]),
    ...c.cow.oldTags.map((o): [string, string] => [o.until, t.event.retagged(o.tag)]),
    ...book.weights.filter((w) => w.cowId === id).map((w): [string, string] => [w.date, t.event.weighed(kg(w.weight))]),
    ...book.treatments.filter((x) => x.cowId === id).map((x): [string, string] => [x.date, t.event.treated(x.problem)]),
    ...book.vaccinations.filter((v) => v.cowIds.includes(id)).map((v): [string, string] => [v.date, t.event.vaccinated(book.vaccines.find((x) => x.id === v.vaccineId)?.name ?? '')]),
    ...book.breeding.filter((b) => b.cowId === id).map((b): [string, string] => [b.date, t.breeding.kind[b.kind]]),
    ...(c.sale ? [[c.sale.sale.date, t.event.sold(c.sale.sale.buyer)] as [string, string]] : c.status === 'dead' ? [[c.endDate!, t.event.died] as [string, string]] : []),
  ];
  return <Panel><ol className="relative ml-1.5 border-l-2 border-stone-200">{events.sort((a, b) => b[0].localeCompare(a[0])).map(([d, text], i) => <li key={i} className="relative pb-5 pl-6 last:pb-0"><span className="absolute top-1.5 -left-[7px] size-3 rounded-full bg-lime-500 ring-3 ring-white" /><p className="font-medium">{text}</p><p className="text-sm text-stone-500">{date(d)}</p></li>)}</ol></Panel>;
}

/** To print or show a buyer. Never includes cost or profit. */
export function CowCardPage({ id }: { id: string }) {
  const { calc, book, me, today } = useFarm();
  const c = calc.cowById.get(id);
  if (!c) return <Missing />;
  const shots = book.vaccinations.filter((v) => v.cowIds.includes(id)), care = book.treatments.filter((x) => x.cowId === id);
  return (
    <Page title={t.card.title} back={`/cows/${id}`} actions={<button className="btn-main" onClick={() => print()}><Icon name="print" />{t.print}</button>}>
      <article className="panel mx-auto max-w-2xl">
        <div className="flex flex-wrap items-center gap-6 border-b border-stone-200 pb-5">
          <Avatar cow={c.cow} size={150} />
          <div><Tag big>{c.cow.tag}</Tag><p className="mt-2 text-lg">{t.breed[c.cow.breed]}, {t.sex[c.cow.sex]}{c.cow.birthDate && `, ${age(daysBetween(c.cow.birthDate, today))}`}</p>{c.weight && <p className="text-3xl font-semibold">{kg(c.weight)} <span className="text-lg font-normal text-stone-600">{maund(c.weight, me.farm.maundKg)}</span></p>}{c.lastWeighed && <p className="text-stone-600">{date(c.lastWeighed)}</p>}</div>
        </div>
        {c.meatUntil && <div className="mt-4"><Alert>{t.cow.noMeat(date(c.meatUntil))}</Alert></div>}
        <h2 className="mt-5 text-lg font-semibold">{t.card.health}</h2>
        <Rows rows={[...shots.map((s): [string, string] => [book.vaccines.find((v) => v.id === s.vaccineId)?.name ?? '', date(s.date)]), ...care.map((x): [string, string] => [`${x.problem}${x.medicine ? ` (${x.medicine})` : ''}`, `${date(x.date)}, ${t.health[x.status]}`])]} />
        <h2 className="mt-5 text-lg font-semibold">{t.card.growth}</h2>
        <Rows rows={c.weights.slice(-6).map((w): [string, string] => [date(w.date), kg(w.weight)])} />
        <p className="mt-5 border-t border-stone-200 pt-4 font-medium">{me.farm.name}, {me.user.name}</p>
      </article>
      <p className="no-print mt-3 text-center text-stone-600">{t.card.noCost}</p>
    </Page>
  );
}

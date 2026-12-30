import { useState } from 'react';
import { daysBetween, monthOf, todayDate, type CowView } from '../../../shared/calc.ts';
import { BREEDS, PLACES, type Data, type Row } from '../../../shared/model.ts';
import { bnDigits, date, kg, maund, num, readNumber, t, taka } from '../bn.ts';
import { LineChart } from '../charts.tsx';
import { go, toast, useFarm } from '../farm.ts';
import { DateField, FormDialog, matchTag, RecordForm, type FieldDef, type Values } from '../form.tsx';
import { Alert, Avatar, ConfirmButton, Empty, Icon, Page, Panel, Rows, Stat, Tabs, Tag } from '../ui.tsx';

export const Missing = () => <Page title={t.notFound} back="/">{null}</Page>;
const label = (keys: readonly string[], names: Record<string, string>) => keys.map((k) => [k, names[k]] as const);

export function PlaceChip({ c }: { c: CowView }) {
  if (c.status !== 'active') return <span className={c.status === 'sold' ? 'chip-info' : 'chip-bad'}>{c.status === 'sold' ? t.sold : t.dead}</span>;
  return <span className={c.cow.place === 'main' ? 'chip-good' : 'chip-warn'}>{t.place[c.cow.place]}</span>;
}

const shows = ['all', 'main', 'quarantine', 'booked', 'sold', 'dead'] as const;
type Show = (typeof shows)[number];
export function Cows({ show: first }: { show: string | null }) {
  const { calc } = useFarm();
  const [show, setShow] = useState<Show>(shows.find((s) => s === first) ?? 'all'), [q, setQ] = useState(''), [booking, setBooking] = useState<CowView | null>(null);
  const lists: Record<Show, CowView[]> = { all: calc.active, main: calc.main, quarantine: calc.quarantine, booked: calc.booked, sold: calc.cows.filter((c) => c.status === 'sold'), dead: calc.cows.filter((c) => c.status === 'dead') };
  const names: Record<Show, string> = { all: t.all, ...t.place, booked: t.booked, sold: t.sold, dead: t.dead };
  const list = lists[show].filter((c) => matchTag(c, q)), add = <a className="btn-main" href="#/cows/new"><Icon name="plus" />{t.cow.add}</a>;
  if (!calc.cows.length) return <Page title={t.nav.cows}><Empty title={t.cow.empty} sub={t.home.noneSub}>{add}</Empty></Page>;
  return (
    <Page title={t.nav.cows} sub={t.cow.count(calc.active.length)} actions={<>{calc.toWeigh.length > 0 && <a className="btn-plain" href="#/weigh"><Icon name="scale" />{t.weigh.title}</a>}{add}</>}>
      <div className="relative mb-3"><span className="absolute top-3.5 left-4 text-stone-500"><Icon name="search" /></span><input className="field border-white bg-white pl-12" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.cow.search} aria-label={t.cow.search} autoComplete="off" /></div>
      <div className="mb-4"><Tabs label={t.f.place} value={show} onChange={setShow} options={shows.filter((s) => s !== 'dead' || lists.dead.length).map((s) => [s, `${names[s]} ${num(lists[s].length)}`] as const)} /></div>
      {!list.length ? <Empty title={t.cow.emptyFilter} /> : (
        <ul className="grid gap-3">{list.map((c) => (
          <li key={c.cow.id} className="relative flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl bg-white p-4 transition-colors hover:bg-stone-50 sm:px-5">
            <a href={`#/cows/${c.cow.id}`} className="flex min-w-0 flex-1 basis-full items-center gap-4 after:absolute after:inset-0 after:rounded-2xl sm:basis-52">
              <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><Tag>{c.cow.tag}</Tag><PlaceChip c={c} />{c.status === 'active' && c.cow.booking && <span className="chip-info">{t.booking.by(c.cow.booking.name)}</span>}</span><span className="mt-1 block text-sm text-stone-600">{t.breed[c.cow.breed]}, {t.sex[c.cow.sex]}</span></span>
              <Avatar cow={c.cow} size={56} />
            </a>
            <span className="w-28"><span className="block text-sm text-stone-600">{t.cow.bought}</span><b className="font-semibold">{taka(c.cow.price)}</b></span>
            {c.cow.sale ? <span className="w-28"><span className="block text-sm text-stone-600">{t.money.sales}</span><b className="font-semibold">{taka(c.cow.sale.price)}</b></span>
              : <span className="w-28"><span className="block text-sm text-stone-600">{t.cow.now}</span><b className="font-semibold">{c.weight ? kg(c.weight) : '—'}</b></span>}
            {c.status === 'active' && <button className="btn-soft relative z-1 min-h-11 w-full px-5 sm:w-40" onClick={() => setBooking(c)}>{c.cow.booking ? t.booking.see : t.booking.add}</button>}
          </li>
        ))}</ul>
      )}
      {booking && <BookingDialog c={booking} onClose={() => setBooking(null)} />}
    </Page>
  );
}

export function CowEdit({ id }: { id?: string }) {
  const { calc, book, store, today } = useFarm();
  const c = id ? calc.cowById.get(id) : undefined;
  if (id && !c) return <Missing />;
  const back = id ? `/cows/${id}` : '/cows';
  const fields: FieldDef[] = [
    { key: 'tag', required: true, half: true }, { key: 'boughtOn', type: 'date', required: true, half: true, past: true },
    { key: 'price', type: 'money', half: true, label: t.cow.buyPrice }, { key: 'startWeight', type: 'kg', blank: true, half: true },
    { key: 'breed', type: 'select', required: true, half: true, options: label(BREEDS, t.breed) }, { key: 'sex', type: 'segment', half: true, options: label(['male', 'female'], t.sex) },
    { key: 'place', type: 'segment', half: true, options: label(PLACES, t.place) }, { key: 'seller', half: true, placeholder: t.optional },
    { key: 'routine', type: 'area', placeholder: t.cow.routinePh, hint: t.cow.routineHelp }, { key: 'photo', type: 'photo' }, { key: 'note', type: 'area' },
  ];
  const initial: Values = c?.cow ?? { tag: '', photo: null, breed: 'deshi', sex: 'male', boughtOn: today, price: 0, startWeight: null, seller: '', place: 'quarantine', placeSince: today, routine: '', note: '', booking: null, sale: null, death: null };
  async function remove() {
    for (const w of book.weights) if (w.cowId === id) await store.remove('weights', w.id);
    for (const m of c!.medical) await dropMedical(store, m, id!);
    await store.remove('cows', id!);
    go('/cows');
  }
  return (
    <Page title={c ? t.cow.edit : t.cow.add} back={back}>
      <div className="panel mx-auto max-w-3xl">
        <RecordForm fields={fields} initial={initial} onSave={async (v) => {
          if (calc.cows.some((x) => x.cow.id !== id && x.cow.tag.toLowerCase() === v.tag.toLowerCase())) return { tag: t.cow.tagTaken };
          const { id: _i, rev: _r, deleted: _d, ...data } = v;
          if (!c) data.placeSince = v.boughtOn; else if (v.place !== c.cow.place) data.placeSince = today;
          const saved = await store.save('cows', id ?? null, data as Data['cows']);
          toast(t.saved); go(`/cows/${saved}`);
        }} />
      </div>
      {c && <div className="mx-auto mt-5 flex max-w-3xl flex-wrap items-center justify-between gap-3"><p className="min-w-0 flex-1 basis-64 text-stone-600">{t.cow.deleteHelp}</p><ConfirmButton label={t.delete} sure={t.sureDelete} onConfirm={() => void remove()} /></div>}
    </Page>
  );
}

type Open = 'weigh' | 'medical' | 'booking' | 'sale' | 'dead' | 'routine' | null;
export function CowPage({ id }: { id: string }) {
  const { calc, me, store, today } = useFarm();
  const [open, setOpen] = useState<Open>(null), [weight, setWeight] = useState<Row<'weights'> | null>(null), [care, setCare] = useState<Row<'medical'> | null>(null);
  const c = calc.cowById.get(id);
  if (!c) return <Missing />;
  const { cow } = c, on = c.status === 'active', close = () => setOpen(null), { sale, booking } = cow, diff = sale ? sale.price - cow.price : 0;
  return (
    <Page title="" back="/cows">
      <section className={`-mt-6 grid items-center gap-x-8 gap-y-5 ${cow.photo ? 'lg:grid-cols-[280px_minmax(0,1fr)]' : ''}`}>
        {cow.photo && <img src={cow.photo} alt="" className="aspect-square w-full max-w-72 rounded-2xl object-cover" />}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5"><h1><Tag big>{cow.tag}</Tag></h1><PlaceChip c={c} />{on && booking && <span className="chip-info">{t.booked}</span>}</div>
          <p className="mt-2 text-lg text-stone-600">{t.breed[cow.breed]}, {t.sex[cow.sex]}{on && `, ${t.place[cow.place]} ${t.cow.since(Math.max(0, daysBetween(cow.placeSince, today)))}`}</p>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-3"><span className="text-6xl leading-tight font-semibold">{c.weight ? kg(c.weight) : '—'}</span>{c.weight ? <span className="text-lg text-stone-600">{maund(c.weight, me.farm.maundKg)}, {date(c.lastWeighed!)}</span> : <span className="text-stone-600">{t.f.weight}: {t.cow.noWeight}</span>}</p>
          {on && <div className="mt-4 flex flex-wrap gap-2.5">
            <button className="btn-main" onClick={() => setOpen('weigh')}><Icon name="scale" />{t.weigh.add}</button>
            <button className="btn-plain" onClick={() => setOpen('medical')}><Icon name="health" />{t.medical.add}</button>
            <button className="btn-plain" onClick={() => setOpen('booking')}>{booking ? t.booking.see : t.booking.add}</button>
            <button className="btn-lime" onClick={() => setOpen('sale')}>{t.sale.add}</button>
            {cow.place === 'quarantine' && <button className="btn-plain" onClick={() => { void store.patch('cows', cow, { place: 'main', placeSince: today }); toast(t.cow.toMainDone); }}><Icon name="shed" />{t.cow.toMain}</button>}
          </div>}
        </div>
      </section>
      <div className="panel mt-6 grid grid-cols-2 gap-5 lg:grid-cols-4">
        <Stat label={t.cow.bought} value={cow.price ? taka(cow.price) : t.cow.noWeight} sub={date(cow.boughtOn)} />
        <Stat label={t.cow.startWeight} value={cow.startWeight ? kg(cow.startWeight) : t.cow.noWeight} />
        <Stat label={c.gain !== null && c.gain < 0 ? t.cow.lost : t.cow.gain} value={c.gain === null ? '—' : kg(Math.abs(c.gain))} tone={c.gain !== null && c.gain < 0 ? 'bad' : undefined} />
        <Stat label={on ? t.cow.onFarm : t.cow.wasOnFarm} value={t.cow.days(c.days)} />
      </div>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        {sale && <Panel title={t.sale.box} className="lg:col-span-2" action={<button className="btn-soft shrink-0" onClick={() => setOpen('sale')}>{t.edit}</button>}>
          <div className="grid gap-5 sm:grid-cols-3"><Stat label={t.money.sales} value={taka(sale.price)} sub={date(sale.date)} /><Stat label={t.sale.weight.split(' (')[0]} value={sale.weight ? kg(sale.weight) : t.cow.noWeight} /><Stat label={diff < 0 ? t.sale.less : t.sale.diff} value={taka(Math.abs(diff))} tone={diff < 0 ? 'bad' : 'good'} sub={t.sale.diffHelp} /></div>
          {(sale.buyer || sale.phone) && <p className="mt-4 text-stone-600">{t.f.buyer}: {[sale.buyer, bnDigits(sale.phone)].filter(Boolean).join(', ')}</p>}
        </Panel>}
        {on && booking && <Panel title={t.booked} className="lg:col-span-2" action={<button className="btn-soft shrink-0" onClick={() => setOpen('booking')}>{t.edit}</button>}>
          <Rows rows={[[t.booking.name, booking.name], [t.f.phone, bnDigits(booking.phone)], [t.f.date, date(booking.date)], [t.booking.price.split(' (')[0], booking.price ? taka(booking.price) : ''], [t.f.advance.split(' (')[0], booking.advance ? taka(booking.advance) : ''], [t.f.note, booking.note]]} />
        </Panel>}
        <Panel title={t.f.weight.split(' (')[0]} action={on && <button className="btn-soft shrink-0" onClick={() => setOpen('weigh')}>{t.add}</button>}>
          {c.weights.length > 1 && <LineChart label={t.f.weight} name={t.f.weight} format={kg} points={c.weights.map((w) => ({ x: Date.parse(w.date), label: date(w.date), value: w.weight }))} />}
          {!c.weights.length && <p className="text-stone-600">{t.weigh.none}</p>}
          <ul className="divide-y divide-stone-100">{c.weights.map((w, i) => {
            const change = i ? w.weight - c.weights[i - 1].weight : null;
            return <li key={i} className="flex min-h-14 items-center justify-between gap-3 py-2"><span><b className="font-semibold">{kg(w.weight)}</b><span className="block text-sm text-stone-600">{date(w.date)}{w.from !== 'monthly' && `, ${t.weigh[w.from]}`}</span></span><span className="flex items-center gap-2">{change !== null && change !== 0 && <span className={`text-sm ${change < 0 ? 'text-brick-700' : 'text-stone-600'}`}>{change < 0 ? t.weigh.down(kg(-change)) : t.weigh.up(kg(change))}</span>}{w.row && <button className="min-h-11 px-2 font-medium text-stone-600" onClick={() => setWeight(w.row!)}>{t.edit}</button>}</span></li>;
          }).reverse()}</ul>
        </Panel>
        <div className="grid gap-4">
          <Panel title={t.medical.title} action={on && <button className="btn-soft shrink-0" onClick={() => setOpen('medical')}>{t.add}</button>}>
            {c.medical.length ? <ul className="divide-y divide-stone-100">{c.medical.map((m) => <li key={m.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0"><span className="min-w-0"><span className="flex flex-wrap items-center gap-2"><b className="font-semibold">{m.name}</b><span className={m.kind === 'vaccine' ? 'chip-good' : 'chip-warn'}>{t.medical.kind[m.kind]}</span></span><span className="block text-stone-600">{date(m.date)}{m.next && `, ${t.medical.next(date(m.next))}`}</span>{m.note && <span className="block text-sm text-stone-600">{m.note}</span>}</span><button className="min-h-11 shrink-0 px-2 font-medium text-stone-600" onClick={() => setCare(m)}>{t.edit}</button></li>)}</ul> : <p className="text-stone-600">{t.medical.none}</p>}
          </Panel>
          {on && <Panel title={t.cow.routine} sub={t.cow.routineHelp} action={<button className="btn-soft shrink-0" onClick={() => setOpen('routine')}>{cow.routine ? t.edit : t.add}</button>}><p className={`whitespace-pre-line ${cow.routine ? 'text-lg' : 'text-stone-600'}`}>{cow.routine || t.cow.routineNone}</p></Panel>}
          {(cow.seller || cow.note || cow.death) && <Panel title={t.cow.info}><Rows rows={[[t.f.seller, cow.seller], [t.f.note, cow.note], [t.dead, cow.death && [date(cow.death.date), cow.death.cause].filter(Boolean).join(', ')]]} /></Panel>}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <a className="btn-plain" href={`#/cows/${id}/edit`}>{t.cow.change}</a>
        {on && <button className="btn-plain" onClick={() => setOpen('dead')}>{t.cow.dead}</button>}
        {sale && <ConfirmButton label={t.sale.undo} sure={t.sale.sureUndo} onConfirm={() => void store.patch('cows', cow, { sale: null })} />}
        {cow.death && <ConfirmButton label={t.cow.undoDead} sure={t.cow.undoDead} onConfirm={() => void store.patch('cows', cow, { death: null })} />}
      </div>
      {(open === 'weigh' || weight) && <WeighDialog c={c} row={weight} onClose={() => { close(); setWeight(null); }} />}
      {(open === 'medical' || care) && <MedicalDialog c={c} row={care} onClose={() => { close(); setCare(null); }} />}
      {open === 'booking' && <BookingDialog c={c} onClose={close} />}
      {open === 'sale' && <SaleDialog c={c} onClose={close} />}
      {open === 'routine' && <FormDialog title={t.cow.routine} onClose={close} initial={{ routine: cow.routine }} fields={[{ key: 'routine', type: 'area', placeholder: t.cow.routinePh, hint: t.cow.routineHelp }]} onSave={(v) => store.patch('cows', cow, { routine: v.routine })} />}
      {open === 'dead' && <FormDialog title={t.cow.dead} onClose={close} initial={{ date: today, cause: '' }} fields={[{ key: 'date', type: 'date', required: true, past: true, hint: t.cow.deadHelp }, { key: 'cause', placeholder: t.optional }]} onSave={(v) => store.patch('cows', cow, { death: { date: v.date, cause: v.cause }, booking: null })} />}
    </Page>
  );
}

// ---------- small forms ----------
function WeighDialog({ c, row, onClose }: { c: CowView; row: Row<'weights'> | null; onClose: () => void }) {
  const { store, today } = useFarm();
  return <FormDialog title={row ? t.weigh.edit : t.weigh.add} onClose={onClose} initial={row ?? { weight: null, date: today }} fields={[{ key: 'weight', type: 'kg', required: true }, { key: 'date', type: 'date', required: true, past: true }]}
    onSave={async (v) => {
      if (v.date < c.cow.boughtOn) return { date: t.weigh.before };
      // A second weight on the same day corrects the first.
      const same = row ?? c.weights.find((w) => w.row && w.date === v.date)?.row;
      await store.save('weights', same?.id ?? null, { cowId: c.cow.id, date: v.date, weight: v.weight }); toast(t.saved);
    }}
    footer={row && <ConfirmButton label={t.delete} sure={t.sureDelete} onConfirm={() => { void store.remove('weights', row.id); onClose(); }} />} />;
}

type Store = ReturnType<typeof useFarm>['store'];
/** Takes one cow out of a medical record, and deletes the record when no cow is left in it. */
const dropMedical = (store: Store, m: Row<'medical'>, cowId: string) => { const cowIds = m.cowIds.filter((x) => x !== cowId); return cowIds.length ? store.patch('medical', m, { cowIds }) : store.remove('medical', m.id); };
function MedicalDialog({ c, row, onClose }: { c: CowView; row: Row<'medical'> | null; onClose: () => void }) {
  const { store, today, calc } = useFarm();
  const fields: FieldDef[] = [
    { key: 'kind', type: 'segment', options: label(['vaccine', 'treatment'], t.medical.kind) },
    { key: 'name', label: t.medical.name, required: true, placeholder: t.medical.namePh },
    { key: 'date', type: 'date', required: true, half: true, past: true }, { key: 'next', type: 'date', half: true }, { key: 'note', type: 'area' },
    ...(!row ? [{ key: 'whole', type: 'toggle', label: t.medical.whole, hint: t.medical.wholeHelp(calc.active.length) } as FieldDef] : []),
  ];
  return <FormDialog title={row ? t.medical.edit : t.medical.add} wide onClose={onClose} initial={row ?? { kind: 'vaccine', name: '', date: today, next: null, note: '', whole: false }}
    fields={fields}
    extra={() => row && row.cowIds.length > 1 && <Alert tone="info">{t.medical.shared(row.cowIds.length)}</Alert>}
    onSave={async (v) => {
      if (v.next && v.next <= v.date) return { next: t.badNumber };
      await store.save('medical', row?.id ?? null, { cowIds: row?.cowIds ?? (v.whole ? calc.active.map((x) => x.cow.id) : [c.cow.id]), kind: v.kind, name: v.name.slice(0, 100), date: v.date, next: v.next, note: v.note }); toast(t.saved);
    }}
    footer={row && <ConfirmButton label={t.delete} sure={t.sureDelete} onConfirm={() => { void dropMedical(store, row, c.cow.id); onClose(); }} />} />;
}

export function BookingDialog({ c, onClose }: { c: CowView; onClose: () => void }) {
  const { store, today } = useFarm(), old = c.cow.booking;
  return <FormDialog title={t.booking.title(c.cow.tag)} onClose={onClose} initial={old ?? { name: '', phone: '', price: 0, advance: 0, date: today, note: '' }}
    fields={[{ key: 'name', label: t.booking.name, required: true }, { key: 'phone', type: 'phone' }, { key: 'price', type: 'money', half: true, label: t.booking.price }, { key: 'advance', type: 'money', half: true }, { key: 'date', type: 'date', required: true, past: true }, { key: 'note', type: 'area' }]}
    onSave={async (v) => { if (v.price && v.advance > v.price) return { advance: t.booking.tooMuch }; await store.patch('cows', c.cow, { booking: { ...(v as NonNullable<Data['cows']['booking']>), name: v.name.slice(0, 100) } }); toast(t.saved); }}
    footer={old && <ConfirmButton label={t.booking.cancel} sure={t.booking.sureCancel} onConfirm={() => { void store.patch('cows', c.cow, { booking: null }); toast(t.booking.cancelled); onClose(); }} />} />;
}
function SaleDialog({ c, onClose }: { c: CowView; onClose: () => void }) {
  const { store, today } = useFarm(), { sale, booking } = c.cow;
  return <FormDialog title={t.sale.title(c.cow.tag)} onClose={onClose} initial={sale ?? { price: booking?.price ?? 0, weight: null, date: today, buyer: booking?.name ?? '', phone: booking?.phone ?? '' }}
    fields={[{ key: 'price', type: 'money', required: true, label: t.sale.price, hint: !sale && booking?.advance ? t.sale.advanceNote(taka(booking.advance)) : undefined }, { key: 'weight', type: 'kg', blank: true, label: t.sale.weight, placeholder: c.weight ? t.weigh.last(kg(c.weight), date(c.lastWeighed!)) : undefined }, { key: 'date', type: 'date', required: true, past: true }, { key: 'buyer', half: true }, { key: 'phone', type: 'phone', half: true }]}
    onSave={async (v) => { if (v.date < c.cow.boughtOn) return { date: t.weigh.before }; await store.patch('cows', c.cow, { sale: { date: v.date, price: v.price, weight: v.weight || null, buyer: v.buyer, phone: v.phone } }); toast(t.sale.done); }} />;
}

/** All cows that have no weight this month, on one page. */
export function Weigh() {
  const { calc, store, today } = useFarm();
  const [day, setDay] = useState(today), [typed, setTyped] = useState<Record<string, string>>({}), [bad, setBad] = useState<string[]>([]), [busy, setBusy] = useState(false);
  const filled = calc.toWeigh.filter((c) => typed[c.cow.id]?.trim());
  async function save() {
    const wrong = filled.filter((c) => { const n = readNumber(typed[c.cow.id]); return !n || n > 5000 || day < c.cow.boughtOn; }).map((c) => c.cow.id);
    setBad(wrong);
    if (wrong.length || !day || day > todayDate()) return;
    setBusy(true);
    for (const c of filled) await store.save('weights', c.weights.find((w) => w.row && w.date === day)?.row?.id ?? null, { cowId: c.cow.id, date: day, weight: Math.round(readNumber(typed[c.cow.id])! * 1000) });
    setTyped({}); setBusy(false); toast(t.saved);
    if (monthOf(day) === monthOf(today) && filled.length === calc.toWeigh.length) go('/cows');
  }
  return (
    <Page title={t.weigh.title} back="/cows" sub={calc.toWeigh.length ? t.weigh.help : undefined}>
      {!calc.toWeigh.length ? <Empty title={t.home.weighAll} /> : (
        <form className="panel mx-auto max-w-2xl" noValidate onSubmit={(e) => { e.preventDefault(); if (!busy) void save(); }}>
          <DateField label={t.f.date} value={day} max={today} onChange={setDay} error={day > today ? t.errors.future : undefined} />
          <ul className="mt-4 divide-y divide-stone-100">{calc.toWeigh.map((c) => {
            const wrong = bad.includes(c.cow.id);
            return <li key={c.cow.id} className="py-3"><label className="flex items-center gap-4"><span className="min-w-0 flex-1"><Tag>{c.cow.tag}</Tag><span className="mt-0.5 block text-sm text-stone-600">{c.weight ? t.weigh.last(kg(c.weight), date(c.lastWeighed!)) : t.weigh.none}</span></span><Avatar cow={c.cow} size={48} /><input className="field w-32 text-right" inputMode="decimal" maxLength={8} placeholder={t.kg} aria-label={`${t.medical.tags(c.cow.tag)} ${t.f.weight}`} aria-invalid={wrong} value={typed[c.cow.id] ?? ''} onChange={(e) => setTyped({ ...typed, [c.cow.id]: e.target.value })} /></label>{wrong && <p role="alert" className="mt-1 text-right text-sm font-medium text-brick-700">{day < c.cow.boughtOn ? t.weigh.before : t.badNumber}</p>}</li>;
          })}</ul>
          <button className="btn-main mt-4 w-full" disabled={!filled.length || busy}>{filled.length ? t.weigh.saveN(filled.length) : t.save}</button>
        </form>
      )}
    </Page>
  );
}

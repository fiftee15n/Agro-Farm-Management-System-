import { useState, type ReactNode } from 'react';
import { addDays, daysBetween, daysInMonth, milkOf, type CowView, paidOn } from '../../../shared/calc.ts';
import { MARKS, type Data, type Row } from '../../../shared/model.ts';
import feedImg from '../assets/feed.webp';
import milkImg from '../assets/milk.webp';
import staffImg from '../assets/staff.webp';
import { date, gainText, kg, litre, longDay, monthName, num, qty, readNumber, shortDate, t, taka, typed, units } from '../bn.ts';
import { Columns } from '../charts.tsx';
import { toast, useFarm } from '../farm.ts';
import { DateField, FormDialog, CowLine, type Values } from '../form.tsx';
import { Alert, Bar, ConfirmButton, Dialog, Empty, Icon, Page, Panel, type IconName } from '../ui.tsx';
import { options } from './cowForms.tsx';

export function LinkRow({ to, icon, title, sub, end }: { to: string; icon: IconName; title: string; sub?: ReactNode; end?: ReactNode }) {
  return (
    <a href={`#${to}`} className="row min-h-18">
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-stone-100 text-forest-700"><Icon name={icon} size={22} /></span>
      <span className="min-w-0 flex-1"><span className="block text-[17px] font-semibold">{title}</span>{sub && <span className="block text-stone-600">{sub}</span>}</span>
      {end}<Icon name="arrow" size={18} />
    </a>
  );
}

export function Work() {
  const { calc, book, today } = useFarm();
  const sheds = book.sheds.filter((s) => calc.active.some((c) => c.shedId === s.id));
  const fed = sheds.filter((s) => book.feedings.some((f) => f.shedId === s.id && f.date === today)).length;
  const milk = calc.milkDays.find((d) => d.date === today), marks = book.attendance.find((a) => a.date === today), staff = book.staff.filter((s) => s.active);
  const weigh = calc.reminders.find((r) => r.kind === 'weigh')?.cowIds.length ?? 0, sick = calc.active.filter((c) => c.sick).length;
  const done = <span className="chip-good">{t.done}</span>;
  return (
    <Page title={t.work.title} sub={longDay(today)}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel p-3!">
          <LinkRow to="/work/feed" icon="feed" title={t.work.feed} sub={t.work.feedDone(fed, sheds.length)} end={sheds.length > 0 && fed === sheds.length && done} />
          <LinkRow to="/work/milk" icon="milk" title={t.work.milk} sub={milk ? t.work.milkDone(litre(milk.total)) : t.work.notYet} end={milk && milk.am > 0 && milk.pm > 0 && done} />
          <LinkRow to="/work/attendance" icon="people" title={t.work.attendance} sub={marks ? t.work.attendanceDone(staff.filter((s) => ['present', 'half'].includes(marks.marks[s.id])).length, staff.length) : t.work.notYet} end={marks && done} />
          <LinkRow to="/work/weigh" icon="scale" title={t.work.weigh} sub={t.work.weighDue(weigh)} />
        </div>
        <div className="panel p-3!">
          <LinkRow to="/health" icon="health" title={t.work.health} sub={t.work.healthNow(sick)} />
          <LinkRow to="/breeding" icon="heart" title={t.work.breeding} sub={t.work.breedingNow(calc.active.filter((c) => c.repro.state === 'pregnant').length)} />
          <LinkRow to="/work/tasks" icon="list" title={t.work.tasks} sub={t.work.tasksLeft(book.tasks.filter((x) => !x.done).length)} />
          <LinkRow to="/reminders" icon="bell" title={t.remind.title} sub={calc.reminders.length ? t.home.todoCount(calc.reminders.length) : t.remind.none} />
        </div>
      </div>
    </Page>
  );
}

const input = 'field px-3 text-right';
type Line = { itemId: string; text: string };
/** Pick feeds and how much of each. Used for plans, mixes and daily changes. */
export function LinesDialog({ title, help, items, initial, label, onSave, onClose }: { title: string; help?: string; items: Row<'items'>[]; initial: { itemId: string; qty: number }[]; label: string; onSave: (lines: { itemId: string; qty: number }[]) => Promise<void>; onClose: () => void }) {
  const [lines, setLines] = useState<Line[]>(initial.length ? initial.map((l) => ({ itemId: l.itemId, text: typed(l.qty, 1000) })) : [{ itemId: items[0]?.id ?? '', text: '' }]);
  const [bad, setBad] = useState('');
  const set = (i: number, x: Partial<Line>) => setLines(lines.map((l, j) => (j === i ? { ...l, ...x } : l)));
  async function save() {
    const out = new Map<string, number>();
    for (const l of lines) { const n = readNumber(l.text); if (n === null) continue; if (Number.isNaN(n) || n > 1e6) return setBad(t.badNumber); if (n > 0) out.set(l.itemId, (out.get(l.itemId) ?? 0) + Math.round(n * 1000)); }
    await onSave([...out].map(([itemId, q]) => ({ itemId, qty: q })));
    toast(t.saved); onClose();
  }
  return (
    <Dialog title={title} onClose={onClose} wide>
      {help && <p className="-mt-2 mb-4 text-stone-600">{help}</p>}
      {items.length ? (
        <form noValidate className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void save(); }}>
          {bad && <Alert>{bad}</Alert>}
          <div className="grid grid-cols-[minmax(0,1fr)_110px_44px] gap-2 text-sm font-semibold"><span>{t.f.itemId}</span><span>{label}</span></div>
          {lines.map((l, i) => (
            <div key={i} className="grid grid-cols-[minmax(0,1fr)_110px_44px] gap-2">
              <select className="field px-3" aria-label={t.f.itemId} value={l.itemId} onChange={(e) => set(i, { itemId: e.target.value })}>{items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
              <input className={input} aria-label={label} inputMode="decimal" value={l.text} onChange={(e) => set(i, { text: e.target.value })} />
              <button type="button" className="grid place-items-center text-stone-500" aria-label={t.delete} onClick={() => setLines(lines.filter((_, j) => j !== i))}><Icon name="close" size={18} /></button>
            </div>
          ))}
          <button type="button" className="btn-soft justify-self-start" onClick={() => setLines([...lines, { itemId: items.find((x) => !lines.some((l) => l.itemId === x.id))?.id ?? items[0].id, text: '' }])}>{t.feed.addLine}</button>
          <button className="btn-main mt-1">{t.save}</button>
        </form>
      ) : <div className="grid gap-4"><p>{t.feed.noItems}</p><a className="btn-main" href="#/stock">{t.stock.title}</a></div>}
    </Dialog>
  );
}

export function PlanDialog({ shedId, onClose }: { shedId: string; onClose: () => void }) {
  const { book, store } = useFarm();
  const plan = book.plans.find((p) => p.shedId === shedId);
  return <LinesDialog title={`${t.feed.plan}: ${book.sheds.find((s) => s.id === shedId)?.name}`} help={t.feed.planHelp} label={t.feed.perCow} items={book.items.filter((i) => i.kind === 'feed' || i.kind === 'mix')} initial={(plan?.lines ?? []).map((l) => ({ itemId: l.itemId, qty: l.perCow }))} onClose={onClose}
    onSave={async (lines) => { await store.save('plans', plan?.id ?? null, { shedId, lines: lines.map((l) => ({ itemId: l.itemId, perCow: l.qty })) }); }} />;
}
const headsOn = (cows: CowView[], shedId: string, d: string) => cows.filter((c) => c.cow.startDate <= d && (!c.endDate || d < c.endDate) && [...c.cow.places].reverse().find((p) => p.from <= d)?.shedId === shedId).length;

export function Feed() {
  const { calc, book, today, store } = useFarm();
  const [day, setDay] = useState(today), [plan, setPlan] = useState<string | null>(null), [change, setChange] = useState<string | null>(null);
  const sheds = book.sheds.map((s) => ({ shed: s, heads: headsOn(calc.cows, s.id, day), plan: book.plans.find((p) => p.shedId === s.id && p.lines.length), done: book.feedings.find((f) => f.shedId === s.id && f.date === day) })).filter((s) => s.heads);
  const planned = (shedId: string, d: string) => (book.plans.find((p) => p.shedId === shedId)?.lines ?? []).map((l) => ({ itemId: l.itemId, qty: l.perCow * headsOn(calc.cows, shedId, d) }));
  const give = (shedId: string, d: string) => store.save('feedings', null, { shedId, date: d, lines: planned(shedId, d) });
  const waiting = sheds.filter((s) => s.plan && !s.done);
  const missed = book.sheds.filter((s) => book.plans.some((p) => p.shedId === s.id && p.lines.length)).flatMap((s) => [7, 6, 5, 4, 3, 2, 1].map((n) => ({ id: s.id, d: addDays(today, -n) }))).filter((m) => headsOn(calc.cows, m.id, m.d) && !book.feedings.some((f) => f.shedId === m.id && f.date === m.d));
  const item = (id: string) => book.items.find((i) => i.id === id);
  const show = (lines: Data['feedings']['lines']) => <ul className="my-4 grid gap-2 sm:grid-cols-2">{lines.map((l) => <li key={l.itemId} className="flex justify-between rounded-[12px] bg-stone-50 px-4 py-2.5"><span className="text-stone-600">{item(l.itemId)?.name}</span><b className="font-semibold">{qty(l.qty, item(l.itemId)?.unit ?? 'kg')}</b></li>)}</ul>;
  return (
    <Page title={t.feed.title} back="/work" actions={waiting.length > 1 && <button className="btn-main" onClick={async () => { for (const s of waiting) await give(s.shed.id, day); toast(t.saved); }}><Icon name="check" />{t.feed.allPlan}</button>}>
      {missed.length > 0 && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-100 p-4 pl-5 text-amber-700"><p className="font-medium">{t.feed.missed(new Set(missed.map((m) => m.d)).size)}</p><button className="btn-plain" onClick={async () => { for (const m of missed) await give(m.id, m.d); toast(t.saved); }}>{t.feed.fillMissed}</button></div>}
      <div className="mb-4 max-w-xs"><DateField label={t.f.date} value={day} max={today} onChange={(d) => setDay(d && d <= today ? d : today)} /></div>
      {!sheds.length && <Empty image={feedImg} title={t.feed.noSheds}><a className="btn-main" href="#/cows">{t.nav.cows}</a></Empty>}
      <div className="grid gap-4 lg:grid-cols-2">
        {sheds.map(({ shed, heads, plan: p, done }) => {
          const lines = done?.lines ?? planned(shed.id, day);
          return (
            <Panel key={shed.id} title={shed.name} sub={t.cow.count(heads)} action={done ? <span className="chip-good">{t.feed.given}</span> : p && <span className="font-medium text-stone-600">{taka(lines.reduce((s, l) => s + l.qty * calc.priceOf(l.itemId), 0))}</span>}>
              {!done && !p ? <><p className="my-4 text-stone-600">{t.feed.noPlan}</p><button className="btn-main" onClick={() => setPlan(shed.id)}>{t.feed.setPlan}</button></> : (
                <>
                  {show(lines)}
                  <div className="flex flex-wrap gap-2.5">
                    {!done && <button className="btn-main" onClick={async () => { await give(shed.id, day); toast(t.saved); }}><Icon name="check" />{t.feed.asPlan}</button>}
                    <button className="btn-soft" onClick={() => setChange(shed.id)}>{t.feed.change}</button>
                    {done ? <ConfirmButton label={t.feed.undo} sure={t.sureDelete} onConfirm={() => void store.remove('feedings', done.id)} /> : <button className="btn-soft" onClick={() => setPlan(shed.id)}>{t.feed.plan}</button>}
                  </div>
                </>
              )}
            </Panel>
          );
        })}
      </div>
      {plan && <PlanDialog shedId={plan} onClose={() => setPlan(null)} />}
      {change && (() => { const s = sheds.find((x) => x.shed.id === change)!; return <LinesDialog title={`${s.shed.name}, ${shortDate(day)}`} help={t.feed.forCows(s.heads)} label={t.f.qty} items={book.items.filter((i) => i.kind === 'feed' || i.kind === 'mix')} initial={s.done?.lines ?? planned(change, day)} onClose={() => setChange(null)} onSave={async (lines) => { await store.save('feedings', s.done?.id ?? null, { shedId: change, date: day, lines }); }} />; })()}
    </Page>
  );
}

export function Weigh() {
  const { calc, book, today, store } = useFarm();
  const [shed, setShed] = useState(calc.active.find((c) => c.cow.category === 'fattening')?.shedId ?? book.sheds[0]?.id ?? ''), [day, setDay] = useState(today), [text, setText] = useState<Record<string, string>>({});
  const cows = calc.active.filter((c) => c.shedId === (shed || null) && c.cow.startDate <= day).sort((a, b) => a.cow.tag.localeCompare(b.cow.tag, 'bn', { numeric: true }));
  const ready = cows.map((c) => ({ c, n: readNumber(text[c.cow.id] ?? '') })).filter((x) => x.n !== null);
  const bad = ready.some((x) => !(x.n! > 0 && x.n! < 3000));
  return (
    <Page title={t.weigh.shed} back="/work">
      <div className="mb-4 grid max-w-xl gap-4 sm:grid-cols-2">
        <label className="block text-[15px] font-semibold">{t.f.shedId}<select className="field mt-1.5 border-white bg-white font-normal" value={shed} onChange={(e) => setShed(e.target.value)}>{book.sheds.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}<option value="">{t.cow.noShed}</option></select></label>
        <DateField label={t.f.date} value={day} max={today} onChange={(d) => setDay(d && d <= today ? d : today)} />
      </div>
      <form noValidate className="panel" onSubmit={async (e) => { e.preventDefault(); if (bad || !ready.length) return; for (const { c, n } of ready) await store.save('weights', book.weights.find((w) => w.cowId === c.cow.id && w.date === day)?.id ?? null, { cowId: c.cow.id, date: day, weight: Math.round(n! * 1000), method: 'scale' }); setText({}); toast(t.saved); }}>
        {cows.length ? <ul className="divide-y divide-stone-100">{cows.map((c) => {
          const n = readNumber(text[c.cow.id] ?? ''), g = n ? n * 1000 : null, gap = c.lastWeighed ? daysBetween(c.lastWeighed, day) : 0;
          const odd = Number.isNaN(n) || (g !== null && c.weight !== null && Math.abs(g - c.weight) / c.weight > 0.2);
          return (
            <li key={c.cow.id} className="grid grid-cols-[minmax(0,1fr)_110px] items-center gap-3 py-2.5">
              <CowLine c={c} sub={c.weight ? `${t.weigh.last} ${kg(c.weight)}, ${shortDate(c.lastWeighed!)}` : t.cow.noWeight} />
              <input className={input} inputMode="decimal" aria-label={`${t.f.weight} ${c.cow.tag}`} placeholder={units.kg} value={text[c.cow.id] ?? ''} aria-invalid={odd} onChange={(e) => setText({ ...text, [c.cow.id]: e.target.value })} />
              {odd ? <p className="col-span-2 text-sm font-medium text-brick-700">{Number.isNaN(n) ? t.badNumber : t.weigh.odd}</p> : g !== null && c.weight !== null && gap > 0 && <p className="col-span-2 text-right text-sm text-stone-600">{t.cow.perDay} {gainText((g - c.weight) / gap)}</p>}
            </li>
          );
        })}</ul> : <p className="text-stone-600">{t.weigh.none}</p>}
        {cows.length > 0 && <button className="btn-main mt-4 w-full sm:w-auto" disabled={!ready.length || bad}>{t.weigh.saveN(ready.length)}</button>}
      </form>
    </Page>
  );
}

export function Milk() {
  const { calc, book, today, store } = useFarm();
  const [day, setDay] = useState(today), [text, setText] = useState<Record<string, string>>({}), [out, setOut] = useState(false);
  const saved = book.milk.find((m) => m.date === day);
  const cows = calc.cows.filter((c) => c.cow.sex === 'female' && (saved?.cows[c.cow.id] || (c.status === 'active' && c.cow.category === 'milking' && !c.repro.dry && c.cow.startDate <= day)));
  const value = (id: string, k: 'am' | 'pm') => text[`${day}${id}${k}`] ?? (saved?.cows[id]?.[k] ? typed(saved.cows[id][k], 1000) : '');
  const ml = (id: string, k: 'am' | 'pm') => Math.round((readNumber(value(id, k)) ?? 0) * 1000);
  const total = cows.reduce((s, c) => s + (ml(c.cow.id, 'am') || 0) + (ml(c.cow.id, 'pm') || 0), 0), bad = cows.some((c) => !(ml(c.cow.id, 'am') <= 80000 && ml(c.cow.id, 'pm') <= 80000));
  const outs = book.milkOut.filter((m) => !m.cancelled && m.date === day), used = outs.reduce((s, m) => s + m.qty, 0), last = calc.milkDays.slice(-30);
  const month = book.milkOut.filter((m) => !m.cancelled && m.date.slice(0, 7) === day.slice(0, 7)).sort((a, b) => b.date.localeCompare(a.date));
  if (!cows.length && !last.length) return <Page title={t.milk.title} back="/work"><Empty image={milkImg} title={t.milk.none} sub={t.milk.noneSub}><a className="btn-main" href="#/cows/new">{t.cow.add}</a></Empty></Page>;
  return (
    <Page title={t.milk.title} back="/work" actions={<button className="btn-plain" onClick={() => setOut(true)}><Icon name="plus" />{t.milk.addOut}</button>}>
      <div className="mb-4 max-w-xs"><DateField label={t.f.date} value={day} max={today} onChange={(d) => setDay(d && d <= today ? d : today)} /></div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <form noValidate className="panel" onSubmit={async (e) => { e.preventDefault(); if (bad) return; await store.save('milk', saved?.id ?? null, { date: day, cows: Object.fromEntries(cows.map((c) => [c.cow.id, { am: ml(c.cow.id, 'am'), pm: ml(c.cow.id, 'pm') }]).filter(([, m]) => (m as { am: number; pm: number }).am || (m as { am: number; pm: number }).pm)) }); setText({}); toast(t.saved); }}>
          <div className="grid grid-cols-[minmax(0,1fr)_84px_84px] gap-2 pb-1 text-right text-sm font-semibold"><span /><span>{t.milk.am}</span><span>{t.milk.pm}</span></div>
          <ul className="divide-y divide-stone-100">{cows.map((c) => {
            const past = calc.milkDays.filter((d) => d.date < day && d.cows[c.cow.id]).slice(-7), avg = past.length ? past.reduce((s, d) => s + milkOf(d.cows[c.cow.id]), 0) / past.length : 0, now = ml(c.cow.id, 'am') + ml(c.cow.id, 'pm');
            return <li key={c.cow.id} className="grid grid-cols-[minmax(0,1fr)_84px_84px] items-center gap-2 py-2.5"><CowLine c={c} sub={avg ? `${t.milk.avg7} ${litre(avg)}` : undefined} />{(['am', 'pm'] as const).map((k) => <input key={k} className={input} inputMode="decimal" aria-label={`${c.cow.tag} ${t.milk[k]}`} aria-invalid={!(ml(c.cow.id, k) <= 80000)} value={value(c.cow.id, k)} onChange={(e) => setText({ ...text, [`${day}${c.cow.id}${k}`]: e.target.value })} />)}
              {c.milkUntil && day === today && <p className="col-span-3 text-sm font-medium text-brick-700">{t.milk.blocked}</p>}{avg > 0 && ml(c.cow.id, 'pm') > 0 && now < avg * 0.8 && <p className="col-span-3 text-sm font-medium text-brick-700">{t.milk.dropped}</p>}</li>;
          })}</ul>
          <div className="mt-3 flex items-center justify-between gap-4"><p>{t.milk.total}<b className="block text-2xl font-semibold">{litre(total || 0)}</b></p><button className="btn-main" disabled={bad}>{t.save}</button></div>
        </form>
        <Panel title={t.milk.out} sub={total ? `${t.milk.left} ${litre(Math.max(0, total - used))}` : undefined}>
          {month.length ? <ul className="max-h-96 divide-y divide-stone-100 overflow-y-auto">{month.map((m) => <li key={m.id} className="flex items-center justify-between gap-3 py-2"><span><b className="font-semibold">{t.milk.use[m.use]}, {litre(m.qty)}</b><span className="block text-sm text-stone-600">{shortDate(m.date)}{m.buyer && `, ${m.buyer}`}</span></span><span className="flex items-center text-right">{m.use === 'sold' && <span>{taka(calc.milkValue(m))}{calc.milkValue(m) > paidOn(m) && <span className="block text-sm text-amber-700">{t.stock.due(taka(calc.milkValue(m) - paidOn(m)))}</span>}</span>}<button className="grid size-11 place-items-center text-stone-500" aria-label={t.delete} onClick={() => void store.patch('milkOut', m, { cancelled: true })}><Icon name="close" size={16} /></button></span></li>)}</ul> : <p className="text-stone-600">{t.milk.noOut}</p>}
        </Panel>
        {last.length > 1 && <Panel className="lg:col-span-2" title={t.milk.chart}><Columns stacked label={t.milk.chart} names={[t.milk.am, t.milk.pm]} format={litre} rows={last.map((d) => ({ label: shortDate(d.date), values: [d.am, d.pm] }))} /></Panel>}
      </div>
      {out && <FormDialog title={t.milk.addOut} onClose={() => setOut(false)} initial={{ date: day, use: 'sold', qty: Math.max(0, total - used), rate: book.milkOut.filter((m) => m.use === 'sold').sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.rate ?? 0, buyer: month.find((m) => m.buyer)?.buyer ?? '', phone: month.find((m) => m.buyer)?.phone ?? '', paid: 0 }}
        fields={[{ key: 'use', type: 'segment', options: options(['sold', 'calf', 'home', 'waste'], t.milk.use) }, { key: 'date', type: 'date', required: true, half: true }, { key: 'qty', label: t.f.milkQty, type: 'qty', required: true, half: true }, ...(['rate', 'paid', 'buyer', 'phone'] as const).map((key) => ({ key, type: ({ rate: 'money', paid: 'money', buyer: 'text', phone: 'phone' } as const)[key], label: key === 'paid' ? t.f.got : t.f[key], required: key === 'rate' || key === 'buyer', half: true, show: (v: Values) => v.use === 'sold' }))]}
        extra={(v) => (v.use === 'sold' && v.qty && v.rate ? <p className="text-lg font-semibold">{t.total} {taka((v.qty / 1000) * v.rate)}</p> : null)}
        onSave={async (v) => { const sold = v.use === 'sold'; if (sold && v.paid > Math.round((v.qty / 1000) * v.rate)) return { paid: t.sale.tooMuch }; await store.save('milkOut', null, { date: v.date, use: v.use, qty: v.qty, rate: sold ? v.rate : 0, buyer: sold ? v.buyer : '', phone: sold ? v.phone : '', paid: sold ? v.paid : 0, later: [], cancelled: false }); toast(t.saved); }} />}
    </Page>
  );
}

const markTone = { present: 'bg-lime-400 text-stone-900', half: 'bg-amber-400 text-stone-900', leave: 'bg-sky-200 text-stone-900', absent: 'bg-brick-400 text-stone-900' };
export function Attendance() {
  const { book, today, store } = useFarm();
  const [day, setDay] = useState(today);
  const row = book.attendance.find((a) => a.date === day), staff = book.staff.filter((s) => s.active && s.joined <= day), month = day.slice(0, 7);
  const save = (marks: Data['attendance']['marks']) => store.save('attendance', row?.id ?? null, { date: day, marks });
  const days = Array.from({ length: daysInMonth(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
  return (
    <Page title={t.staff.attendance} back="/work" actions={staff.length > 0 && <button className="btn-main" onClick={() => { void save({ ...row?.marks, ...Object.fromEntries(staff.map((s) => [s.id, 'present' as const])) }); toast(t.saved); }}><Icon name="check" />{t.staff.allPresent}</button>}>
      {!staff.length ? <Empty image={staffImg} title={t.staff.empty} sub={t.staff.emptySub}><a className="btn-main" href="#/staff">{t.staff.add}</a></Empty> : (
        <>
          <div className="mb-4 max-w-xs"><DateField label={t.f.date} value={day} max={today} onChange={(d) => setDay(d && d <= today ? d : today)} /></div>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Panel><ul className="divide-y divide-stone-100">{staff.map((s) => <li key={s.id} className="py-3"><p className="mb-2 font-semibold">{s.name} <span className="font-normal text-stone-600">{s.job}</span></p><div role="group" aria-label={s.name} className="grid grid-cols-4 gap-1.5 sm:flex sm:gap-2">{MARKS.map((m) => <button key={m} aria-pressed={row?.marks[s.id] === m} onClick={() => void save({ ...row?.marks, [s.id]: m })} className={`min-h-11 rounded-full px-1 text-[15px] font-medium sm:px-4 ${row?.marks[s.id] === m ? markTone[m] : 'bg-stone-100 text-stone-600'}`}>{t.staff.marks[m]}</button>)}</div></li>)}</ul></Panel>
            <Panel title={monthName(month)}>
              {staff.map((s) => <div key={s.id} className="mb-5 last:mb-0"><p className="mb-1.5 font-semibold">{s.name}</p><div className="grid grid-cols-[repeat(auto-fill,minmax(30px,1fr))] gap-1">{days.map((d) => { const m = book.attendance.find((a) => a.date === d)?.marks[s.id]; return <button key={d} disabled={d > today} onClick={() => setDay(d)} aria-label={`${date(d)}: ${m ? t.staff.marks[m] : t.none}`} className={`grid h-8 place-items-center rounded-[8px] text-sm ${m ? markTone[m] : 'bg-stone-100 text-stone-500'} ${d === day ? 'ring-2 ring-forest-700' : ''}`}>{num(Number(d.slice(8)))}</button>; })}</div></div>)}
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-600">{MARKS.map((m) => <span key={m} className="flex items-center gap-1.5"><span className={`size-3.5 rounded-[4px] ${markTone[m]}`} />{t.staff.marks[m]}</span>)}</div>
            </Panel>
          </div>
        </>
      )}
    </Page>
  );
}

export function Tasks() {
  const { book, today, store } = useFarm();
  const [add, setAdd] = useState(false);
  const who = (id: string | null) => book.staff.find((s) => s.id === id)?.name ?? t.task.anyone;
  const list = (rows: Row<'tasks'>[]) => <ul className="divide-y divide-stone-100">{rows.map((x) => <li key={x.id} className="flex items-center gap-3 py-2"><button role="checkbox" aria-checked={x.done} aria-label={x.title} onClick={() => void store.patch('tasks', x, { done: !x.done })} className="grid size-11 shrink-0 place-items-center"><span className={`grid size-7 place-items-center rounded-[9px] ${x.done ? 'bg-lime-400' : 'bg-stone-100 ring-1 ring-stone-300'}`}>{x.done && <Icon name="check" size={18} />}</span></button><span className="min-w-0 flex-1"><span className={`block font-medium ${x.done ? 'text-stone-500 line-through' : ''}`}>{x.title}</span><span className="text-sm text-stone-600">{who(x.staffId)}, {x.date === today ? t.today : shortDate(x.date)}</span></span><button className="grid size-11 place-items-center text-stone-500" aria-label={`${x.title}: ${t.delete}`} onClick={() => void store.remove('tasks', x.id)}><Icon name="close" size={16} /></button></li>)}</ul>;
  const open = book.tasks.filter((x) => !x.done).sort((a, b) => a.date.localeCompare(b.date)), done = book.tasks.filter((x) => x.done).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20);
  return (
    <Page title={t.task.title} back="/work" actions={<button className="btn-main" onClick={() => setAdd(true)}><Icon name="plus" />{t.task.add}</button>}>
      {!book.tasks.length && <Empty image={staffImg} title={t.task.empty} />}
      <div className="grid items-start gap-4 lg:grid-cols-2">{open.length > 0 && <Panel title={t.task.open}>{list(open)}</Panel>}{done.length > 0 && <Panel title={t.task.done}>{list(done)}</Panel>}</div>
      {add && <FormDialog title={t.task.add} onClose={() => setAdd(false)} initial={{ title: '', staffId: null, date: today }} fields={[{ key: 'title', required: true }, { key: 'staffId', type: 'select', options: book.staff.filter((s) => s.active).map((s) => [s.id, s.name]), placeholder: t.task.anyone }, { key: 'date', type: 'date', required: true }]} onSave={async (v) => { await store.save('tasks', null, { title: v.title.slice(0, 100), staffId: v.staffId, date: v.date, done: false }); toast(t.saved); }} />}
    </Page>
  );
}

// ---------- stock ----------
function ItemDialog({ row, kind, onClose }: { row?: Row<'items'>; kind?: Data['items']['kind']; onClose: () => void }) {
  const { store } = useFarm();
  return <FormDialog title={row?.name ?? t.stock.add} onClose={onClose} initial={row ?? { name: '', kind: kind ?? 'feed', unit: 'kg', lowAt: null, expiry: null }}
    fields={[{ key: 'name', required: true }, ...(row ? [] : [{ key: 'kind', type: 'segment' as const, options: options(['feed', 'mix', 'medicine', 'other'], t.stock.kind) }]), { key: 'unit', type: 'segment', options: options(['kg', 'litre', 'piece'], units), show: (v) => v.kind !== 'mix' }, { key: 'lowAt', type: 'qty', blank: true, show: (v) => v.kind !== 'mix' }, { key: 'expiry', type: 'date', show: (v) => v.kind !== 'mix' }]}
    onSave={async (v) => { await store.save('items', row?.id ?? null, { name: v.name.slice(0, 100), kind: v.kind, unit: v.kind === 'mix' ? 'kg' : v.unit, lowAt: v.kind === 'mix' ? null : v.lowAt, expiry: v.kind === 'mix' ? null : v.expiry, parts: row?.parts ?? [] }); toast(t.saved); }} />;
}
export function BuyDialog({ itemId, onClose }: { itemId?: string; onClose: () => void }) {
  const { store, book, today } = useFarm();
  const last = book.purchases.filter((p) => p.itemId === itemId).sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  return <FormDialog title={t.stock.buy} onClose={onClose} initial={{ itemId: itemId ?? null, date: today, qty: 0, cost: 0, all: true, paid: 0, method: 'cash', seller: last?.seller ?? '', phone: last?.phone ?? '' }}
    fields={[...(itemId ? [] : [{ key: 'itemId', type: 'select' as const, required: true, options: book.items.filter((i) => i.kind !== 'mix').map((i) => [i.id, i.name] as const) }]), { key: 'qty', type: 'qty', required: true, half: true, hint: (v) => units[book.items.find((i) => i.id === v.itemId)?.unit ?? 'kg'] }, { key: 'cost', type: 'money', required: true, half: true, hint: (v) => (v.qty && v.cost ? t.stock.avg(taka((v.cost / v.qty) * 1000), units[book.items.find((i) => i.id === v.itemId)?.unit ?? 'kg']) : undefined) }, { key: 'all', label: t.stock.paidAll, type: 'toggle' }, { key: 'paid', type: 'money', show: (v) => !v.all }, { key: 'method', type: 'segment', options: options(['cash', 'bkash', 'nagad', 'bank'], t.method) }, { key: 'seller', half: true }, { key: 'phone', type: 'phone', half: true }, { key: 'date', type: 'date', required: true }]}
    onSave={async (v) => { if (!v.all && v.paid > v.cost) return { paid: t.sale.tooMuch }; if (v.date > today) return { date: t.errors.invalid }; await store.save('purchases', null, { itemId: v.itemId, date: v.date, qty: v.qty, cost: v.cost, seller: v.seller, phone: v.phone, paid: v.all ? v.cost : v.paid, later: [], method: v.method, cancelled: false }); toast(t.saved); }} />;
}
const isShort = (s: { qty: number }) => s.qty < 0;
export function Stock() {
  const { calc, book } = useFarm();
  const [open, setOpen] = useState<'item' | 'buy' | null>(null), [plan, setPlan] = useState<string | null>(null);
  const mixes = book.items.filter((i) => i.kind === 'mix');
  return (
    <Page title={t.stock.title} back="/more" actions={book.items.length > 0 && <><button className="btn-plain" onClick={() => setOpen('item')}>{t.stock.add}</button><button className="btn-main" onClick={() => setOpen('buy')}><Icon name="plus" />{t.stock.buy}</button></>}>
      {!book.items.length && <Empty image={feedImg} title={t.stock.empty} sub={t.stock.emptySub}><button className="btn-main" onClick={() => setOpen('item')}>{t.stock.add}</button></Empty>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {calc.stock.map((s) => {
          const lasts = s.perDay > 0 && s.qty > 0 ? Math.floor(s.qty / s.perDay) : null;
          return <a key={s.item.id} href={`#/stock/${s.item.id}`} className="panel p-5! transition-colors hover:bg-stone-50"><div className="flex items-start justify-between gap-2"><p className="text-lg font-semibold">{s.item.name}</p>{isShort(s) ? <span className="chip-bad">{t.stock.short}</span> : s.low && <span className="chip-warn">{t.stock.low}</span>}</div><p className="mt-1 text-3xl font-semibold">{s.qty < 0 && '−'}{qty(Math.abs(s.qty), s.item.unit)}</p><div className="my-3"><Bar value={lasts === null ? (s.qty > 0 ? 1 : 0) : lasts / 45} tone={s.low || isShort(s) ? 'bg-brick-400' : undefined} /></div><p className="text-sm text-stone-600">{lasts !== null ? t.stock.lasts(lasts) : t.stock.avg(taka(s.avg * 1000), units[s.item.unit])}{s.item.expiry && `, ${t.stock.expiry(shortDate(s.item.expiry))}`}</p></a>;
        })}
      </div>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        {mixes.length > 0 && <Panel title={t.stock.mixes}>{mixes.map((m) => <a key={m.id} className="row" href={`#/stock/${m.id}`}><span className="flex-1 font-semibold">{m.name}</span><span className="text-stone-600">{m.parts.length ? t.cow.perKg(taka(calc.priceOf(m.id) * 1000)) : t.stock.parts}</span><Icon name="arrow" size={18} /></a>)}</Panel>}
        {book.items.length > 0 && book.sheds.length > 0 && <Panel title={t.stock.plans} sub={t.feed.planHelp}>{book.sheds.map((s) => { const p = book.plans.find((x) => x.shedId === s.id); return <button key={s.id} className="row" onClick={() => setPlan(s.id)}><span className="min-w-0 flex-1"><b className="font-semibold">{s.name}</b><span className="block text-sm text-stone-600">{p?.lines.length ? p.lines.map((l) => `${book.items.find((i) => i.id === l.itemId)?.name} ${qty(l.perCow, book.items.find((i) => i.id === l.itemId)?.unit ?? 'kg')}`).join(', ') : t.feed.noPlan}</span></span><Icon name="arrow" size={18} /></button>; })}</Panel>}
      </div>
      {open === 'item' && <ItemDialog onClose={() => setOpen(null)} />}{open === 'buy' && <BuyDialog onClose={() => setOpen(null)} />}{plan && <PlanDialog shedId={plan} onClose={() => setPlan(null)} />}
    </Page>
  );
}
export function StockItem({ id }: { id: string }) {
  const { calc, book, store } = useFarm();
  const [open, setOpen] = useState<'edit' | 'buy' | 'parts' | null>(null);
  const item = book.items.find((i) => i.id === id), s = calc.stock.find((x) => x.item.id === id);
  if (!item) return <Page title={t.notFound} back="/stock">{null}</Page>;
  const buys = book.purchases.filter((p) => p.itemId === id && !p.cancelled).sort((a, b) => b.date.localeCompare(a.date));
  const used = buys.length > 0 || book.feedings.some((f) => f.lines.some((l) => l.itemId === id)) || book.items.some((i) => i.parts.some((p) => p.itemId === id)) || book.plans.some((p) => p.lines.some((l) => l.itemId === id)) || book.treatments.some((x) => x.itemId === id);
  const all = item.parts.reduce((x, p) => x + p.qty, 0);
  return (
    <Page title={item.name} sub={t.stock.kind[item.kind]} back="/stock" actions={<><button className="btn-plain" onClick={() => setOpen('edit')}>{t.edit}</button>{item.kind === 'mix' ? <button className="btn-main" onClick={() => setOpen('parts')}>{t.stock.parts}</button> : <button className="btn-main" onClick={() => setOpen('buy')}><Icon name="plus" />{t.stock.buy}</button>}</>}>
      {item.kind === 'mix' ? <Panel title={t.stock.parts} sub={all ? t.cow.perKg(taka(calc.priceOf(id) * 1000)) : t.stock.partsHelp}><ul className="divide-y divide-stone-100">{item.parts.map((p) => <li key={p.itemId} className="flex justify-between py-2.5"><span>{book.items.find((i) => i.id === p.itemId)?.name}</span><span><b className="font-semibold">{qty(p.qty, 'kg')}</b> <span className="text-stone-600">({num(Math.round((p.qty / all) * 1000) / 10)}%)</span></span></li>)}</ul></Panel> : (
        <Panel title={s ? `${s.qty < 0 ? '−' : ''}${qty(Math.abs(s.qty), item.unit)}` : ''} sub={s && s.avg ? t.stock.avg(taka(s.avg * 1000), units[item.unit]) : undefined}>
          <h3 className="mt-2 mb-1 font-semibold">{t.stock.history}</h3>
          {buys.length ? <ul className="divide-y divide-stone-100">{buys.map((p) => <li key={p.id} className="flex items-center justify-between gap-3 py-2"><span><b className="font-semibold">{qty(p.qty, item.unit)}</b><span className="block text-sm text-stone-600">{date(p.date)}{p.seller && `, ${p.seller}`}</span></span><span className="flex items-center text-right"><span>{taka(p.cost)}{p.cost > paidOn(p) && <span className="block text-sm text-amber-700">{t.stock.due(taka(p.cost - paidOn(p)))}</span>}</span><ConfirmSmall label={t.cancel} onConfirm={() => void store.patch('purchases', p, { cancelled: true })} /></span></li>)}</ul> : <p className="text-stone-600">{t.stock.noHistory}</p>}
        </Panel>
      )}
      <div className="mt-5">{used ? null : <ConfirmButton label={t.delete} sure={t.sureDelete} onConfirm={() => { void store.remove('items', id); location.hash = '#/stock'; }} />}</div>
      {open === 'edit' && <ItemDialog row={item} onClose={() => setOpen(null)} />}{open === 'buy' && <BuyDialog itemId={id} onClose={() => setOpen(null)} />}
      {open === 'parts' && <LinesDialog title={t.stock.parts} help={t.stock.partsHelp} label={t.f.qty} items={book.items.filter((i) => i.kind === 'feed')} initial={item.parts} onClose={() => setOpen(null)} onSave={async (parts) => { await store.patch('items', item, { parts }); }} />}
    </Page>
  );
}
/** A cross that must be tapped twice. */
export function ConfirmSmall({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const [ask, setAsk] = useState(false);
  return <button className={`grid min-h-11 min-w-11 place-items-center ${ask ? 'rounded-full bg-brick-100 px-3 text-sm font-semibold text-brick-700' : 'text-stone-500'}`} aria-label={label} onBlur={() => setAsk(false)} onClick={() => (ask ? onConfirm() : setAsk(true))}>{ask ? t.sureCancel : <Icon name="close" size={16} />}</button>;
}

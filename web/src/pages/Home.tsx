import { useState, type FormEvent } from 'react';
import { daysBetween, inPeriod, moneyIn, monthOf, type Period } from '../../../shared/calc.ts';
import { longDay, num, t, taka, when } from '../bn.ts';
import { series, Split } from '../charts.tsx';
import { go, useFarm } from '../farm.ts';
import { CowLine, matchTag } from '../form.tsx';
import { Icon, Panel, Stat } from '../ui.tsx';

/** The dashboard and the expense page use the same choice of period, so their totals always match. */
let chosen = '';
export function usePeriod() {
  const { calc, today } = useFarm();
  const [id, setId] = useState(chosen);
  const month = monthOf(today);
  const extra: (Period & { name: string })[] = [
    { id: 'month', name: t.period.month, from: `${month}-01`, to: `${month}-31`, after: null, until: null },
    { id: 'all', name: t.period.all, from: null, to: null, after: null, until: null },
  ];
  const all = [...calc.periods.map((p) => ({ ...p, name: t.period.name(p.after, p.until) })), ...extra];
  const period = all.find((p) => p.id === id) ?? all[0];
  const select = <select className="field w-auto max-w-full shrink-0 rounded-full" aria-label={t.period.label} value={period.id} onChange={(e) => { chosen = e.target.value; setId(chosen); }}>{all.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>;
  return { period, select };
}

export function Home() {
  const { me, calc, book, today } = useFarm(), { period, select } = usePeriod();
  const [q, setQ] = useState('');
  const { active, main, quarantine, booked, toWeigh, due } = calc;
  const found = q.trim() ? calc.cows.filter((c) => matchTag(c, q)).slice(0, 5) : [];
  const m = moneyIn(book, period), sold = calc.cows.filter((c) => c.cow.sale && inPeriod(period, c.cow.sale.date)).length;
  const tiles = [
    ['main', t.place.main, main.length, t.home.mainSub], ['quarantine', t.place.quarantine, quarantine.length, t.home.quarantineSub],
    ['booked', t.booked, booked.length, t.home.bookedSub], ['sold', t.sold, sold, t.home.soldSub],
  ] as const;
  return (
    <>
      <section className="grid items-center gap-6 lg:grid-cols-[430px_minmax(0,1fr)] lg:gap-10">
        <div className="relative z-1">
          <p className="text-stone-600">{longDay(today)}</p>
          <h1 className="text-3xl font-semibold [overflow-wrap:anywhere]">{t.home.greeting(new Date(Date.now() + 6 * 3_600_000).getUTCHours())}, {me.user.name}</h1>
          {calc.cows.length ? <>
            <p className="mt-4 mb-3"><span className="text-7xl leading-[1.15] font-semibold">{num(active.length)}</span><span className="text-xl text-stone-600">{t.home.cows}</span></p>
            <form role="search" className="relative" onSubmit={(e: FormEvent) => { e.preventDefault(); if (found[0]) go(`/cows/${found[0].cow.id}`); }}>
              <span className="absolute top-4 left-5 text-stone-500"><Icon name="search" /></span>
              <input className="field h-13 rounded-full border-white bg-white pl-13" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.home.find} aria-label={t.home.find} autoComplete="off" />
              {q.trim() && <div className="absolute inset-x-0 top-15 z-10 rounded-2xl bg-white p-2 ring-1 ring-stone-200">{found.map((c) => <a key={c.cow.id} className="row" href={`#/cows/${c.cow.id}`}><CowLine c={c} /></a>)}{!found.length && <p className="p-3 text-stone-600">{t.cow.emptyFilter}</p>}</div>}
            </form>
          </> : <><p className="mt-7 text-2xl font-semibold">{t.home.none}</p><p className="mt-1 mb-2 text-lg text-stone-600">{t.home.noneSub}</p></>}
          <div className="mt-4 flex flex-wrap gap-2.5"><a className="btn-main" href="#/cows/new"><Icon name="plus" />{t.cow.add}</a><a className="btn-plain" href="#/expenses?new=1">{t.expense.add}</a></div>
        </div>
        <div className="grid grid-cols-2 gap-4">{tiles.map(([show, label, count, sub]) => (
          <a key={show} href={`#/cows?show=${show}`} className="panel p-5! transition-colors hover:bg-stone-50">
            <p className="font-medium">{label}</p><p className="text-4xl leading-tight font-semibold">{num(count)}</p><p className="text-sm text-stone-600">{sub}</p>
          </a>
        ))}</div>
      </section>

      <section className="panel mt-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">{t.money.title}</h2>{select}</div>
        <div className="grid gap-5 sm:grid-cols-3">
          <Stat label={t.money.spent} value={taka(m.spent)} />
          <Stat label={t.money.sales} value={taka(m.sales)} sub={t.cow.count(m.sold)} />
          <Stat label={t.money.left} value={taka(m.left)} sub={t.money.leftHelp(active.length)} />
        </div>
        <h3 className="mt-7 mb-3 font-semibold">{t.money.where}</h3>
        {m.spent ? <Split label={t.money.where} format={taka} parts={[
          { name: `${t.money.cows} (${t.cow.count(m.bought)})`, value: m.cows, color: series[0] }, { name: t.money.feed, value: m.feed, color: series[1] }, { name: t.money.medical, value: m.medical, color: series[2] },
          { name: t.money.salary, value: m.salary, color: series[3] }, { name: t.money.other, value: m.other, color: 'var(--color-stone-500)' },
        ]} /> : <p className="text-stone-600">{t.money.nothing}</p>}
      </section>

      {calc.cows.length > 0 && <div className="mt-4 grid items-start gap-4 lg:grid-cols-3">
        <Panel title={t.home.weigh}>{toWeigh.length ? <><p className="mb-4 text-3xl font-semibold">{t.cow.count(toWeigh.length)}</p><a className="btn-soft" href="#/weigh"><Icon name="scale" />{t.home.weighNow}</a></> : <p className="text-stone-600">{t.home.weighAll}</p>}</Panel>
        <Panel title={t.home.dueTitle}>{due.length ? <ul className="divide-y divide-stone-100">{due.map((d) => {
          const left = daysBetween(today, d.date), tags = d.cows.map((c) => c.cow.tag);
          return <li key={d.date + d.name} className="flex items-start justify-between gap-3 py-2.5 first:pt-0"><span className="min-w-0"><b className="font-semibold">{d.name}</b><span className="block text-sm text-stone-600">{tags.length > 4 ? t.cow.count(tags.length) : t.medical.tags(tags.join(', '))}</span></span><span className={`shrink-0 ${left < 0 ? 'chip-bad' : left < 2 ? 'chip-warn' : 'chip-calm'}`}>{when(left)}</span></li>;
        })}</ul> : <p className="text-stone-600">{t.home.dueNone}</p>}</Panel>
        <Panel title={t.home.bookings}>{booked.length ? <div className="-mx-3">{booked.map((c) => <a key={c.cow.id} className="row" href={`#/cows/${c.cow.id}`}><CowLine c={c} sub={c.cow.booking!.name} />{c.cow.booking!.price > 0 && <b className="shrink-0 font-semibold">{taka(c.cow.booking!.price)}</b>}</a>)}</div> : <p className="text-stone-600">{t.home.bookingsNone}</p>}</Panel>
      </div>}
    </>
  );
}

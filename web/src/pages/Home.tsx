import { useState, type FormEvent } from 'react';
import { addDays, daysBetween } from '../../../shared/calc.ts';
import farm from '../assets/farm.webp';
import { gainText, litre, longDay, num, t, taka } from '../bn.ts';
import { go, useFarm } from '../farm.ts';
import { CowLine, matchTag } from '../form.tsx';
import { Alert, Icon, Page, Panel, Stat } from '../ui.tsx';
import { ReminderRow } from './Care.tsx';
import { CashChart } from './Money.tsx';
import { LinkRow } from './Work.tsx';

export function Home() {
  const { me, calc, today, store } = useFarm();
  const [q, setQ] = useState('');
  const { active, prefs } = calc, count = (k: string) => active.filter((c) => c.cow.category === k).length, eid = daysBetween(today, prefs.eidDate);
  const found = q.trim() ? calc.cows.filter((c) => matchTag(c, q)).slice(0, 5) : [];
  const slow = active.filter((c) => c.cow.category === 'fattening' && c.dailyGain !== null && c.dailyGain < prefs.targetGain).sort((a, b) => a.dailyGain! - b.dailyGain!), ready = active.filter((c) => c.cow.targetWeight && c.weight && c.weight >= c.cow.targetWeight);
  const milk = calc.milkDays.find((d) => d.date === today) ?? calc.milkDays.find((d) => d.date === addDays(today, -1)), due = calc.receivable.reduce((s, r) => s + r.due, 0), low = calc.stock.filter((s) => s.low);
  return (
    <>
      {!store.demo && <div className="mb-4"><Alert tone="info">{t.local}</Alert></div>}
      <section className="grid items-center gap-2 lg:grid-cols-[430px_minmax(0,1fr)] lg:gap-4">
        <div className="relative z-1">
          <p className="text-stone-600">{longDay(today)}</p>
          <h1 className="text-3xl font-semibold [overflow-wrap:anywhere]">{t.home.greeting(new Date().getHours())}, {me.user.name}</h1>
          {calc.cows.length ? <>
            <p className="mt-6"><span className="text-7xl leading-[1.15] font-semibold">{num(active.length)}</span><span className="text-xl text-stone-600">{t.home.cows}</span></p>
            <p className="mb-5 flex flex-wrap gap-2">{(['fattening', 'milking', 'breeding'] as const).filter((k) => count(k)).map((k) => <span key={k} className="chip bg-white text-stone-600">{t.cat[k]} {num(count(k))}</span>)}{eid >= 0 && eid <= 200 && <a href="#/eid" className="chip-good">{t.home.eidLeft(eid)}</a>}</p>
            <form role="search" className="relative" onSubmit={(e: FormEvent) => { e.preventDefault(); if (found[0]) go(`/cows/${found[0].cow.id}`); }}>
              <span className="absolute top-4 left-5 text-stone-500"><Icon name="search" /></span>
              <input className="field h-13 rounded-full border-white bg-white pl-13" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.home.find} aria-label={t.home.find} autoComplete="off" />
              {q.trim() && <div className="absolute inset-x-0 top-15 z-10 rounded-2xl bg-white p-2 ring-1 ring-stone-200">{found.map((c) => <a key={c.cow.id} className="row" href={`#/cows/${c.cow.id}`}><CowLine c={c} /></a>)}{!found.length && <p className="p-3 text-stone-600">{t.cow.emptyFilter}</p>}</div>}
            </form>
            <div className="mt-4 flex flex-wrap gap-2.5"><a className="btn-main" href="#/cows/new"><Icon name="plus" />{t.cow.add}</a><a className="btn-plain" href="#/check">{t.check.title}</a></div>
          </> : <><p className="mt-7 text-2xl font-semibold">{t.home.none}</p><p className="mt-1 mb-6 text-lg text-stone-600">{t.home.noneSub}</p><div className="flex flex-wrap gap-2.5"><a className="btn-main" href="#/cows/new"><Icon name="plus" />{t.cow.add}</a><a className="btn-plain" href="#/sheds">{t.shed.add}</a></div></>}
        </div>
        <img src={farm} width={1400} height={800} alt="" className="scene h-auto w-full" />
      </section>
      {calc.cows.length > 0 && <>
        <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <Panel title={t.home.todo} sub={calc.reminders.length ? t.home.todoCount(calc.reminders.length) : t.home.todoNone} action={calc.reminders.length > 5 && <a className="btn-soft shrink-0" href="#/reminders">{t.seeAll}</a>}><div className="-mx-3">{calc.reminders.slice(0, 5).map((r, i) => <ReminderRow key={i} r={r} />)}</div></Panel>
          <Panel title={t.home.cash} sub={t.home.cashSub}><CashChart calc={calc} /></Panel>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <a href="#/work/milk" className="panel p-5! transition-colors hover:bg-stone-50"><Stat label={milk && milk.date !== today ? t.home.milkYesterday : t.home.milkToday} value={milk ? litre(milk.total) : '—'} /></a>
          <a href="#/money/dues" className="panel p-5! transition-colors hover:bg-stone-50"><Stat label={t.home.dues} value={taka(due)} /></a>
          <a href="#/stock" className="panel p-5! transition-colors hover:bg-stone-50"><Stat label={`${t.stock.title}: ${t.home.lowStock}`} value={low.length ? low.map((s) => s.item.name).join(', ') : t.none} tone={low.length ? 'bad' : undefined} /></a>
          <a href="#/health" className="panel p-5! transition-colors hover:bg-stone-50"><Stat label={t.cow.sick} value={t.cow.count(active.filter((c) => c.sick).length)} /></a>
        </div>
        {(slow.length > 0 || ready.length > 0) && <div className={`mt-4 grid items-start gap-4 ${slow.length && ready.length ? 'lg:grid-cols-2' : ''}`}>
          {ready.length > 0 && <Panel title={t.home.ready} sub={t.home.readySub}><div className="-mx-3">{ready.slice(0, 5).map((c) => <a key={c.cow.id} className="row" href={`#/check?cow=${c.cow.id}`}><CowLine c={c} /><span className="shrink-0 text-right text-sm text-stone-600">{t.cow.even}<b className="block text-base font-semibold text-stone-900">{taka(c.breakEven)}</b></span></a>)}</div></Panel>}
          {slow.length > 0 && <Panel title={t.home.slow} sub={t.home.slowSub(gainText(prefs.targetGain))}><div className="-mx-3">{slow.slice(0, 5).map((c) => <a key={c.cow.id} className="row" href={`#/cows/${c.cow.id}`}><CowLine c={c} /><span className="shrink-0 font-semibold">{gainText(c.dailyGain)}</span></a>)}</div></Panel>}
        </div>}
      </>}
    </>
  );
}

export function More() {
  const { calc, book } = useFarm();
  return (
    <Page title={t.more.title}>
      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="panel p-3!"><h2 className="px-3 pt-2 text-sm font-semibold text-stone-500">{t.more.farm}</h2><LinkRow to="/sheds" icon="shed" title={t.shed.title} sub={t.shed.count(book.sheds.length)} /><LinkRow to="/batches" icon="cow" title={t.batch.title} sub={book.batches.map((b) => b.name).slice(0, 3).join(', ')} /><LinkRow to="/stock" icon="box" title={t.stock.title} sub={calc.stock.some((s) => s.low) ? `${t.stock.low}: ${calc.stock.filter((s) => s.low).map((s) => s.item.name).join(', ')}` : undefined} /></div>
        <div className="panel p-3!"><h2 className="px-3 pt-2 text-sm font-semibold text-stone-500">{t.more.people}</h2><LinkRow to="/staff" icon="people" title={t.staff.title} /><LinkRow to="/salary" icon="money" title={t.salary.title} />{calc.prefs.partners && <LinkRow to="/partners" icon="people" title={t.partner.title} />}<LinkRow to="/settings" icon="settings" title={t.settings.title} /></div>
        <div className="panel p-3!"><h2 className="px-3 pt-2 text-sm font-semibold text-stone-500">{t.more.plan}</h2><LinkRow to="/eid" icon="calendar" title={t.eid.title} /><LinkRow to="/check" icon="search" title={t.check.title} /><LinkRow to="/reports" icon="chart" title={t.report.title} /></div>
      </div>
    </Page>
  );
}

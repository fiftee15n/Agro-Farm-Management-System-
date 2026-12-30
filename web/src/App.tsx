import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { calculate, todayDate } from '../../shared/calc.ts';
import type { Me } from '../../shared/index.ts';
import { api } from './api.ts';
import { Auth } from './Auth.tsx';
import { t } from './bn.ts';
import { fillDemo } from './demo.ts';
import { FarmContext, useFarm, useHash } from './farm.ts';
import { Breeding, Health, Reminders } from './pages/Care.tsx';
import { CowCardPage, CowEdit, CowPage, Cows, Missing } from './pages/Cows.tsx';
import { Home, More } from './pages/Home.tsx';
import { Dues, Expenses, Money, PartnerPage, Partners, PriceCheck, SaleReceipt, Sales, Sell } from './pages/Money.tsx';
import { Salary, Slip, Staff, StaffPage } from './pages/People.tsx';
import { Batches, BatchPage, Eid, ReportPage, reportNames, Reports, type ReportName } from './pages/Plan.tsx';
import { Settings } from './pages/Settings.tsx';
import { Sheds } from './pages/Sheds.tsx';
import { SyncPage, useSyncLabel } from './pages/SyncPage.tsx';
import { Attendance, Feed, Milk, Stock, StockItem, Tasks, Weigh, Work } from './pages/Work.tsx';
import { FarmStore, savedMe, saveMe } from './store.ts';
import { Icon, Toasts, type IconName } from './ui.tsx';

export function App() {
  const [me, set] = useState(savedMe);
  const [expired, setExpired] = useState(false);
  const setMe = useCallback((m: Me | null) => { saveMe(m); set(m); }, []);
  const expire = useCallback(() => { setExpired(true); setMe(null); }, [setMe]);
  if (!me) return <Auth expired={expired} onLogin={(m) => { setExpired(false); setMe(m); }} />;
  return <Signed key={me.farm.id} me={me} setMe={setMe} onExpired={expire} />;
}

/** Changes by itself at midnight, for a phone that stays open. */
function useToday() {
  const [today, setToday] = useState(todayDate);
  useEffect(() => { const timer = setInterval(() => setToday(todayDate()), 60000); return () => clearInterval(timer); }, []);
  return today;
}
function Signed({ me, setMe, onExpired }: { me: Me; setMe: (m: Me | null) => void; onExpired: () => void }) {
  const store = useMemo(() => new FarmStore(me.farm.id), [me.farm.id]);
  const status = useSyncExternalStore(store.subscribe, store.getStatus), today = useToday();
  const [filled, setFilled] = useState(!store.demo);
  const data = useLiveQuery(async () => ({ book: await store.book(), ops: await store.ops.orderBy('seq').toArray() }), [store]);
  const calc = useMemo(() => data && calculate(data.book, today), [data, today]);

  useEffect(() => store.start(), [store]);
  useEffect(() => { if (store.demo) void fillDemo(store).then(() => setFilled(true)); }, [store]);
  useEffect(() => { if (status === 'login') onExpired(); }, [status, onExpired]);
  useEffect(() => {
    if (store.demo) return;
    // Picks up settings changed on another phone. Being offline here is fine.
    let on = true;
    api<Me>('GET', '/me').then((m) => { if (on && m.farm.id === store.farmId) setMe(m); }, () => {});
    return () => { on = false; };
  }, [store, setMe]);

  if (!data || !calc || !filled) return null;
  return <FarmContext value={{ me, setMe, store, status, today, calc, ...data }}><Shell /></FarmContext>;
}

function route(path: string, query: URLSearchParams): ReactNode {
  const [a = '', b, c] = path.split('/').filter(Boolean).map(decodeURIComponent);
  const key = [a, b].filter(Boolean).join('/');
  const fixed: Record<string, () => ReactNode> = {
    '': () => <Home />, cows: () => <Cows />, 'cows/new': () => <CowEdit key={query.toString()} query={query} />, work: () => <Work />, 'work/feed': () => <Feed />, 'work/weigh': () => <Weigh />, 'work/milk': () => <Milk />, 'work/attendance': () => <Attendance />, 'work/tasks': () => <Tasks />,
    health: () => <Health />, breeding: () => <Breeding />, reminders: () => <Reminders />, money: () => <Money />, 'money/dues': () => <Dues />, 'money/expenses': () => <Expenses />, 'money/sell': () => <Sell query={query} />, check: () => <PriceCheck query={query} />, eid: () => <Eid />, batches: () => <Batches />, partners: () => <Partners />,
    more: () => <More />, sheds: () => <Sheds />, stock: () => <Stock />, staff: () => <Staff />, salary: () => <Salary />, reports: () => <Reports />, settings: () => <Settings />, sync: () => <SyncPage />,
  };
  if (fixed[key] && !c) return fixed[key]();
  if (a === 'cows' && b) return c === 'edit' ? <CowEdit id={b} query={query} /> : c === 'card' ? <CowCardPage id={b} /> : <CowPage key={b} id={b} />;
  if (a === 'money' && b === 'sales') return c ? <SaleReceipt id={c} /> : <Sales />;
  if (a === 'stock' && b) return <StockItem id={b} />;
  if (a === 'batches' && b) return <BatchPage id={b} />;
  if (a === 'partners' && b) return <PartnerPage id={b} />;
  if (a === 'staff' && b) return <StaffPage id={b} />;
  if (a === 'salary' && b) return <Slip id={b} />;
  if (a === 'reports' && reportNames.includes(b as ReportName)) return <ReportPage key={b} name={b as ReportName} />;
  return <Missing />;
}
const nav: [string, IconName, string, string[]][] = [
  ['/', 'home', t.nav.home, ['', 'reminders']], ['/cows', 'cow', t.nav.cows, ['cows']], ['/work', 'work', t.nav.work, ['work', 'health', 'breeding']], ['/money', 'money', t.nav.money, ['money', 'check', 'partners']], ['/more', 'more', t.nav.more, ['more', 'sheds', 'stock', 'staff', 'salary', 'reports', 'settings', 'eid', 'batches']],
];

function Shell() {
  const { me } = useFarm(), hash = useHash(), label = useSyncLabel();
  const [path, search = ''] = hash.slice(1).split('?'), section = path.split('/')[1] ?? '';
  useEffect(() => { scrollTo(0, 0); }, [path]);
  return (
    <div className="mx-auto max-w-[1240px] px-4 pb-28 lg:px-8 lg:pb-12 print:p-0">
      <header className="no-print flex min-h-20 items-center justify-between gap-4 py-3">
        <a href="#/" className="flex min-w-0 items-center gap-2.5 text-lg font-bold text-forest-700"><img src="/icon-192.png" width={40} height={40} alt="" className="rounded-[12px]" /><span className="truncate">{me.farm.name}</span></a>
        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-stone-200 bg-white px-1 pt-1.5 pb-[max(.375rem,env(safe-area-inset-bottom))] lg:static lg:flex lg:gap-1 lg:border-0 lg:bg-transparent lg:p-0">
          {nav.map(([to, icon, text, sections]) => <a key={to} href={`#${to}`} aria-current={sections.includes(section) ? 'page' : undefined} className="flex min-h-14 flex-col items-center justify-center rounded-xl text-sm font-medium text-stone-500 aria-[current]:text-forest-700 lg:min-h-11 lg:rounded-full lg:px-5 lg:text-base lg:text-stone-600 lg:hover:bg-white/60 lg:aria-[current]:bg-white"><span className="lg:hidden"><Icon name={icon} size={24} /></span>{text}</a>)}
        </nav>
        <a href="#/sync" role="status" className={`chip min-h-11 shrink-0 ${label.tone}`}>{label.text}</a>
      </header>
      <main className="pt-3">{route(path, new URLSearchParams(search))}</main>
      <Toasts />
    </div>
  );
}

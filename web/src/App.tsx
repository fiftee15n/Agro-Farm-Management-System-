import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { Me } from '../../shared/index.ts';
import { api } from './api.ts';
import { Auth } from './Auth.tsx';
import { t } from './bn.ts';
import { FarmContext, useFarm } from './farm.ts';
import { Home } from './Home.tsx';
import { Settings } from './Settings.tsx';
import { Sheds } from './Sheds.tsx';
import { FarmStore, savedMe, saveMe } from './store.ts';
import { SyncPage, useSyncLabel } from './SyncPage.tsx';
import { Icon } from './ui.tsx';

export function App() {
  const [me, set] = useState(savedMe);
  const [expired, setExpired] = useState(false);
  const setMe = useCallback((m: Me | null) => { saveMe(m); set(m); }, []);
  const expire = useCallback(() => { setExpired(true); setMe(null); }, [setMe]);
  if (!me) return <Auth expired={expired} onLogin={(m) => { setExpired(false); setMe(m); }} />;
  return <Signed key={me.farm.id} me={me} setMe={setMe} onExpired={expire} />;
}

function Signed({ me, setMe, onExpired }: { me: Me; setMe: (m: Me | null) => void; onExpired: () => void }) {
  const store = useMemo(() => new FarmStore(me.farm.id), [me.farm.id]);
  const status = useSyncExternalStore(store.subscribe, store.getStatus);
  const data = useLiveQuery(async () => ({
    sheds: (await store.table('sheds').toArray()).filter((s) => !s.deleted).sort((a, b) => a.name.localeCompare(b.name, 'bn', { numeric: true })),
    ops: await store.ops.orderBy('seq').toArray(),
  }), [store]);

  useEffect(() => store.start(), [store]);
  useEffect(() => { if (status === 'login') onExpired(); }, [status, onExpired]);
  useEffect(() => {
    // Picks up settings changed on another phone. Being offline here is fine.
    let on = true;
    api<Me>('GET', '/me').then((m) => { if (on && m.farm.id === store.farmId) setMe(m); }, () => {});
    return () => { on = false; };
  }, [store, setMe]);

  if (!data) return null;
  return <FarmContext value={{ me, setMe, store, status, ...data }}><Shell /></FarmContext>;
}

const pages = { '#/': Home, '#/sheds': Sheds, '#/settings': Settings, '#/sync': SyncPage };
type Path = keyof typeof pages;
const nav: [Path, 'home' | 'shed' | 'settings', string][] = [['#/', 'home', t.nav.home], ['#/sheds', 'shed', t.nav.sheds], ['#/settings', 'settings', t.nav.settings]];

function Shell() {
  const { me } = useFarm();
  const hash = useSyncExternalStore((fn) => { addEventListener('hashchange', fn); return () => removeEventListener('hashchange', fn); }, () => location.hash);
  const path = (hash in pages ? hash : '#/') as Path;
  const Page = pages[path];
  const label = useSyncLabel();
  useEffect(() => { scrollTo(0, 0); }, [path]);
  return (
    <div className="mx-auto max-w-[1240px] px-4 pb-28 lg:px-8 lg:pb-12">
      <header className="flex min-h-20 items-center justify-between gap-4 py-3">
        <a href="#/" className="flex min-w-0 items-center gap-2.5 text-lg font-bold text-forest-700">
          <img src="/icon-192.png" width={40} height={40} alt="" className="rounded-[12px]" /><span className="truncate">{me.farm.name}</span>
        </a>
        <nav className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-3 border-t border-stone-200 bg-white px-2 pt-1.5 pb-[max(.375rem,env(safe-area-inset-bottom))] lg:static lg:flex lg:gap-1 lg:border-0 lg:bg-transparent lg:p-0">
          {nav.map(([to, icon, text]) => (
            <a key={to} href={to} aria-current={path === to ? 'page' : undefined} className="flex min-h-14 flex-col items-center justify-center rounded-xl text-sm font-medium text-stone-500 aria-[current]:text-forest-700 lg:min-h-11 lg:rounded-full lg:px-5 lg:text-base lg:text-stone-600 lg:hover:bg-white/60 lg:aria-[current]:bg-white">
              <span className="lg:hidden"><Icon name={icon} size={24} /></span>{text}
            </a>
          ))}
        </nav>
        <a href="#/sync" role="status" className={`chip min-h-11 shrink-0 ${label.tone}`}>{label.text}</a>
      </header>
      <main className="pt-3"><Page /></main>
    </div>
  );
}

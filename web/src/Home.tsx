import { useState } from 'react';
import farm from './assets/farm.webp';
import { num, t, today } from './bn.ts';
import { useFarm } from './farm.ts';
import { ShedCard, ShedDialog, type Shed } from './Sheds.tsx';
import { Icon } from './ui.tsx';

export function Home() {
  const { me, sheds } = useFarm();
  const [open, setOpen] = useState<Shed | 'new' | null>(null);
  const capacity = sheds.reduce((sum, s) => sum + (s.capacity ?? 0), 0);
  return (
    <>
      <section className="grid items-center gap-2 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-6">
        <div>
          <p className="text-stone-600">{today()}</p>
          <h1 className="text-3xl font-semibold [overflow-wrap:anywhere]">{t.home.greeting(new Date().getHours())}, {me.user.name}</h1>
          <div className="mt-7 mb-6">
            {sheds.length ? (
              <>
                <p className="text-lg text-stone-600">{t.home.shedsHave(sheds.length)}</p>
                <p className="flex flex-wrap items-baseline gap-x-2"><span className="text-7xl leading-[1.15] font-semibold">{num(capacity)}</span><span className="text-lg text-stone-600">{t.home.capacity}</span></p>
              </>
            ) : (
              <>
                <p className="text-2xl font-semibold">{t.home.noSheds}</p>
                <p className="mt-1 text-lg text-stone-600">{t.home.noShedsSub}</p>
              </>
            )}
          </div>
          <button className="btn-main" onClick={() => setOpen('new')}><Icon name="plus" />{t.shed.add}</button>
        </div>
        <img src={farm} width={1400} height={800} alt="" className="scene h-auto w-full" />
      </section>
      {sheds.length > 0 && (
        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 className="text-xl font-semibold">{t.home.yourSheds}</h2>
            {sheds.length > 3 && <a href="#/sheds" className="btn-plain">{t.home.seeAll}</a>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sheds.slice(0, 3).map((s) => <ShedCard key={s.id} shed={s} onOpen={() => setOpen(s)} />)}
          </div>
        </section>
      )}
      {open && <ShedDialog shed={open === 'new' ? null : open} onClose={() => setOpen(null)} />}
    </>
  );
}

import { useState, type FormEvent } from 'react';
import type { Rec } from '../../shared/index.ts';
import cow from './assets/cow.webp';
import { num, readNumber, t } from './bn.ts';
import { useFarm } from './farm.ts';
import { Dialog, Field, Icon } from './ui.tsx';

export type Shed = Rec<'sheds'>;

export function ShedCard({ shed, onOpen }: { shed: Shed; onOpen: () => void }) {
  const { ops } = useFarm();
  const mine = ops.filter((o) => o.entityId === shed.id);
  const problem = mine.some((o) => o.status === 'conflict');
  return (
    <button type="button" onClick={onOpen} className="flex min-h-[132px] flex-col items-start rounded-2xl bg-white p-5 text-left transition-colors hover:bg-stone-50">
      <span className="flex w-full items-start justify-between gap-3">
        <span className="text-xl font-semibold break-words [overflow-wrap:anywhere]">{shed.name}</span>
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-stone-100"><Icon name="arrow" size={18} /></span>
      </span>
      <span className="text-stone-600">{shed.capacity ? t.shed.cows(shed.capacity) : t.shed.noCapacity}</span>
      {mine.length > 0 && <span className={`chip mt-3 ${problem ? 'bg-brick-100 text-brick-700' : 'bg-amber-100 text-amber-700'}`}>{problem ? t.shed.problem : t.shed.waiting}</span>}
    </button>
  );
}

export function Sheds() {
  const { sheds } = useFarm();
  const [open, setOpen] = useState<Shed | 'new' | null>(null);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">{t.nav.sheds}</h1>
          <p className="text-stone-600">{t.shed.count(sheds.length)}</p>
        </div>
        {sheds.length > 0 && <button className="btn-main" onClick={() => setOpen('new')}><Icon name="plus" />{t.shed.add}</button>}
      </div>
      {sheds.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sheds.map((s) => <ShedCard key={s.id} shed={s} onOpen={() => setOpen(s)} />)}
        </div>
      ) : (
        <div className="panel grid justify-items-center py-10 text-center">
          <img src={cow} width={480} height={384} alt="" className="h-auto w-56" />
          <h2 className="text-xl font-semibold">{t.shed.empty}</h2>
          <p className="mt-1 mb-5 max-w-sm text-stone-600">{t.shed.emptySub}</p>
          <button className="btn-main" onClick={() => setOpen('new')}><Icon name="plus" />{t.shed.add}</button>
        </div>
      )}
      {open && <ShedDialog shed={open === 'new' ? null : open} onClose={() => setOpen(null)} />}
    </>
  );
}

export function ShedDialog({ shed, onClose }: { shed: Shed | null; onClose: () => void }) {
  const { store, sheds } = useFarm();
  const [errors, setErrors] = useState<{ name?: string; capacity?: string }>({});
  const [confirming, setConfirming] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get('name')).trim();
    const capacity = readNumber(String(f.get('capacity')));
    const bad: typeof errors = {};
    if (!name) bad.name = t.required;
    else if (sheds.some((s) => s.id !== shed?.id && s.name.toLowerCase() === name.toLowerCase())) bad.name = t.shed.nameTaken;
    if (capacity !== null && !(Number.isInteger(capacity) && capacity >= 1 && capacity <= 10000)) bad.capacity = t.shed.capacityBad;
    setErrors(bad);
    if (bad.name || bad.capacity) return;
    await store.save('sheds', shed?.id ?? null, { name, capacity, note: String(f.get('note')).trim() });
    onClose();
  }
  return (
    <Dialog title={shed ? t.shed.edit : t.shed.add} onClose={onClose}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <Field name="name" label={t.shed.name} placeholder={t.shed.namePh} defaultValue={shed?.name} error={errors.name} maxLength={100} autoFocus />
        <Field name="capacity" label={t.shed.capacity} placeholder={t.shed.capacityPh} defaultValue={shed?.capacity ? num(shed.capacity) : ''} error={errors.capacity} inputMode="numeric" />
        <Field name="note" label={t.shed.note} placeholder={t.shed.notePh} defaultValue={shed?.note} maxLength={500} />
        <div className="mt-2 flex flex-wrap gap-3">
          <button className="btn-main flex-1">{t.save}</button>
          {shed && (confirming
            ? <button type="button" className="btn-danger" onClick={async () => { await store.remove('sheds', shed.id); onClose(); }}>{t.shed.confirmDelete}</button>
            : <button type="button" className="btn-soft" onClick={() => setConfirming(true)}>{t.shed.delete}</button>)}
        </div>
      </form>
    </Dialog>
  );
}

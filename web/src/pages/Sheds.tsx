import { useState } from 'react';
import type { Row } from '../../../shared/model.ts';
import cow from '../assets/cow.webp';
import { t } from '../bn.ts';
import { toast, useFarm } from '../farm.ts';
import { FormDialog } from '../form.tsx';
import { Alert, Bar, ConfirmButton, Empty, Icon, Page } from '../ui.tsx';

export type Shed = Row<'sheds'>;
export function Sheds() {
  const { book, calc, ops } = useFarm();
  const [open, setOpen] = useState<Shed | 'new' | null>(null);
  const sheds = [...book.sheds].sort((a, b) => a.name.localeCompare(b.name, 'bn', { numeric: true }));
  return (
    <Page title={t.shed.title} sub={t.shed.count(sheds.length)} back="/more" actions={sheds.length > 0 && <button className="btn-main" onClick={() => setOpen('new')}><Icon name="plus" />{t.shed.add}</button>}>
      {sheds.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{sheds.map((s) => {
        const heads = calc.active.filter((c) => c.shedId === s.id).length, mine = ops.filter((o) => o.entityId === s.id), problem = mine.some((o) => o.status === 'conflict');
        return <button key={s.id} type="button" onClick={() => setOpen(s)} className="panel flex flex-col items-start p-5! text-left transition-colors hover:bg-stone-50"><span className="flex w-full items-start justify-between gap-3"><span className="text-xl font-semibold [overflow-wrap:anywhere]">{s.name}</span><span className="grid size-10 shrink-0 place-items-center rounded-full bg-stone-100"><Icon name="arrow" size={18} /></span></span><span className="text-stone-600">{t.shed.has(heads, s.capacity)}</span>{s.capacity && <span className="mt-3 w-full"><Bar value={heads / s.capacity} tone={heads > s.capacity ? 'bg-brick-400' : undefined} /></span>}{mine.length > 0 && <span className={`mt-3 ${problem ? 'chip-bad' : 'chip-warn'}`}>{problem ? t.shed.problem : t.shed.waiting}</span>}</button>;
      })}</div> : <Empty image={cow} title={t.shed.empty} sub={t.shed.emptySub}><button className="btn-main" onClick={() => setOpen('new')}><Icon name="plus" />{t.shed.add}</button></Empty>}
      {open && <ShedDialog shed={open === 'new' ? null : open} onClose={() => setOpen(null)} />}
    </Page>
  );
}
export function ShedDialog({ shed, onClose }: { shed: Shed | null; onClose: () => void }) {
  const { store, book, calc } = useFarm();
  const used = !!shed && calc.cows.some((c) => c.cow.places.some((p) => p.shedId === shed.id)), here = !!shed && calc.active.some((c) => c.shedId === shed.id);
  return <FormDialog title={shed ? t.shed.edit : t.shed.add} onClose={onClose} initial={shed ?? { name: '', capacity: null, note: '' }}
    fields={[{ key: 'name', label: t.shed.name, placeholder: t.shed.namePh, required: true }, { key: 'capacity', type: 'int', blank: true, placeholder: t.shed.capacityPh }, { key: 'note', type: 'area' }]}
    extra={() => (here ? <Alert tone="info">{t.shed.inUse}</Alert> : null)}
    footer={shed && !used && <ConfirmButton label={t.delete} sure={t.sureDelete} onConfirm={async () => { await store.remove('sheds', shed.id); onClose(); }} />}
    onSave={async (v) => { if (book.sheds.some((s) => s.id !== shed?.id && s.name.toLowerCase() === v.name.toLowerCase())) return { name: t.shed.nameTaken }; if (v.capacity !== null && (v.capacity < 1 || v.capacity > 10000)) return { capacity: t.shed.capacityBad }; await store.save('sheds', shed?.id ?? null, { name: v.name.slice(0, 100), capacity: v.capacity, note: v.note }); toast(t.saved); }} />;
}

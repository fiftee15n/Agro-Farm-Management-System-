import { useState } from 'react';
import { entitySchemas, type EntityData } from '../../../shared/index.ts';
import { TABLES, type Book } from '../../../shared/model.ts';
import { t } from '../bn.ts';
import { useFarm } from '../farm.ts';
import { ShedDialog, type Shed } from './Sheds.tsx';
import type { QueuedOp } from '../store.ts';
import { Icon } from '../ui.tsx';

/** Until the server accepts every kind of record, never say that all is sent. */
const onlyHere = (book: Book) => TABLES.some((name) => !(name in entitySchemas) && book[name].length > 0);
export function useSyncLabel(): { text: string; tone: string } {
  const { status, ops, store, book } = useFarm();
  if (store.demo) return { text: t.demo.chip, tone: 'bg-white text-stone-600' };
  const problems = ops.filter((o) => o.status === 'conflict').length;
  const waiting = new Set(ops.filter((o) => o.status === 'pending').map((o) => o.key)).size;
  if (problems) return { text: t.sync.problems(problems), tone: 'bg-brick-100 text-brick-700' };
  if (status === 'offline') return { text: waiting ? `${t.sync.offline}, ${t.sync.waiting(waiting)}` : t.sync.offline, tone: 'bg-amber-100 text-amber-700' };
  if (status === 'error') return { text: t.sync.error, tone: 'bg-brick-100 text-brick-700' };
  if (waiting) return { text: t.sync.waiting(waiting), tone: 'bg-amber-100 text-amber-700' };
  if (onlyHere(book)) return { text: t.sync.onlyHere, tone: 'bg-amber-100 text-amber-700' };
  return { text: status === 'syncing' ? t.sync.syncing : t.sync.synced, tone: 'bg-lime-200 text-lime-800' };
}

export function SyncPage() {
  const { store, status, ops, book } = useFarm();
  const label = useSyncLabel();
  const problems = ops.filter((o) => o.status === 'conflict');
  const waiting = ops.length > problems.length;
  return (
    <div className="mx-auto max-w-2xl">
      <a href="#/" className="mb-3 inline-flex min-h-11 items-center gap-2 font-medium text-stone-600"><span className="rotate-180"><Icon name="arrow" size={18} /></span>{t.back}</a>
      <div className="panel">
        <h1 className="mb-3 text-2xl font-semibold">{t.sync.title}</h1>
        <span className={`chip ${label.tone}`}>{label.text}</span>
        <p className="mt-3 text-stone-600">{store.demo ? t.demo.note : status === 'offline' ? t.sync.offlineHelp : waiting ? t.sync.waitingHelp : problems.length ? '' : onlyHere(book) ? t.local : t.sync.allGood}</p>
        <button className="btn-soft mt-5" disabled={status === 'syncing' || store.demo} onClick={() => void store.sync()}>{t.sync.now}</button>
      </div>
      {problems.map((op) => <Problem key={op.seq} op={op} />)}
    </div>
  );
}

function Problem({ op }: { op: QueuedOp }) {
  const { store } = useFarm();
  const [editing, setEditing] = useState(false);
  const mine = op.kind === 'delete' ? null : (op.data as EntityData['sheds']);
  const show = (s: EntityData['sheds'] | null) => (s ? (
    <>
      <p className="font-semibold [overflow-wrap:anywhere]">{s.name}</p>
      <p className="text-stone-600">{s.capacity ? t.shed.cows(s.capacity) : t.shed.noCapacity}</p>
      {s.note && <p className="text-stone-600 [overflow-wrap:anywhere]">{s.note}</p>}
    </>
  ) : <p className="text-stone-600">{t.sync.deleted}</p>);
  return (
    <section className="panel mt-4">
      <h2 className="mb-4 text-lg font-semibold">{t.sync[op.reason!]}</h2>
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-stone-100 p-4"><p className="mb-1 text-sm text-stone-500">{t.sync.mine}</p>{show(mine)}</div>
        {op.reason === 'stale' && <div className="rounded-xl bg-stone-100 p-4"><p className="mb-1 text-sm text-stone-500">{t.sync.theirs}</p>{show(op.current && !op.current.deleted ? op.current : null)}</div>}
      </div>
      <div className="flex flex-wrap gap-3">
        {op.reason === 'stale' ? (
          <>
            <button className="btn-main" onClick={() => void store.keepMine(op)}>{t.sync.keepMine}</button>
            <button className="btn-soft" onClick={() => void store.keepServer(op)}>{t.sync.keepTheirs}</button>
          </>
        ) : (
          <>
            {mine && <button className="btn-main" onClick={() => setEditing(true)}>{t.sync.edit}</button>}
            <button className="btn-soft" onClick={() => void store.keepServer(op)}>{t.sync.discard}</button>
          </>
        )}
      </div>
      {editing && <ShedDialog shed={{ ...mine!, id: op.entityId, rev: 0, deleted: false } as Shed} onClose={() => setEditing(false)} />}
    </section>
  );
}

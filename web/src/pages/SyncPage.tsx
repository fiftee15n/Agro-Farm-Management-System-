import { bnDigits, date, kg, monthName, t, taka } from '../bn.ts';
import { useFarm } from '../farm.ts';
import type { QueuedOp } from '../store.ts';
import { Page, Rows, Tag } from '../ui.tsx';

export function useSyncLabel(): { text: string; tone: string } {
  const { status, ops, store } = useFarm();
  if (store.demo) return { text: t.demo.chip, tone: 'bg-white text-stone-600' };
  const problems = ops.filter((o) => o.status === 'conflict').length;
  const waiting = new Set(ops.filter((o) => o.status === 'pending').map((o) => o.key)).size;
  if (problems) return { text: t.sync.problems(problems), tone: 'bg-brick-100 text-brick-700' };
  if (status === 'offline') return { text: waiting ? `${t.sync.offline}, ${t.sync.waiting(waiting)}` : t.sync.offline, tone: 'bg-amber-100 text-amber-700' };
  if (status === 'error') return { text: t.sync.error, tone: 'bg-brick-100 text-brick-700' };
  if (waiting) return { text: t.sync.waiting(waiting), tone: 'bg-amber-100 text-amber-700' };
  return { text: status === 'syncing' ? t.sync.syncing : t.sync.synced, tone: 'bg-lime-200 text-lime-800' };
}

export function SyncPage() {
  const { store, status, ops } = useFarm();
  const label = useSyncLabel();
  const problems = ops.filter((o) => o.status === 'conflict');
  const waiting = ops.length > problems.length;
  return (
    <div className="mx-auto max-w-2xl"><Page title={t.sync.title} back="/">
      <div className="panel">
        <span className={`chip ${label.tone}`}>{label.text}</span>
        <p className="mt-3 text-stone-600">{store.demo ? t.demo.note : status === 'offline' ? t.sync.offlineHelp : waiting ? t.sync.waitingHelp : problems.length ? '' : t.sync.allGood}</p>
        <button className="btn-soft mt-5" disabled={status === 'syncing' || store.demo} onClick={() => void store.sync()}>{t.sync.now}</button>
      </div>
      {problems.map((op) => <Problem key={op.seq} op={op} />)}
    </Page></div>
  );
}

type Fields = Record<string, unknown>;
const moneyKeys = ['price', 'amount', 'pay', 'advance'], weightKeys = ['weight', 'startWeight'];
const words: Record<string, Record<string, string>> = { breed: t.breed, sex: t.sex, place: t.place, kind: t.medical.kind, category: t.expense.kinds };
function show(key: string, v: unknown): string {
  if (v === null || v === undefined || v === '') return t.none;
  if (key === 'photo') return t.f.photo;
  if (typeof v === 'number') return moneyKeys.includes(key) ? taka(v) : weightKeys.includes(key) ? kg(v) : bnDigits(String(v));
  if (typeof v === 'boolean') return v ? t.yes : t.no;
  if (key === 'cowIds') return t.cow.count((v as string[]).length);
  if (Array.isArray(v)) return v.map((x) => show('', x)).join(', ');
  if (typeof v === 'object') return Object.entries(v).filter(([, x]) => x !== null && x !== '' && x !== 0).map(([k, x]) => show(k, x)).join(', ');
  const s = String(v);
  return words[key]?.[s] ?? (/^\d{4}-\d{2}-\d{2}$/.test(s) ? date(s) : /^\d{4}-\d{2}$/.test(s) ? monthName(s) : bnDigits(s));
}

function Problem({ op }: { op: QueuedOp }) {
  const { store, calc, book } = useFarm();
  const mine = op.kind === 'delete' ? null : (op.data as Fields), theirs = op.current && !op.current.deleted ? (op.current as unknown as Fields) : null, any = mine ?? theirs ?? {};
  // When both exist, only what differs is shown.
  const keys = Object.keys(any).filter((k) => !['id', 'rev', 'deleted', 'cowId', 'staffId'].includes(k) && (!mine || !theirs || JSON.stringify(mine[k]) !== JSON.stringify(theirs[k])) && (mine && theirs ? true : ![null, ''].includes(any[k] as null)));
  const side = (x: Fields | null) => (x ? <Rows rows={keys.map((k) => [(t.f[k] ?? k).split(' (')[0], show(k, x[k])])} /> : <p className="text-stone-600">{t.sync.deleted}</p>);
  const tag = op.entity === 'cows' ? String(any.tag ?? '') : calc.cowById.get(String(any.cowId))?.cow.tag;
  const who = op.entity === 'staff' ? String(any.name ?? '') : book.staff.find((s) => s.id === any.staffId)?.name;
  return (
    <section className="panel mt-4">
      <p className="mb-2 flex flex-wrap items-center gap-2 font-medium text-stone-600">{t.sync.kinds[op.entity]} {tag && <Tag>{tag}</Tag>}{who}</p>
      <h2 className="mb-4 text-lg font-semibold">{t.sync[op.reason!]}</h2>
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <div className="tile"><p className="mb-1 text-sm text-stone-500">{t.sync.mine}</p>{side(mine)}</div>
        {op.reason === 'stale' && <div className="tile"><p className="mb-1 text-sm text-stone-500">{t.sync.theirs}</p>{side(theirs)}</div>}
      </div>
      <div className="flex flex-wrap gap-3">
        {op.reason === 'stale' ? <>
          <button className="btn-main" onClick={() => void store.keepMine(op)}>{t.sync.keepMine}</button>
          <button className="btn-soft" onClick={() => void store.keepServer(op)}>{t.sync.keepTheirs}</button>
        </> : <>
          {mine && op.entity === 'cows' && <a className="btn-main" href={`#/cows/${op.entityId}/edit`}>{t.sync.edit}</a>}
          <button className="btn-soft" onClick={() => void store.keepServer(op)}>{t.sync.discard}</button>
        </>}
      </div>
    </section>
  );
}

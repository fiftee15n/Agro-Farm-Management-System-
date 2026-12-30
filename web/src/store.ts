// Records live on the phone first. Each change is also put in a queue (ops) and sent when possible.
import Dexie, { type Table } from 'dexie';
import { entitySchemas, type Entity, type EntityData, type Me, type Op, type OpResult, type PullResponse, type Rec } from '../../shared/index.ts';
import { api, ApiError } from './api.ts';

export type QueuedOp = Op & {
  seq?: number;
  key: string;
  status: 'pending' | 'conflict';
  reason?: 'stale' | 'duplicate' | 'invalid';
  current?: Rec | null;
};
export type SyncStatus = 'synced' | 'syncing' | 'offline' | 'error' | 'login';

const entities = Object.keys(entitySchemas) as Entity[];
const uuid = () => {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + x.toString(16).padStart(2, '0')).join('');
};

export class FarmStore {
  readonly farmId: string;
  readonly db: Dexie;
  readonly ops: Table<QueuedOp, number>;
  readonly meta: Table<{ key: string; value: number }, string>;
  status: SyncStatus = 'syncing';
  private listeners = new Set<() => void>();
  private running = false;
  private again = false;

  constructor(farmId: string) {
    this.farmId = farmId;
    // One database per farm, so two accounts on the same phone never mix.
    this.db = new Dexie(`farm-${farmId}`);
    this.db.version(1).stores({ sheds: 'id', ops: '++seq, key, status', meta: 'key' });
    this.ops = this.db.table('ops');
    this.meta = this.db.table('meta');
  }

  table<E extends Entity>(e: E): Table<Rec<E>, string> { return this.db.table(e); }
  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => void this.listeners.delete(fn); };
  getStatus = () => this.status;
  private setStatus(s: SyncStatus) {
    this.status = s;
    this.listeners.forEach((fn) => fn());
  }
  private rw<T>(fn: () => Promise<T>) { return this.db.transaction('rw', this.db.tables, fn); }

  /** Saves a new record (id = null) or changes one. Works without internet. */
  async save<E extends Entity>(entity: E, id: string | null, data: EntityData[E]) {
    await this.change(entity, id ?? uuid(), 'upsert', data);
  }
  async remove(entity: Entity, id: string) { await this.change(entity, id, 'delete', null); }

  private async change(entity: Entity, id: string, kind: Op['kind'], data: unknown) {
    const key = `${entity}:${id}`;
    await this.rw(async () => {
      const table = this.table(entity);
      const old = await table.get(id);
      const queued = await this.ops.where('key').equals(key).sortBy('seq');
      const stuck = queued.find((o) => o.status === 'conflict');
      const next = { opId: uuid(), kind, data, status: 'pending' as const };
      if (kind === 'delete' && stuck && !stuck.current) {
        // The server never accepted it, so there is nothing to delete there.
        await this.ops.where('key').equals(key).delete();
        await table.delete(id);
        return;
      }
      if (stuck) {
        // The new values are the owner's answer to the problem, so they replace everything still queued.
        await this.ops.where('key').equals(key).delete();
        await this.ops.add({ ...next, key, entity, entityId: id, baseRev: stuck.current?.rev ?? 0 });
      } else {
        await this.ops.add({ ...next, key, entity, entityId: id, baseRev: old?.rev ?? 0 });
      }
      await table.put({ ...old, ...(data as object), id, rev: old?.rev ?? 0, deleted: kind === 'delete' } as Rec);
    });
    void this.sync();
  }

  async keepMine(op: QueuedOp) { await this.change(op.entity, op.entityId, op.kind, op.data); }
  async keepServer(op: QueuedOp) {
    await this.rw(async () => {
      await this.ops.where('key').equals(op.key).delete();
      if (op.current && !op.current.deleted) await this.table(op.entity).put(op.current);
      else await this.table(op.entity).delete(op.entityId);
    });
  }

  async sync() {
    if (this.running) { this.again = true; return; }
    this.running = true;
    try {
      this.setStatus('syncing');
      do {
        this.again = false;
        // Only one open tab sends at a time.
        if (navigator.locks) await navigator.locks.request(`sync-${this.farmId}`, () => this.exchange());
        else await this.exchange();
      } while (this.again);
      this.setStatus('synced');
    } catch (e) {
      const err = e instanceof ApiError ? e : null;
      if (!err) console.error(e);
      this.setStatus(err?.code === 'offline' ? 'offline' : err?.status === 401 || err?.status === 409 ? 'login' : 'error');
    } finally {
      this.running = false;
    }
  }

  private async exchange() {
    for (;;) {
      // The oldest change of each record. Later ones wait, because they build on its result.
      const first = new Map<string, QueuedOp>();
      for (const o of await this.ops.orderBy('seq').toArray()) if (!first.has(o.key)) first.set(o.key, o);
      const batch = [...first.values()].filter((o) => o.status === 'pending').slice(0, 50);
      if (!batch.length) break;
      const ops = batch.map(({ opId, entity, entityId, kind, baseRev, data }) => ({ opId, entity, entityId, kind, baseRev, data }));
      const { results } = await api<{ results: OpResult[] }>('POST', '/sync/push', { ops }, this.farmId);
      await this.rw(async () => { for (const r of results) await this.settle(batch.find((o) => o.opId === r.opId)!, r); });
    }
    const since = (await this.meta.get('cursor'))?.value ?? 0;
    const { cursor, records } = await api<PullResponse>('GET', `/sync/pull?since=${since}`, undefined, this.farmId);
    await this.rw(async () => {
      for (const e of entities) {
        for (const rec of records[e]) {
          if (await this.ops.where('key').equals(`${e}:${rec.id}`).count()) continue; // Never replace what is not sent yet.
          if (rec.deleted) await this.table(e).delete(rec.id);
          else await this.table(e).put(rec);
        }
      }
      await this.meta.put({ key: 'cursor', value: cursor });
    });
  }

  private async settle(op: QueuedOp, r: OpResult) {
    if (r.status === 'conflict') {
      await this.ops.update(op.seq!, { status: 'conflict', reason: r.reason, current: r.current });
      return;
    }
    await this.ops.delete(op.seq!);
    const later = await this.ops.where('key').equals(op.key).modify({ baseRev: r.rev });
    if (op.kind === 'delete' && !later) await this.table(op.entity).delete(op.entityId);
    else await this.table(op.entity).update(op.entityId, { rev: r.rev } as never);
  }

  /** Syncs at start, when internet returns, when the app is reopened, and every 30 seconds. */
  start() {
    const go = () => void this.sync();
    const seen = () => { if (!document.hidden) go(); };
    go();
    addEventListener('online', go);
    document.addEventListener('visibilitychange', seen);
    const timer = setInterval(seen, 30000);
    return () => {
      removeEventListener('online', go);
      document.removeEventListener('visibilitychange', seen);
      clearInterval(timer);
    };
  }
}

const ME = 'me';
export const savedMe = (): Me | null => JSON.parse(localStorage.getItem(ME) ?? 'null');
export const saveMe = (me: Me | null) => (me ? localStorage.setItem(ME, JSON.stringify(me)) : localStorage.removeItem(ME));

import type { FastifyInstance } from 'fastify';
import { entitySchemas, pushSchema, type Entity, type Me, type Op, type OpResult, type PullResponse, type Rec } from '../../shared/index.ts';
import { requireLogin } from './auth.ts';
import type { Db, Queryable } from './db.ts';

const entities = Object.keys(entitySchemas) as Entity[];
type Stored = { id: string; rev: number; deleted: boolean; data: object };
const toRec = ({ data, ...r }: Stored) => ({ ...data, ...r }) as Rec;
/** Photos are large, so the change history only notes that there was one. */
const forLog = (x: object | null) => x && JSON.stringify(x, (k, v) => (k === 'photo' && v ? '(photo)' : v));

async function applyOp(q: Queryable, me: Me, op: Op): Promise<OpResult> {
  const farmId = me.farm.id;
  // Locking the farm row makes entries save one at a time, so numbers are never skipped or shared.
  const { sync_seq } = (await q.query<{ sync_seq: number }>('SELECT sync_seq FROM farms WHERE id = $1 FOR UPDATE', [farmId])).rows[0];

  const seen = (await q.query<{ rev: number }>('SELECT rev FROM sync_log WHERE farm_id = $1 AND op_id = $2', [farmId, op.opId])).rows[0];
  if (seen) return { opId: op.opId, status: 'applied', rev: seen.rev };

  const row = (await q.query<Stored>('SELECT id, rev, deleted, data FROM records WHERE farm_id = $1 AND entity = $2 AND id = $3', [farmId, op.entity, op.entityId])).rows[0];
  const current = row ? toRec(row) : null;
  const conflict = (reason: 'stale' | 'duplicate' | 'invalid'): OpResult => ({ opId: op.opId, status: 'conflict', reason, current });
  if ((current?.rev ?? 0) !== op.baseRev) return conflict('stale');

  const rev = sync_seq + 1;
  let after: object | null = null;
  if (op.kind === 'delete') {
    if (!current) return conflict('invalid');
    await q.query('UPDATE records SET deleted = true, rev = $4, updated_at = now() WHERE farm_id = $1 AND entity = $2 AND id = $3', [farmId, op.entity, op.entityId, rev]);
  } else {
    const parsed = entitySchemas[op.entity].safeParse(op.data);
    if (!parsed.success) return conflict('invalid');
    after = parsed.data;
    if (op.entity === 'cows') {
      const taken = await q.query(
        "SELECT 1 FROM records WHERE farm_id = $1 AND entity = 'cows' AND id <> $2 AND NOT deleted AND lower(data->>'tag') = lower($3)",
        [farmId, op.entityId, (after as { tag: string }).tag]);
      if (taken.rows[0]) return conflict('duplicate');
    }
    await q.query(
      `INSERT INTO records (farm_id, entity, id, rev, data) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (farm_id, entity, id) DO UPDATE SET rev = excluded.rev, data = excluded.data, deleted = false, updated_at = now()`,
      [farmId, op.entity, op.entityId, rev, JSON.stringify(after)]);
  }
  await q.query('UPDATE farms SET sync_seq = $2 WHERE id = $1', [farmId, rev]);
  await q.query('INSERT INTO sync_log (farm_id, op_id, rev) VALUES ($1, $2, $3)', [farmId, op.opId, rev]);
  await q.query(
    `INSERT INTO audit_log (farm_id, user_id, entity, entity_id, action, before, after) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [farmId, me.user.id, op.entity, op.entityId, op.kind, forLog(current), forLog(after)]);
  return { opId: op.opId, status: 'applied', rev };
}

export function syncRoutes(app: FastifyInstance, db: Db) {
  const login = requireLogin(db);
  const preHandler: typeof login = async (req, reply) => {
    await login(req, reply);
    if (reply.sent) return;
    // A tab left open from another account must not send its entries into this farm.
    if (req.headers['x-farm-id'] !== req.me.farm.id) return reply.code(409).send({ error: 'wrong_farm' });
  };

  app.post('/api/sync/push', { preHandler }, async (req) => {
    const { ops } = pushSchema.parse(req.body);
    const results: OpResult[] = [];
    for (const op of ops) results.push(await db.tx((q) => applyOp(q, req.me, op)));
    return { results };
  });

  app.get<{ Querystring: { since?: string } }>('/api/sync/pull', { preHandler }, async (req): Promise<PullResponse> => {
    const since = Math.max(0, Math.trunc(Number(req.query.since)) || 0);
    const farmId = req.me.farm.id;
    // Read the counter first. Anything saved after this line is simply sent again next time.
    const cursor = (await db.query<{ sync_seq: number }>('SELECT sync_seq FROM farms WHERE id = $1', [farmId])).rows[0].sync_seq;
    const records = Object.fromEntries(entities.map((e) => [e, [] as Rec[]]));
    const { rows } = await db.query<Stored & { entity: Entity }>('SELECT entity, id, rev, deleted, data FROM records WHERE farm_id = $1 AND rev > $2 ORDER BY rev', [farmId, since]);
    for (const { entity, ...row } of rows) records[entity]?.push(toRec(row));
    return { cursor, records: records as PullResponse['records'] };
  });
}

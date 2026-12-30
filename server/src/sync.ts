import type { FastifyInstance } from 'fastify';
import { entitySchemas, pushSchema, type Entity, type Me, type Op, type OpResult, type PullResponse, type Rec } from '../../shared/index.ts';
import { requireLogin } from './auth.ts';
import type { Db, Queryable } from './db.ts';

/** How each record type is stored. Names here are trusted: they are never taken from a request. */
const tables: { [E in Entity]: { columns: string[]; unique?: string } } = {
  sheds: { columns: ['name', 'capacity', 'note'], unique: 'name' },
};
const entities = Object.keys(tables) as Entity[];
const select = (e: Entity) => `SELECT id, rev, deleted, ${tables[e].columns.join(', ')} FROM ${e}`;

async function applyOp(q: Queryable, me: Me, op: Op): Promise<OpResult> {
  const farmId = me.farm.id;
  const { columns, unique } = tables[op.entity];
  // Locking the farm row makes entries save one at a time, so numbers are never skipped or shared.
  const { sync_seq } = (await q.query<{ sync_seq: number }>('SELECT sync_seq FROM farms WHERE id = $1 FOR UPDATE', [farmId])).rows[0];

  const seen = (await q.query<{ rev: number }>('SELECT rev FROM sync_log WHERE farm_id = $1 AND op_id = $2', [farmId, op.opId])).rows[0];
  if (seen) return { opId: op.opId, status: 'applied', rev: seen.rev };

  const current = (await q.query<Rec>(`${select(op.entity)} WHERE farm_id = $1 AND id = $2`, [farmId, op.entityId])).rows[0] ?? null;
  const conflict = (reason: 'stale' | 'duplicate' | 'invalid'): OpResult => ({ opId: op.opId, status: 'conflict', reason, current });
  if ((current?.rev ?? 0) !== op.baseRev) return conflict('stale');

  const rev = sync_seq + 1;
  let after: Record<string, unknown> | null = null;
  if (op.kind === 'delete') {
    if (!current) return conflict('invalid');
    await q.query(`UPDATE ${op.entity} SET deleted = true, rev = $3, updated_at = now() WHERE farm_id = $1 AND id = $2`, [farmId, op.entityId, rev]);
  } else {
    const parsed = entitySchemas[op.entity].safeParse(op.data);
    if (!parsed.success) return conflict('invalid');
    after = parsed.data;
    if (unique) {
      const taken = await q.query(
        `SELECT 1 FROM ${op.entity} WHERE farm_id = $1 AND id <> $2 AND NOT deleted AND lower(${unique}) = lower($3)`,
        [farmId, op.entityId, after[unique]]);
      if (taken.rows[0]) return conflict('duplicate');
    }
    await q.query(
      `INSERT INTO ${op.entity} (farm_id, id, rev, ${columns.join(', ')})
       VALUES ($1, $2, $3, ${columns.map((_, i) => `$${i + 4}`).join(', ')})
       ON CONFLICT (farm_id, id) DO UPDATE SET rev = excluded.rev, deleted = false, updated_at = now(),
         ${columns.map((c) => `${c} = excluded.${c}`).join(', ')}`,
      [farmId, op.entityId, rev, ...columns.map((c) => after![c])]);
  }
  await q.query('UPDATE farms SET sync_seq = $2 WHERE id = $1', [farmId, rev]);
  await q.query('INSERT INTO sync_log (farm_id, op_id, rev) VALUES ($1, $2, $3)', [farmId, op.opId, rev]);
  await q.query(
    `INSERT INTO audit_log (farm_id, user_id, entity, entity_id, action, before, after) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [farmId, me.user.id, op.entity, op.entityId, op.kind, current && JSON.stringify(current), after && JSON.stringify(after)]);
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
    const records = {} as PullResponse['records'];
    for (const e of entities) {
      records[e] = (await db.query<Rec>(`${select(e)} WHERE farm_id = $1 AND rev > $2 ORDER BY rev`, [farmId, since])).rows;
    }
    return { cursor, records };
  });
}

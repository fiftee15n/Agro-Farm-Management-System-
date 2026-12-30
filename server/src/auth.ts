import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { farmSettingsSchema, loginSchema, normalizePhone, registerSchema, type Me } from '../../shared/index.ts';
import type { Db } from './db.ts';

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const SESSION_DAYS = 90;
export const COOKIE = 'session';

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await scryptAsync(password, salt, 64)).toString('hex')}`;
}
async function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':').map((h) => Buffer.from(h, 'hex'));
  return timingSafeEqual(await scryptAsync(password, salt, 64), hash);
}
const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');
// Checked when the phone number is unknown, so both cases take the same time.
const dummyHash = hashPassword(randomUUID());

type Row = { user_id: string; user_name: string; phone: string; farm_id: string; farm_name: string; maund_kg: string };
const toMe = (r: Row): Me => ({
  user: { id: r.user_id, name: r.user_name, phone: r.phone },
  farm: { id: r.farm_id, name: r.farm_name, maundKg: Number(r.maund_kg) },
});
const ME = `SELECT u.id user_id, u.name user_name, u.phone, f.id farm_id, f.name farm_name, f.maund_kg
            FROM users u JOIN farms f ON f.id = u.farm_id`;

declare module 'fastify' {
  interface FastifyRequest { me: Me }
}

export function requireLogin(db: Db) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    const token = req.cookies[COOKIE];
    const { rows } = token
      ? await db.query<Row>(`${ME} JOIN sessions s ON s.user_id = u.id WHERE s.token_hash = $1 AND s.expires_at > now()`, [hashToken(token)])
      : { rows: [] };
    if (!rows[0]) return reply.code(401).send({ error: 'login_required' });
    req.me = toMe(rows[0]);
  };
}

export type AuthOptions = { secureCookie: boolean; allowRegistration: boolean; rateLimit: boolean };

export function authRoutes(app: FastifyInstance, db: Db, opts: AuthOptions) {
  const cookie = { path: '/', httpOnly: true, sameSite: 'lax' as const, secure: opts.secureCookie };

  async function startSession(reply: FastifyReply, userId: string) {
    const token = randomBytes(32).toString('base64url');
    await db.query('DELETE FROM sessions WHERE expires_at < now()');
    await db.query(`INSERT INTO sessions VALUES ($1, $2, now() + interval '${SESSION_DAYS} days')`, [hashToken(token), userId]);
    reply.setCookie(COOKIE, token, { ...cookie, maxAge: SESSION_DAYS * 86400 });
    return toMe((await db.query<Row>(`${ME} WHERE u.id = $1`, [userId])).rows[0]);
  }
  // Counted per phone number and address: guessing is slowed, but nobody can lock out someone else.
  const loginLimit = opts.rateLimit && {
    max: 10,
    timeWindow: '10 minutes',
    hook: 'preHandler' as const,
    keyGenerator: (req: FastifyRequest) => {
      const p = (req.body as { phone?: unknown } | null)?.phone;
      return `${req.ip}|${typeof p === 'string' ? normalizePhone(p) : ''}`;
    },
  };
  const registerLimit = opts.rateLimit && { max: 10, timeWindow: '1 hour' };

  app.post('/api/auth/register', { config: { rateLimit: registerLimit } }, async (req, reply) => {
    if (!opts.allowRegistration) return reply.code(403).send({ error: 'registration_closed' });
    const input = registerSchema.parse(req.body);
    const userId = randomUUID();
    const hash = await hashPassword(input.password);
    const created = await db.tx(async (q) => {
      const farmId = randomUUID();
      if ((await q.query('SELECT 1 FROM users WHERE phone = $1', [input.phone])).rows[0]) return false;
      await q.query('INSERT INTO farms (id, name) VALUES ($1, $2)', [farmId, input.farmName]);
      await q.query('INSERT INTO users (id, farm_id, name, phone, password_hash) VALUES ($1, $2, $3, $4, $5)',
        [userId, farmId, input.ownerName, input.phone, hash]);
      return true;
    });
    if (!created) return reply.code(409).send({ error: 'phone_taken' });
    return startSession(reply, userId);
  });

  app.post('/api/auth/login', { config: { rateLimit: loginLimit } }, async (req, reply) => {
    const input = loginSchema.parse(req.body);
    const user = (await db.query<{ id: string; password_hash: string }>(
      'SELECT id, password_hash FROM users WHERE phone = $1', [input.phone])).rows[0];
    const ok = await checkPassword(input.password, user?.password_hash ?? (await dummyHash));
    if (!user || !ok) return reply.code(401).send({ error: 'wrong_login' });
    return startSession(reply, user.id);
  });

  app.post('/api/auth/logout', async (req, reply) => {
    const token = req.cookies[COOKIE];
    if (token) await db.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
    reply.clearCookie(COOKIE, cookie);
    return { ok: true };
  });

  app.get('/api/me', { preHandler: requireLogin(db) }, async (req) => req.me);

  app.put('/api/farm', { preHandler: requireLogin(db) }, async (req) => {
    const s = farmSettingsSchema.parse(req.body);
    const { farm, user } = req.me;
    await db.tx(async (q) => {
      await q.query('UPDATE farms SET name = $2, maund_kg = $3 WHERE id = $1', [farm.id, s.name, s.maundKg]);
      await q.query(
        `INSERT INTO audit_log (farm_id, user_id, entity, entity_id, action, before, after)
         VALUES ($1, $2, 'farm', $1, 'update', $3, $4)`,
        [farm.id, user.id, JSON.stringify(farm), JSON.stringify(s)]);
    });
    return { ...req.me, farm: { id: farm.id, ...s } } satisfies Me;
  });
}

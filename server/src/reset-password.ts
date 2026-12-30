// Usage: npm run reset-password -- 01712345678
// With the embedded database, stop the app first: only one program may open it.
import { randomBytes } from 'node:crypto';
import { normalizePhone } from '../../shared/index.ts';
import { hashPassword } from './auth.ts';
import { config } from './config.ts';
import { openDb } from './db.ts';

const phone = normalizePhone(process.argv[2] ?? '');
if (!phone) throw new Error('Give a phone number, for example: npm run reset-password -- 01712345678');
const db = await openDb(config.db);
const password = randomBytes(6).toString('hex');
const { rows } = await db.query<{ id: string }>('UPDATE users SET password_hash = $2 WHERE phone = $1 RETURNING id', [phone, await hashPassword(password)]);
if (rows[0]) await db.query('DELETE FROM sessions WHERE user_id = $1', [rows[0].id]);
console.log(rows[0] ? `New password: ${password}` : 'No account has this phone number');
await db.close();

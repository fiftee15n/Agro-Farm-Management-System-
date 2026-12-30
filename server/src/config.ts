import { fileURLToPath } from 'node:url';

const production = process.env.NODE_ENV === 'production';
if (production && !process.env.DATABASE_URL) throw new Error('DATABASE_URL must be set in production');

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export const config = {
  db: { url: process.env.DATABASE_URL, dataDir: process.env.DATA_DIR ?? path('../.data/pg') },
  webDir: path('../../web/dist'),
  host: process.env.HOST ?? '127.0.0.1',
  port: Number(process.env.PORT ?? 4000),
  secureCookie: production,
  // Closed in production until the admin approval screen exists (phase 8).
  allowRegistration: production ? process.env.ALLOW_REGISTRATION === 'true' : true,
  trustProxy: process.env.TRUST_PROXY === 'true',
};

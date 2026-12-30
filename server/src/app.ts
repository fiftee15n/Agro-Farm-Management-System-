import { existsSync } from 'node:fs';
import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import Fastify from 'fastify';
import { ZodError } from 'zod';
import { authRoutes, type AuthOptions } from './auth.ts';
import type { Db } from './db.ts';
import { syncRoutes } from './sync.ts';

export async function buildApp(db: Db, opts: Partial<AuthOptions> & { webDir?: string; logger?: boolean; trustProxy?: boolean } = {}) {
  const app = Fastify({ logger: opts.logger ? { level: 'warn' } : false, trustProxy: opts.trustProxy ?? false, bodyLimit: 4_000_000 });
  await app.register(cookie);
  await app.register(rateLimit, { global: false });

  app.setErrorHandler((err: Error & { statusCode?: number }, req, reply) => {
    if (err instanceof ZodError) return reply.code(400).send({ error: 'invalid', fields: err.issues.map((i) => i.path.join('.')) });
    const code = err.statusCode ?? 500;
    if (code === 429) return reply.code(429).send({ error: 'too_many_tries' });
    if (code >= 500) req.log.error(err);
    return reply.code(code).send({ error: code >= 500 ? 'server_error' : 'bad_request' });
  });

  authRoutes(app, db, { secureCookie: false, allowRegistration: true, rateLimit: true, ...opts });
  syncRoutes(app, db);
  app.get('/api/health', async () => ({ ok: true }));

  if (opts.webDir && existsSync(opts.webDir)) {
    await app.register(fastifyStatic, {
      root: opts.webDir,
      cacheControl: false,
      setHeaders: (reply, path) =>
        reply.header('cache-control', /[\\/]assets[\\/]/.test(path) ? 'public, max-age=31536000, immutable' : 'no-cache'),
    });
  }
  return app;
}

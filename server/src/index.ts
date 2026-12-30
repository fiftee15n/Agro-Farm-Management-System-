import { buildApp } from './app.ts';
import { config } from './config.ts';
import { openDb } from './db.ts';

const db = await openDb(config.db);
const app = await buildApp(db, { ...config, logger: true });
await app.listen({ host: config.host, port: config.port });
console.log(`Ready: http://localhost:${config.port}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, async () => {
    await app.close();
    await db.close();
    process.exit(0);
  });
}

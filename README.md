# গরুর খামার (Cow Farm Management)

The features are in [PROJECT_PLAN.md](PROJECT_PLAN.md). How it is built, tested and released is in [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).

## Run it

Needs Node.js 24 or newer.

```
npm install
npm start
```

Open http://localhost:4000 and create your farm, or press the sample farm button to look around without an account.

**This is not online yet.** Everything is saved on the computer that runs the server, so make your own backups until step 4 is finished.

Data is saved in `server/.data`. **Do not delete that folder.** To back it up, stop the app and copy the folder.

Forgot the password? Stop the app, then run `npm run reset-password -- 01712345678`.

## For developers

| Command | What it does |
|---|---|
| `npm run dev` | Server on 4000 and live-reloading app on 5173 (offline mode works only with `npm start`) |
| `npm test` | Server and calculation tests |
| `npm run test:e2e` | Builds the app, then tests offline entry, every page and a farmer's first days in Chrome |
| `npm run typecheck` | Checks types |
| `node art/icons.ts` | Makes the app icon files again from `web/public/icon.svg` |

- `shared/`: rules used by both sides. Record types are in `model.ts`, all calculations in `calc.ts`. Add new record types to `schemas`. They are saved and synced without other changes.
- `server/`: Fastify and SQL. Add database changes as a new file in `server/migrations`.
- `web/`: React app. All screen text is in `web/src/bn.ts`.

Settings for a real server: `NODE_ENV=production`, `DATABASE_URL` (PostgreSQL), `HOST`, `PORT`, `TRUST_PROXY=true` when behind a proxy, `ALLOW_REGISTRATION=true` to let new farms sign up. It must be served over HTTPS, or login and offline mode will not work.

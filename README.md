# গরুর খামার (Cow Farm Management)

The feature plan and development order are in [PROJECT_PLAN.md](PROJECT_PLAN.md).

## Run it

Needs Node.js 24 or newer.

```
npm install
npm start
```

Open http://localhost:4000 and create your farm.

Data is saved in `server/.data`. **Do not delete that folder.** To back it up, stop the app and copy the folder.

Forgot the password? Stop the app, then run `npm run reset-password -- 01712345678`.

## For developers

| Command | What it does |
|---|---|
| `npm run dev` | Server on 4000 and live-reloading app on 5173 (offline mode works only with `npm start`) |
| `npm test` | Server tests |
| `npm run test:e2e` | Builds the app and tests offline entry in Chrome |
| `npm run typecheck` | Checks types |
| `node art/render.ts` | Draws the 3D pictures and icons again |

- `shared/`: rules used by both sides. Add new offline record types to `entitySchemas`.
- `server/`: Fastify and SQL. Add database changes as a new file in `server/migrations`.
- `web/`: React app. All screen text is in `web/src/bn.ts`.

Settings for a real server: `NODE_ENV=production`, `DATABASE_URL` (PostgreSQL), `HOST`, `PORT`, `TRUST_PROXY=true` when behind a proxy, `ALLOW_REGISTRATION=true` to let new farms sign up. It must be served over HTTPS, or login and offline mode will not work.

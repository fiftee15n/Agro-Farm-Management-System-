# Implementation Plan

**Date:** 30 December 2026

[PROJECT_PLAN.md](PROJECT_PLAN.md) says what the system does. This file says how it is built and what comes next.

| Step | Result | Status |
|---|---|---|
| 1. Base | Bangla app, login, offline entry | ✅ Done |
| 2. Screens | The five simple pages, with a sample farm | ✅ Built, waiting for your review |
| 3. Backend and database | Every record is saved on the server and synced between devices | ✅ Working on this computer. Remaining work is listed below. |
| 4. Go online | Test server, live server, secure address, daily backup | |
| 5. Your farm uses it | Real records before Eid-ul-Adha 2027 | |
| 6. Ready to sell | Packages, admin screen, guide, trial with other farms | |

## How it works

- **`shared/`**: record types and all calculations, used by both sides
- **`web/`**: screens. Every entry is saved on the device first, then sent.
- **`server/`**: login and sync. One `records` table holds every kind of record, separated by farm.
- If two devices change the same record, the owner chooses which one is right.
- Totals are always calculated from the entries, so correcting an old entry corrects every total.
- Money is kept in whole poisha and weight in whole grams.
- Dates follow Bangladesh time.

## Still to do

**Step 3**
- [ ] Run the server tests on a real PostgreSQL server
- [ ] Automatic checks on GitHub for every change
- [ ] Random sync test with two devices
- [ ] Send data in pages, for farms with many photos

**Step 4**
- [ ] Docker package, test and live servers, HTTPS and security headers
- [ ] Nightly backup outside the server, with a tested restore
- [ ] Password change
- [ ] Tests on a real Android phone and iPhone

**Step 5**
- [ ] Your real cows, workers and expenses are entered and checked for one month

**Step 6**
- [ ] Packages, free trial and an admin screen
- [ ] First-use guide, privacy and terms pages
- [ ] Data export
- [ ] Trial with 3 to 5 farms

## Needed from you

| What | For step |
|---|---|
| Your comments on the five pages | Now |
| Should the GitHub repo be private? It is recommended, because you plan to sell this. | Now |
| Cloud server account, paid by you | 4 |
| App name and web address | 4 |

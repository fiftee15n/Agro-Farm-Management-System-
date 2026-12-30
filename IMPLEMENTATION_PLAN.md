# Full-Stack Implementation Plan

**Date:** 30 December 2026
**Status:** Step 2 (all screens) is ready for the owner to try. Step 3 (backend and database) is next.

[PROJECT_PLAN.md](PROJECT_PLAN.md) says **what** the system does. This file says **how** we build, test and release it, and in what order.

**Contents:** [1 Overview](#1-overview) · [2 Architecture](#2-architecture) · [3 Database](#3-database) · [4 Backend](#4-backend) · [5 Frontend](#5-frontend) · [6 QA and testing](#6-qa-and-testing) · [7 CI/CD](#7-cicd-pipeline) · [8 Hosting and safety](#8-hosting-backup-and-security) · [9 Build steps](#9-build-steps) · [10 What we need from you](#10-what-we-need-from-you)

---

## 1. Overview

The order was chosen by the owner: finish every screen first, then the backend and database, then publish.

| Step | Result | Status |
|---|---|---|
| 1. Base | Bangla app, login, sheds, offline entry | ✅ Done |
| 2. All screens | Every screen works with real entries saved on the device, plus a sample farm | ✅ Built, waiting for your review |
| 3. Backend and database | Every record is saved on the server and synced between devices | Next |
| 4. Go online | Test server, live server, secure address, daily backup | |
| 5. Your farm uses it | Real records before Eid-ul-Adha 2027 | |
| 6. Ready to sell | Packages, admin screen, guide, trial with other farms | |

> **Until step 3 is finished, only sheds are saved on the server.** Everything else stays in one browser on one device. Use it for trying the app, not for your real records.

---

## 2. Architecture

```
 Phone or computer                          Server
┌──────────────────────────┐   HTTPS   ┌─────────────────────────┐
│ React app (Bangla)       │ ────────► │ Fastify API             │
│ Phone database (Dexie)   │   sync    │  login, sync, reports   │
│ Waiting list of entries  │ ◄──────── │  PostgreSQL             │
└──────────────────────────┘           └────────────┬────────────┘
            └──────── shared rules ────────┘        │
              checks and calculations         Photo storage + backups
```

| Folder | Holds |
|---|---|
| `shared/` | Data checks and all calculations, used by both sides |
| `server/` | API, database changes, server tests |
| `web/` | Screens, phone database, Bangla text |
| `e2e/` | Browser tests |
| `.github/` | CI/CD pipeline |

### Rules that shape everything

1. **We store facts and calculate results.** We save "fed 40 kg to the north shed on 5 January". Cost, gain and profit are calculated from facts. If you correct an old entry, every total corrects itself.
2. **Calculations live in one place** (`shared/calc`). The phone and the server give the same answer, and the price check works at the market without internet.
3. **A cow's status is worked out from its records.** A cow is "sold" because it has a sale. This avoids half-saved states when the internet drops.
4. **Money is stored in whole poisha and weight in whole grams.** This prevents rounding errors.
5. **Farm dates are plain dates** in Bangladesh time, so an entry at 11 pm never moves to another day.
6. **Money records are cancelled with a reason, never deleted.**

---

## 3. Database

Every table has `farm_id`, `id`, `rev` (version), `deleted`, `created_at` and `updated_at`. Links between tables also include `farm_id`, so a record can never point to another farm.

Step 3 turns the record types in `shared/model.ts` into tables. Users, sessions, farms, sheds and the change history already exist.

| Group | Tables | Notes |
|---|---|---|
| Cows | batches, cows, weights | Shed moves and old tags are kept inside the cow record. A tag is never reused, even after sale. |
| Feed and stock | items, purchases, plans, feedings | One feeding record per shed per day |
| Health | treatments, vaccines, vaccinations, deaths | A treatment holds the milk and meat waiting dates |
| Money | sales, payments, expenses, incomes, partners, partnerMoney | A sale can hold many cows. Part payments keep their own dates. |
| Staff | staff, attendance, advances, salaries, tasks | One attendance record per day. A finished salary does not change. |
| Milk and breeding | milk, milkOut, breeding | One milk record per day, holding morning and evening for each cow |
| Settings | prefs | Targets, Eid date, breeding days, partners on or off |
| Photos | photos | Moved out of the cow and staff records in step 3 |
| Step 6 | packages, subscriptions, subscription_payments, admin_users | |

### Main calculations

| Result | How |
|---|---|
| Daily gain | Difference between two weights ÷ days between them |
| Feed price | Average price of the stock on hand on the feeding day |
| Feed cost per cow | Shed's feed cost that day ÷ cows in the shed that day |
| Shared cost per cow | Month's shared expenses × cow's days ÷ all cows' days |
| Break-even price | All costs so far ÷ current weight |
| Profit | Sale + milk income − selling costs − all costs |
| Partner share | Profit × percentage. Saved permanently when the partner is paid. |

**Database changes** are numbered SQL files, applied automatically when the server starts. We only add in one release and remove in a later one, because a phone that was offline may still send records in the old format.

---

## 4. Backend

### Modules

| Module | Work | Step |
|---|---|---|
| `auth` | Login, sessions, password change, login limits | 1 ✅, extended in 4 |
| `sync` | Receives and sends records, finds conflicts | 1 ✅, extended in 3 |
| `photos` | Upload, resize, private viewing | 3 |
| `admin` | Farms, packages, expiry | 6 |

Reports and salary sheets are calculated in the app from the same shared rules, so they also work offline.

### API

Everyday entries all go through the same two sync addresses, so a new record type needs only a data check and a table definition.

| Address | Use |
|---|---|
| `POST /api/auth/register`, `login`, `logout`, `password` | Account |
| `GET /api/me`, `PUT /api/farm` | Farm details and settings |
| `POST /api/sync/push`, `GET /api/sync/pull` | All everyday records |
| `POST /api/photos`, `GET /api/photos/:id` | Photos |
| `/api/admin/*` | Seller's admin screen |
| `GET /api/health` | Server check |

### Sync improvements in step 3

The current sync is tested with one simple record type. Cows and money need more:

| Need | Why |
|---|---|
| Records can depend on others | A weight must wait until its cow is accepted |
| Data arrives in pages | Milk and feed create thousands of records |
| App version check | An old app is asked to update without losing waiting entries |
| Special rules per record type | For example, writing tag history or refusing a second sale |
| General conflict screen | The present screen shows sheds only |

---

## 5. Frontend

### Menu

Phone: five buttons at the bottom. Computer: the same menu at the top.

| হোম | গরু | দৈনিক কাজ | হিসাব | আরও |
|---|---|---|---|---|
| Summary, reminders | Cows, batches, tag search | Feed, weight, milk, attendance | Sale, expense, income, dues | Sheds, stock, staff, partners, reports, settings |

### Screens

| Area | Screens (all built in step 2) |
|---|---|
| Home | Summary, tag search, reminders, income and expense chart, slow-growing and ready cows |
| Cows | List, add one, add many, profile, growth chart, costs, replace tag, move shed, death, buyer's card |
| Daily work | Feed, weigh a shed, milk, attendance, task list, treatment, vaccines, breeding |
| Money | Sale, receipt, dues, expenses, other income, partners, price check |
| More | Sheds, batches, stock, mixes, feed plans, staff, salary and slip, Eid planner, 10 reports, settings |

Still to build in step 6: packages, admin screens and the first-use guide.

### Standards

- **Look:** the smooth sky-to-stone design from step 1, with our own 3D pictures
- **Few taps:** the daily feeding screen confirms every shed with one button
- **Bangla first:** all text stays in `web/src/bn.ts`, so English can be added
- **Safe entry:** show the cow's photo and tag before saving, and warn about unusual weights or prices
- **Every screen handles four cases:** empty, loading, offline and error
- **Size:** screens load once and are then kept for offline use. Splitting them into smaller parts is a step 4 task.
- **Accessibility:** large buttons, readable contrast, keyboard use on computer

---

## 6. QA and testing

### Test levels

| Level | What it checks | When |
|---|---|---|
| Type and style checks | Simple coding mistakes | Every change |
| Calculation tests | Cost, gain, profit and salary against hand-worked examples | Every change |
| Server tests | Rules, permissions and sync | Every change |
| **Farm separation test** | Every table, automatically: farm A cannot see or change farm B | Every change |
| Real PostgreSQL test | The same server tests on the database used live | Every change |
| Browser tests | Complete work on phone and computer sizes, online and offline | Every change |
| Random sync test | Many random edits, disconnects and repeats. Both phones must end the same. | Every change |
| Speed test | 500 cows with two years of records | Before each release |
| Manual test | Real Android phone and iPhone, Bangla wording, printing | Before each release |
| Farm trial | You using it with real cows | After steps 2 and 4 |

### Must never be wrong

These have their own tests, and a failure blocks the release:

1. The example in PROJECT_PLAN.md: cost ৳1,31,000, profit ৳25,200, break-even ৳461 per kg
2. Feed is never counted twice
3. A sent entry is never lost or saved twice
4. One farm never sees another farm's data
5. A cow in its medicine waiting period shows a sale warning
6. A locked salary sheet never changes

### Bug levels

| Level | Example | Action |
|---|---|---|
| Critical | Lost data, wrong money, data leak | Stop releases and fix first. Add a test. |
| High | Main work cannot be done | Fix before the next release |
| Normal | Works, but awkward | Fix in the current or next step |
| Low | Small visual issue | Put on the list |

### A step is finished when

- Its goal in section 9 works on phone and computer
- It works offline where promised
- All automatic tests pass
- Bangla text has been read by you
- It has been deployed to the test server and you have tried it (from step 4)

---

## 7. CI/CD pipeline

CI/CD means every change is checked and released automatically, using GitHub Actions.

```
 Change sent to GitHub
        │
        ▼
 ┌─ Run together ──────────────────────────────────┐
 │ types + style │ server tests │ PostgreSQL tests │
 │ build + browser tests │ security checks         │
 └──────────────────────┬──────────────────────────┘
                        ▼ all pass
              Join the main branch
                        ▼
          Build one package (Docker image)
                        ▼
        TEST SERVER: automatic, then quick check
                        ▼ you press "Release"
     LIVE SERVER: backup → update → quick check
                        ▼ if the check fails
              Return to the previous version
```

| Workflow file | Runs on | Does |
|---|---|---|
| `ci.yml` | Every change | All checks above, in parallel |
| `deploy-test.yml` | Main branch, after CI passes | Builds the package and updates the test server |
| `deploy-live.yml` | Only when started by hand | Backup, release the **same tested package**, check, go back if needed |
| `nightly.yml` | Every night | Longer random sync test and security check |

**Working rules**

- Work happens on a branch for each part and joins `main` only after CI passes
- Passwords and keys are kept in GitHub Secrets, never in the code
- Each release has a version number and a short list of changes
- Dependency updates arrive as weekly pull requests and must pass the same tests

> On GitHub's free plan, some protection features work only for public repos. If you make the repo private, the "Release" button still works because it is started by hand, but the rule "do not join `main` before CI passes" may need a paid plan or our own discipline.

---

## 8. Hosting, backup and security

| Part | Recommendation |
|---|---|
| Server | One small cloud server in Singapore or nearby, running Docker |
| Programs on it | Caddy (secure address), the app, PostgreSQL |
| Test and live | Separate app and database for each |
| Photos and backups | S3-type cloud storage, kept apart from the server |
| Watching | Uptime check and error alerts to your email |

One server is enough for your farm and the first customers. PostgreSQL can move to its own server later without changing the app.

**Backup:** every night, plus before every live release. Copies are encrypted and kept outside the server for 30 days. A restore is tested before your farm starts and then every month. In the worst case, up to one day of server records could be lost. We can reduce this before selling to other farms.

**Security checklist**

- [x] Passwords stored as scrypt hashes, with login attempts limited
- [x] Secure login cookies
- [x] Farm checked on every request, with a change history
- [ ] HTTPS and security headers (step 4)
- [ ] Password change, and logging out other devices (step 4)
- [ ] Private photo links (step 3)
- [ ] No names, phone numbers or prices in server logs (step 4)
- [ ] Separate admin login with a second security code (step 6)
- [ ] Data export and account deletion for customers (step 6)

---

## 9. Build steps

Each step is built in this order: **database → rules and calculations → server → screens → tests → release → you try it.**

### Step 2: All screens
- [x] Every screen in section 5, on phone and computer
- [x] All calculations, tested against hand-worked examples
- [x] Sample farm that opens without login
- [x] Browser tests: every page, a farmer's first days, offline entry
- [ ] You try it and tell us what to change

**Goal:** you can do a full day of farm work in the app and the numbers are right.

### Step 3: Backend and database
- [ ] A table and server checks for every record type, with the farm separation test
- [ ] The five sync improvements in section 4, and the random sync test
- [ ] Photo storage
- [ ] Entries already made on a device are sent to the server
- [ ] CI pipeline, and server tests on real PostgreSQL

**Goal:** an entry made offline on the phone appears on the computer, for every kind of record.

### Step 4: Go online
- [ ] Docker package, test server, live server, secure address
- [ ] Automatic deploy, manual release, return to previous version
- [ ] Backup and tested restore, uptime and error alerts, password change
- [ ] Speed test with 500 cows and two years of records

**Goal:** you open the app on your own phone, and a deleted test database is restored from backup.

### Step 5: Your farm uses it
- [ ] Your sheds, cows, stock and staff are entered
- [ ] Vaccine dates checked with your vet
- [ ] Two weeks of daily use, with problems fixed

**Goal:** one month's profit and salary match your own calculation.

### Step 6: Ready to sell
- [ ] Packages, free trial, expiry, manual payment record
- [ ] Admin screen, first-use guide, privacy and terms pages
- [ ] Security review, and a trial with 3 to 5 other farms

**Goal:** another owner registers and uses it without your help.

---

## 10. What we need from you

| Needed | For step | If you have not decided |
|---|---|---|
| Is the GitHub repo public or private? | Now | Private is recommended, because you plan to sell this |
| Your tag number style | 5 | Any letters or numbers |
| Old cow records, on paper or Excel | 5 | Start fresh |
| Cloud server and photo storage accounts, paid by you | 4 | I will compare current prices before you buy |
| Final app name and web address | 4 | Use a temporary address |
| Vaccine dates from your vet or Upazila livestock office | 5 | Empty schedule that you fill in |
| Whether partners also share losses | 5 | Yes, by the same percentage |
| How absence is deducted from salary | 5 | Salary ÷ days in the month × days absent |
| An Android phone and an iPhone for testing | 4 onward | Tested in Chrome only |

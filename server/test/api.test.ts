import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import type { Op } from '../../shared/index.ts';
import { TABLES, type Data, type Table } from '../../shared/model.ts';
import { buildApp } from '../src/app.ts';
import { openDb, type Db } from '../src/db.ts';

let db: Db;
let app: Awaited<ReturnType<typeof buildApp>>;
before(async () => {
  db = await openDb({});
  app = await buildApp(db, { rateLimit: false });
});
after(async () => {
  await app.close();
  await db.close();
});

let n = 0;
async function newFarm() {
  const phone = `0171${String(++n).padStart(7, '0')}`;
  const res = await app.inject({ method: 'POST', url: '/api/auth/register', payload: { farmName: `Farm ${n}`, ownerName: 'Owner', phone, password: 'password1' } });
  assert.equal(res.statusCode, 200);
  const farmId: string = res.json().farm.id;
  const headers = { cookie: `session=${res.cookies[0].value}`, 'x-farm-id': farmId };
  return {
    farmId, phone, headers,
    push: async (...ops: Op[]) => (await app.inject({ method: 'POST', url: '/api/sync/push', headers, payload: { ops } })).json().results,
    pull: async (since = 0) => (await app.inject({ url: `/api/sync/pull?since=${since}`, headers })).json(),
  };
}
const cowData = (tag: string) => ({
  tag, photo: null, breed: 'deshi', sex: 'male', boughtOn: '2027-01-01', price: 5_000_000, startWeight: null, seller: '', place: 'quarantine', placeSince: '2027-01-01',
  routine: '', note: '', booking: null, sale: null, death: null,
});
const cow = (tag: string, over: Partial<Op> = {}): Op => ({
  opId: randomUUID(), entity: 'cows', entityId: randomUUID(), kind: 'upsert', baseRev: 0, data: cowData(tag), ...over,
});

test('login works with Bangla digits and rejects a wrong password', async () => {
  const { phone } = await newFarm();
  const bn = phone.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
  const login = (password: string) => app.inject({ method: 'POST', url: '/api/auth/login', payload: { phone: bn, password } });
  assert.equal((await login('password1')).statusCode, 200);
  assert.equal((await login('password2')).statusCode, 401);
});

test('a phone number can be registered once', async () => {
  const { phone } = await newFarm();
  const res = await app.inject({ method: 'POST', url: '/api/auth/register', payload: { farmName: 'x', ownerName: 'x', phone: `+88${phone}`, password: 'password1' } });
  assert.equal(res.statusCode, 409);
});

test('logging out ends the session', async () => {
  const { headers } = await newFarm();
  await app.inject({ method: 'POST', url: '/api/auth/logout', headers });
  assert.equal((await app.inject({ url: '/api/me', headers })).statusCode, 401);
});

test('repeated wrong logins are slowed down', async () => {
  const limited = await buildApp(db);
  const codes: number[] = [];
  for (let i = 0; i < 11; i++) {
    codes.push((await limited.inject({ method: 'POST', url: '/api/auth/login', payload: { phone: '01911111111', password: 'x' } })).statusCode);
  }
  await limited.close();
  assert.deepEqual(codes, [...Array(10).fill(401), 429]);
});

test('one farm cannot see or change another farm', async () => {
  const a = await newFarm();
  const b = await newFarm();
  const op = cow('Shed A');
  const [{ rev }] = await a.push(op);
  assert.deepEqual((await b.pull()).records.cows, []);

  // B knows the exact ID and version, and still cannot touch A's cow.
  const results = await b.push(
    cow('Stolen', { entityId: op.entityId, baseRev: rev }),
    cow('', { entityId: op.entityId, baseRev: rev, kind: 'delete' }),
    cow('Own copy', { entityId: op.entityId }),
  );
  assert.deepEqual(results.map((r: { status: string }) => r.status), ['conflict', 'conflict', 'applied']);
  assert.equal(results[0].current, null);
  const [kept] = (await a.pull()).records.cows;
  assert.equal(kept.tag, 'Shed A');
  assert.equal(kept.deleted, false);
});

test('entries from a tab of another farm are refused', async () => {
  const a = await newFarm();
  const b = await newFarm();
  const res = await app.inject({ method: 'POST', url: '/api/sync/push', headers: { ...a.headers, 'x-farm-id': b.farmId }, payload: { ops: [cow('x')] } });
  assert.equal(res.statusCode, 409);
});

test('sync needs a login', async () => {
  assert.equal((await app.inject({ url: '/api/sync/pull' })).statusCode, 401);
});

test('sending the same entry twice saves it once', async () => {
  const f = await newFarm();
  const op = cow('Shed 1');
  const first = await f.push(op);
  assert.deepEqual(await f.push(op), first);
  const { records, cursor } = await f.pull();
  assert.equal(records.cows.length, 1);
  assert.equal(cursor, 1);
});

test('a change based on an old version is reported, not overwritten', async () => {
  const f = await newFarm();
  const op = cow('Shed 1');
  const [{ rev }] = await f.push(op);
  await f.push(cow('Phone 1', { entityId: op.entityId, baseRev: rev }));
  const [r] = await f.push(cow('Phone 2', { entityId: op.entityId, baseRev: rev }));
  assert.equal(r.reason, 'stale');
  assert.equal(r.current.tag, 'Phone 1');
});

test('a used tag is refused, and is free again after deletion', async () => {
  const f = await newFarm();
  const op = cow('North');
  const [{ rev }] = await f.push(op);
  assert.equal((await f.push(cow(' north ')))[0].reason, 'duplicate');
  await f.push(cow('', { entityId: op.entityId, baseRev: rev, kind: 'delete' }));
  assert.equal((await f.push(cow('North')))[0].status, 'applied');
});

test('bad data is reported and does not block other entries', async () => {
  const f = await newFarm();
  const results = await f.push(cow('Bad', { data: { ...cowData('x'), price: -1 } }), cow('Good'));
  assert.deepEqual(results.map((r: { status: string }) => r.status), ['conflict', 'applied']);
});

test('pull returns only what is new, including deletions', async () => {
  const f = await newFarm();
  const op = cow('One');
  const [{ rev }] = await f.push(op);
  const { cursor } = await f.pull();
  assert.deepEqual((await f.pull(cursor)).records.cows, []);
  await f.push(cow('', { entityId: op.entityId, baseRev: rev, kind: 'delete' }));
  const { records } = await f.pull(cursor);
  assert.equal(records.cows[0].deleted, true);
});

test('changes are written to the audit log', async () => {
  const f = await newFarm();
  await f.push(cow('Logged'));
  const { rows } = await db.query<{ action: string; after: { tag: string; photo: string } }>('SELECT action, after FROM audit_log WHERE farm_id = $1', [f.farmId]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].after.tag, 'Logged');
});

test('every kind of record is stored, returned, and kept inside its farm', async () => {
  const a = await newFarm(), b = await newFarm();
  const day = '2027-02-01', cowId = randomUUID(), staffId = randomUUID();
  const samples: { [T in Table]: Data[T] } = {
    cows: { ...cowData('500'), photo: 'data:image/jpeg;base64,AAAA', booking: { name: 'করিম', phone: '', price: 100, advance: 0, date: day, note: '' } } as Data['cows'],
    weights: { cowId, date: day, weight: 200_500 }, medical: { cowIds: [cowId], kind: 'vaccine', name: 'FMD', date: day, next: null, note: '' },
    expenses: { category: 'feed', name: 'ভুসি', qty: '৫০ বস্তা', date: day, amount: 100, note: '' },
    staff: { name: 'কামাল', phone: '', photo: null, job: '', address: '', joined: day, pay: 100, active: true, note: '' },
    salaries: { staffId, month: '2027-01', date: day, amount: 100, note: '' }, prefs: { eids: ['2027-05-17'] },
  };
  const results = await a.push(...TABLES.map((entity) => cow('', { entity, data: samples[entity] })));
  assert.deepEqual(results.map((r: { status: string }) => r.status), TABLES.map(() => 'applied'));
  const mine = (await a.pull()).records, theirs = (await b.pull()).records;
  for (const table of TABLES) {
    const { id: _id, rev: _rev, deleted: _deleted, ...data } = mine[table][0];
    assert.deepEqual(data, samples[table]);
    assert.deepEqual(theirs[table], []);
  }
  const { rows } = await db.query<{ after: { photo: string } }>("SELECT after FROM audit_log WHERE farm_id = $1 AND entity = 'cows'", [a.farmId]);
  assert.equal(rows[0].after.photo, '(photo)');
});

test('an entry with a large photo is accepted', async () => {
  const f = await newFarm();
  assert.equal((await f.push(cow('1', { data: { ...cowData('1'), photo: 'x'.repeat(400_000) } }), cow('2', { data: { ...cowData('2'), photo: 'x'.repeat(400_000) } }), cow('3', { data: { ...cowData('3'), photo: 'x'.repeat(400_000) } })))[2].status, 'applied');
});

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import type { Op } from '../../shared/index.ts';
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
const shed = (name: string, over: Partial<Op> = {}): Op => ({
  opId: randomUUID(), entity: 'sheds', entityId: randomUUID(), kind: 'upsert', baseRev: 0, data: { name, capacity: 10, note: '' }, ...over,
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
  const op = shed('Shed A');
  const [{ rev }] = await a.push(op);
  assert.deepEqual((await b.pull()).records.sheds, []);

  // B knows the exact ID and version, and still cannot touch A's shed.
  const results = await b.push(
    shed('Stolen', { entityId: op.entityId, baseRev: rev }),
    shed('', { entityId: op.entityId, baseRev: rev, kind: 'delete' }),
    shed('Own copy', { entityId: op.entityId }),
  );
  assert.deepEqual(results.map((r: { status: string }) => r.status), ['conflict', 'conflict', 'applied']);
  assert.equal(results[0].current, null);
  const [kept] = (await a.pull()).records.sheds;
  assert.equal(kept.name, 'Shed A');
  assert.equal(kept.deleted, false);
});

test('entries from a tab of another farm are refused', async () => {
  const a = await newFarm();
  const b = await newFarm();
  const res = await app.inject({ method: 'POST', url: '/api/sync/push', headers: { ...a.headers, 'x-farm-id': b.farmId }, payload: { ops: [shed('x')] } });
  assert.equal(res.statusCode, 409);
});

test('sync needs a login', async () => {
  assert.equal((await app.inject({ url: '/api/sync/pull' })).statusCode, 401);
});

test('sending the same entry twice saves it once', async () => {
  const f = await newFarm();
  const op = shed('Shed 1');
  const first = await f.push(op);
  assert.deepEqual(await f.push(op), first);
  const { records, cursor } = await f.pull();
  assert.equal(records.sheds.length, 1);
  assert.equal(cursor, 1);
});

test('a change based on an old version is reported, not overwritten', async () => {
  const f = await newFarm();
  const op = shed('Shed 1');
  const [{ rev }] = await f.push(op);
  await f.push(shed('Phone 1', { entityId: op.entityId, baseRev: rev }));
  const [r] = await f.push(shed('Phone 2', { entityId: op.entityId, baseRev: rev }));
  assert.equal(r.reason, 'stale');
  assert.equal(r.current.name, 'Phone 1');
});

test('a used name is refused, and is free again after deletion', async () => {
  const f = await newFarm();
  const op = shed('North');
  const [{ rev }] = await f.push(op);
  assert.equal((await f.push(shed(' north ')))[0].reason, 'duplicate');
  await f.push(shed('', { entityId: op.entityId, baseRev: rev, kind: 'delete' }));
  assert.equal((await f.push(shed('North')))[0].status, 'applied');
});

test('bad data is reported and does not block other entries', async () => {
  const f = await newFarm();
  const results = await f.push(shed('Bad', { data: { name: '', capacity: -1, note: '' } }), shed('Good'));
  assert.deepEqual(results.map((r: { status: string }) => r.status), ['conflict', 'applied']);
});

test('pull returns only what is new, including deletions', async () => {
  const f = await newFarm();
  const op = shed('One');
  const [{ rev }] = await f.push(op);
  const { cursor } = await f.pull();
  assert.deepEqual((await f.pull(cursor)).records.sheds, []);
  await f.push(shed('', { entityId: op.entityId, baseRev: rev, kind: 'delete' }));
  const { records } = await f.pull(cursor);
  assert.equal(records.sheds[0].deleted, true);
});

test('changes are written to the audit log', async () => {
  const f = await newFarm();
  await f.push(shed('Logged'));
  const { rows } = await db.query<{ action: string; after: { name: string } }>('SELECT action, after FROM audit_log WHERE farm_id = $1', [f.farmId]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].after.name, 'Logged');
});

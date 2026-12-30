// The shape of every record. Money is in whole poisha, weight in grams, amounts of feed in
// thousandths of the unit (so 2.5 kg = 2500), milk in millilitres, dates as YYYY-MM-DD.
import { z } from 'zod';

const name = z.string().trim().min(1).max(100);
const text = z.string().trim().max(500);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const money = z.number().int().min(0).max(1e13);
const amount = z.number().int().min(0).max(1e10);
const id = z.string().min(1).max(64);
const cancelled = z.boolean();

export const BREEDS = ['deshi', 'rcc', 'sahiwal', 'sindhi', 'friesian', 'brahman', 'cross', 'other'] as const;
export const COLORS = ['red', 'pied', 'grey', 'black', 'white', 'brown'] as const;
export const CATEGORIES = ['fattening', 'milking', 'breeding'] as const;
export const EXPENSES = ['rent', 'electricity', 'water', 'repair', 'equipment', 'transport', 'labour', 'other'] as const;
export const METHODS = ['cash', 'bkash', 'nagad', 'bank'] as const;
export const MARKS = ['present', 'half', 'leave', 'absent'] as const;

/** Part payments, each on its own day. */
const later = z.array(z.object({ date: day, amount: money })).max(50);
export const schemas = {
  sheds: z.object({ name, capacity: z.number().int().min(1).max(10000).nullable(), note: text }),
  batches: z.object({ name, targetDate: day.nullable(), targetWeight: amount.nullable(), note: text }),
  cows: z.object({
    tag: z.string().trim().min(1).max(30),
    photo: z.string().max(400_000).nullable(),
    sex: z.enum(['male', 'female']),
    breed: z.enum(BREEDS),
    color: z.enum(COLORS),
    birthDate: day.nullable(),
    category: z.enum(CATEGORIES),
    batchId: id.nullable(),
    source: z.enum(['bought', 'born']),
    startDate: day,
    startWeight: amount.nullable(),
    price: money, transport: money, fee: money, otherCost: money,
    seller: text, sellerPhone: text, market: text,
    motherId: id.nullable(), father: text,
    targetWeight: amount.nullable(), targetDate: day.nullable(),
    note: text,
    /** Where the cow lived, oldest first. The last one is where it is now. */
    places: z.array(z.object({ shedId: id.nullable(), from: day })).max(500),
    oldTags: z.array(z.object({ tag: z.string().max(30), until: day })).max(50),
  }),
  weights: z.object({ cowId: id, date: day, weight: amount.min(1), method: z.enum(['scale', 'tape']) }),
  items: z.object({
    name, kind: z.enum(['feed', 'mix', 'medicine', 'other']), unit: z.enum(['kg', 'litre', 'piece']),
    lowAt: amount.nullable(), expiry: day.nullable(),
    /** For a mix: how much of each item goes into one batch of it. */
    parts: z.array(z.object({ itemId: id, qty: amount.min(1) })).max(30),
  }),
  purchases: z.object({ itemId: id, date: day, qty: amount.min(1), cost: money, seller: text, phone: text, paid: money, later, method: z.enum(METHODS), cancelled }),
  plans: z.object({ shedId: id, lines: z.array(z.object({ itemId: id, perCow: amount.min(1) })).max(30) }),
  feedings: z.object({ shedId: id, date: day, lines: z.array(z.object({ itemId: id, qty: amount })).max(30) }),
  treatments: z.object({
    cowId: id, date: day, problem: z.string().trim().min(1).max(200), medicine: text, dose: text,
    days: z.number().int().min(1).max(365).nullable(), vet: text, itemId: id.nullable(), itemQty: amount.nullable(), cost: money,
    status: z.enum(['ongoing', 'recovered']), nextCheck: day.nullable(), milkUntil: day.nullable(), meatUntil: day.nullable(), note: text,
  }),
  vaccines: z.object({ name, kind: z.enum(['vaccine', 'deworm']), everyDays: z.number().int().min(1).max(3650).nullable() }),
  vaccinations: z.object({ vaccineId: id, date: day, cowIds: z.array(id).min(1).max(2000), cost: money, next: day.nullable(), note: text }),
  deaths: z.object({ cowId: id, date: day, cause: text }),
  sales: z.object({
    date: day, place: z.enum(['farm', 'haat', 'online']), buyer: name, phone: text,
    cows: z.array(z.object({ cowId: id, weight: amount.nullable(), price: money })).min(1).max(500),
    delivery: money, fee: money, note: text, cancelled,
  }),
  payments: z.object({ saleId: id, date: day, amount: money, method: z.enum(METHODS), cancelled }),
  expenses: z.object({ category: z.enum(EXPENSES), date: day, amount: money, note: text, cancelled }),
  incomes: z.object({ category: z.enum(['dung', 'other']), date: day, amount: money, note: text, cancelled }),
  partners: z.object({ name, phone: text, scope: z.enum(['farm', 'batch', 'cow']), scopeId: id.nullable(), percent: z.number().min(0.1).max(100) }),
  partnerMoney: z.object({ partnerId: id, kind: z.enum(['invest', 'return', 'profit']), date: day, amount: money, cancelled }),
  staff: z.object({
    name, phone: text, photo: z.string().max(400_000).nullable(), address: text, nid: text, emergency: text, job: text, duties: text,
    joined: day, payType: z.enum(['monthly', 'daily']), pay: money, active: z.boolean(),
  }),
  attendance: z.object({ date: day, marks: z.record(z.string(), z.enum(MARKS)) }),
  advances: z.object({ staffId: id, date: day, amount: money, note: text, cancelled }),
  /** One locked salary per worker per month. */
  salaries: z.object({
    staffId: id, month: z.string().regex(/^\d{4}-\d{2}$/), base: money, deduction: money, overtime: money, bonus: money, advanceCut: money,
    paid: later, cancelled,
  }),
  milk: z.object({ date: day, cows: z.record(z.string(), z.object({ am: amount, pm: amount })) }),
  milkOut: z.object({ date: day, use: z.enum(['sold', 'calf', 'home', 'waste']), qty: amount.min(1), rate: money, buyer: text, phone: text, paid: money, later, cancelled }),
  breeding: z.object({
    cowId: id, date: day, kind: z.enum(['heat', 'service', 'check', 'calving', 'loss', 'dry']),
    method: z.enum(['ai', 'natural']), bull: text, person: text, cost: money, pregnant: z.boolean(), calfId: id.nullable(), note: text,
  }),
  tasks: z.object({ title: name, staffId: id.nullable(), date: day, done: z.boolean() }),
  prefs: z.object({
    eidDate: day, meatPercent: z.number().min(30).max(70), targetGain: amount, weighEvery: z.number().int().min(1).max(180), partners: z.boolean(),
    heatDays: z.number().int().min(1), checkDays: z.number().int().min(1), carryDays: z.number().int().min(1), dryDays: z.number().int().min(1), calmDays: z.number().int().min(1),
  }),
};

export type Table = keyof typeof schemas;
export type Data = { [T in Table]: z.output<(typeof schemas)[T]> };
export type Row<T extends Table> = { id: string; rev: number; deleted: boolean } & Data[T];
export type Book = { [T in Table]: Row<T>[] };
export const TABLES = Object.keys(schemas) as Table[];

export const defaultPrefs: Data['prefs'] = {
  eidDate: '2027-05-17', meatPercent: 50, targetGain: 600, weighEvery: 30, partners: false,
  heatDays: 21, checkDays: 45, carryDays: 283, dryDays: 60, calmDays: 14,
};

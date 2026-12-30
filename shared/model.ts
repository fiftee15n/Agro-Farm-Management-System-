// The shape of every record. Money is in whole poisha, weight in grams, dates as YYYY-MM-DD.
import { z } from 'zod';

const name = z.string().trim().min(1).max(100);
const text = z.string().trim().max(500);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const money = z.number().int().min(0).max(1e13);
const grams = z.number().int().min(1).max(1e10);
const id = z.string().min(1).max(64);
const photo = z.string().max(400_000).nullable();

export const BREEDS = ['deshi', 'rcc', 'sahiwal', 'sindhi', 'friesian', 'brahman', 'cross', 'other'] as const;
export const PLACES = ['quarantine', 'main'] as const;
export const EXPENSES = ['feed', 'medical', 'other'] as const;

export const schemas = {
  /** One record per cow. Its weights and medical records are kept apart, because they grow. */
  cows: z.object({
    tag: z.string().trim().min(1).max(30),
    photo, breed: z.enum(BREEDS), sex: z.enum(['male', 'female']),
    boughtOn: day, price: money, startWeight: grams.nullable(), seller: text,
    /** New cows stay in quarantine first, then move to the main shed. */
    place: z.enum(PLACES), placeSince: day,
    /** What it is fed now. Only a note: feeding is not tracked. */
    routine: text, note: text,
    booking: z.object({ name, phone: text, price: money, advance: money, date: day, note: text }).nullable(),
    sale: z.object({ date: day, price: money, weight: grams.nullable(), buyer: text, phone: text }).nullable(),
    death: z.object({ date: day, cause: text }).nullable(),
  }),
  weights: z.object({ cowId: id, date: day, weight: grams }),
  /** A vaccine given to many cows on one day is one record. */
  medical: z.object({ cowIds: z.array(id).min(1).max(2000), kind: z.enum(['vaccine', 'treatment']), name, date: day, next: day.nullable(), note: text }),
  /** Buying cows and paying salaries are not written here. They are added from their own records. */
  expenses: z.object({ category: z.enum(EXPENSES), name, qty: text, date: day, amount: money, note: text }),
  staff: z.object({ name, phone: text, photo, job: text, address: text, joined: day, pay: money, active: z.boolean(), note: text }),
  salaries: z.object({ staffId: id, month: z.string().regex(/^\d{4}-\d{2}$/), date: day, amount: money, note: text }),
  prefs: z.object({ eids: z.array(day).min(1).max(100) }),
};

export type Table = keyof typeof schemas;
export type Data = { [T in Table]: z.output<(typeof schemas)[T]> };
export type Row<T extends Table> = { id: string; rev: number; deleted: boolean } & Data[T];
export type Book = { [T in Table]: Row<T>[] };
export const TABLES = Object.keys(schemas) as Table[];

/** There is one settings record per farm, so every phone uses the same ID. */
export const PREFS_ID = '00000000-0000-4000-8000-000000000001';
export const defaultPrefs: Data['prefs'] = { eids: ['2026-05-28', '2027-05-17'] };

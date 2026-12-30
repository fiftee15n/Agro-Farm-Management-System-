// Code used by both the server and the web app.
import { z } from 'zod';

const BN = '০১২৩৪৫৬৭৮৯';

/** Turns Bangla digits into 0-9 so people can type either. */
export const toLatinDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String(BN.indexOf(d)));

/** Returns +8801XXXXXXXXX, or null when it is not a Bangladeshi mobile number. */
export function normalizePhone(input: string): string | null {
  const digits = toLatinDigits(input).replace(/[\s\-()]/g, '');
  const m = /^(?:\+?88)?(01[3-9]\d{8})$/.exec(digits);
  return m ? `+88${m[1]}` : null;
}

const phone = z.string().max(30).transform((v, ctx) => {
  const p = normalizePhone(v);
  if (!p) {
    ctx.addIssue({ code: 'custom', message: 'invalid_phone' });
    return z.NEVER;
  }
  return p;
});
const name = z.string().trim().min(1).max(100);
export const passwordSchema = z.string().min(8).max(200);

export const registerSchema = z.object({ farmName: name, ownerName: name, phone, password: passwordSchema });
export const loginSchema = z.object({ phone, password: z.string().min(1).max(200) });
export const farmSettingsSchema = z.object({ name, maundKg: z.number().min(1).max(200) });

export const shedSchema = z.object({
  name,
  capacity: z.number().int().min(1).max(10000).nullable(),
  note: z.string().trim().max(500),
});

/** Every kind of record that can be entered offline. Later phases add to this list. */
export const entitySchemas = { sheds: shedSchema } as const;
export type Entity = keyof typeof entitySchemas;
export type EntityData = { [E in Entity]: z.output<(typeof entitySchemas)[E]> };
export type Rec<E extends Entity = Entity> = { id: string; rev: number; deleted: boolean } & EntityData[E];

export const opSchema = z.object({
  opId: z.uuid(),
  entity: z.enum(Object.keys(entitySchemas) as [Entity, ...Entity[]]),
  entityId: z.uuid(),
  kind: z.enum(['upsert', 'delete']),
  baseRev: z.number().int().min(0),
  data: z.unknown(),
});
export type Op = z.infer<typeof opSchema>;
export const pushSchema = z.object({ ops: z.array(opSchema).max(50) });

export type OpResult = { opId: string } & (
  | { status: 'applied'; rev: number }
  /** stale: changed on another device. duplicate: the name is already used. invalid: failed the checks. */
  | { status: 'conflict'; reason: 'stale' | 'duplicate' | 'invalid'; current: Rec | null }
);
export type PullResponse = { cursor: number; records: { [E in Entity]: Rec<E>[] } };
export type Me = {
  user: { id: string; name: string; phone: string };
  farm: { id: string; name: string; maundKg: number };
};

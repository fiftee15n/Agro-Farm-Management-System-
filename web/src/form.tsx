// One form component for the whole app. A page lists its fields; typing, checking and units happen here.
import { useId, useRef, useState, type ReactNode } from 'react';
import type { CowView } from '../../shared/calc.ts';
import { normalizePhone, toLatinDigits } from '../../shared/index.ts';
import { date as showDate, kg, readNumber, t, typed } from './bn.ts';
import { useFarm } from './farm.ts';
import { Alert, Avatar, Dialog, Field, Icon, Labelled, Tag } from './ui.tsx';

/** What a number is multiplied by before saving: taka to poisha, kilograms to grams. */
const scale = { money: 100, kg: 1000, qty: 1000, number: 1, int: 1 } as const;
type NumberType = keyof typeof scale;
type Option = readonly [string, string];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Values = Record<string, any>;
export type FieldDef = {
  key: string;
  type?: 'text' | 'phone' | 'area' | NumberType | 'date' | 'select' | 'segment' | 'toggle' | 'photo' | 'cow' | 'color';
  label?: string;
  options?: readonly Option[];
  required?: boolean;
  /** Empty numbers become 0 unless this is set. */
  blank?: boolean;
  hint?: string | ((v: Values) => string | undefined);
  placeholder?: string;
  show?: (v: Values) => boolean;
  cows?: CowView[];
  half?: boolean;
  head?: string;
};
const isNumber = (type?: string): type is NumberType => !!type && type in scale;

export type FormProps = {
  fields: FieldDef[];
  initial: Values;
  /** Return messages by field key to stop saving. "form" shows at the top. */
  onSave: (v: Values) => Promise<Errors | void> | Errors | void;
  submit?: string;
  extra?: (v: Values) => ReactNode;
  footer?: ReactNode;
};
/** Messages by field name. Nothing, or an empty one, means it was saved. */
type Errors = Record<string, string | undefined>;
export function RecordForm({ fields, initial, onSave, submit = t.save, extra, footer }: FormProps) {
  const [raw, setRaw] = useState<Values>(() => Object.fromEntries(fields.map((f) => {
    const v = initial[f.key];
    return [f.key, isNumber(f.type) ? (v === 0 && !f.blank ? '' : typed(v, scale[f.type])) : f.type === 'toggle' ? !!v : (v ?? '')];
  })));
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const root = useRef<HTMLFormElement>(null);
  const read = () => {
    const v: Values = { ...initial };
    for (const f of fields) {
      const x = raw[f.key];
      if (isNumber(f.type)) { const n = readNumber(String(x)); v[f.key] = n === null ? (f.blank ? null : 0) : f.type === 'number' ? n : Math.round(n * scale[f.type]); }
      else if (f.type === 'toggle' || f.type === 'segment' || f.type === 'color') v[f.key] = x;
      else if (f.type === 'date' || f.type === 'select' || f.type === 'cow' || f.type === 'photo') v[f.key] = x || null;
      else v[f.key] = String(x).trim();
    }
    return v;
  };
  const now = read();
  const shown = fields.filter((f) => !f.show || f.show(now));

  async function save() {
    const v = read(), bad: Errors = {};
    for (const f of shown) {
      const x = v[f.key];
      if (isNumber(f.type) && Number.isNaN(x)) bad[f.key] = t.badNumber;
      else if (isNumber(f.type) && x > 1e10) bad[f.key] = t.errors.range;
      else if (f.type === 'int' && x !== null && !Number.isInteger(readNumber(String(raw[f.key])) ?? 0)) bad[f.key] = t.badNumber;
      else if (f.required && (x === null || x === '' || (isNumber(f.type) && !x))) bad[f.key] = t.required;
      else if (f.type === 'phone' && x) { const p = normalizePhone(x); if (p) v[f.key] = p.slice(3); else bad[f.key] = t.errors.phone; }
    }
    if (!Object.keys(bad).length) { setBusy(true); try { Object.assign(bad, (await onSave(v)) ?? {}); } catch (e) { console.error(e); bad.form = t.errors.other; } setBusy(false); }
    setErrors(bad);
    if (Object.keys(bad).length) requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus());
  }
  return (
    <form ref={root} noValidate onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); if (!busy) void save(); }} className="grid gap-4 sm:grid-cols-2">
      {errors.form && <div className="sm:col-span-2"><Alert>{errors.form}</Alert></div>}
      {shown.map((f) => (
        <div key={f.key} className={f.half ? '' : 'sm:col-span-2'}>
          {f.head && <h3 className="mt-3 mb-3 text-lg font-semibold">{f.head}</h3>}
          <Input def={f} value={raw[f.key]} error={errors[f.key]} hint={typeof f.hint === 'function' ? f.hint(now) : f.hint} onChange={(x) => setRaw((r) => ({ ...r, [f.key]: x }))} />
        </div>
      ))}
      {extra && <div className="empty:hidden sm:col-span-2">{extra(now)}</div>}
      <div className="mt-2 flex flex-wrap gap-3 sm:col-span-2"><button className="btn-main flex-1" disabled={busy}>{submit}</button>{footer}</div>
    </form>
  );
}
export function FormDialog({ title, onClose, wide, onSave, ...form }: FormProps & { title: string; onClose: () => void; wide?: boolean }) {
  return <Dialog title={title} onClose={onClose} wide={wide}><RecordForm {...form} onSave={async (v) => { const bad = await onSave(v); if (bad && Object.keys(bad).length) return bad; onClose(); }} /></Dialog>;
}

function Input({ def, value, error, hint, onChange }: { def: FieldDef; value: any; error?: string; hint?: string; onChange: (v: unknown) => void }) {
  const id = useId();
  const label = def.label ?? t.f[def.key] ?? def.key;
  const v = value as unknown as string;
  if (def.type === 'date') return <DateField label={label} value={v} error={error} hint={hint} clearable={!def.required} onChange={onChange} />;
  if (def.type === 'segment') return <Segment label={label} value={v} options={def.options!} onChange={onChange} hint={hint} />;
  if (def.type === 'color') return <Segment label={label} value={v} options={def.options!} onChange={onChange} />;
  if (def.type === 'toggle') return <Toggle label={label} hint={hint} value={!!value} onChange={onChange} />;
  if (def.type === 'photo') return <PhotoField label={label} value={v || null} onChange={onChange} />;
  if (def.type === 'cow') return <CowPicker label={label} cows={def.cows!} value={v || null} error={error} onChange={onChange} />;
  if (def.type === 'select') {
    return (
      <Labelled id={id} label={label} note={hint} error={error}>
        <select id={id} className="field" value={v} aria-invalid={!!error} onChange={(e) => onChange(e.target.value)}>
          {(!def.required || !v) && <option value="">{def.required ? t.choose : (def.placeholder ?? t.none)}</option>}
          {def.options!.map(([k, text]) => <option key={k} value={k}>{text}</option>)}
        </select>
      </Labelled>
    );
  }
  if (def.type === 'area') return <Labelled id={id} label={label} note={hint} error={error}><textarea id={id} rows={2} maxLength={500} className="field py-3" placeholder={def.placeholder ?? t.optional} value={v} onChange={(e) => onChange(e.target.value)} /></Labelled>;
  return <Field label={label} hint={hint} error={error} value={v} placeholder={def.placeholder} maxLength={isNumber(def.type) ? 14 : 200} inputMode={def.type === 'int' ? 'numeric' : isNumber(def.type) ? 'decimal' : def.type === 'phone' ? 'tel' : undefined} onChange={(e) => onChange(e.target.value)} />;
}

/** Shows the date in Bangla. The phone's own calendar opens on tap. */
export function DateField({ label, value, onChange, error, hint, clearable, max }: { label: string; value: string; onChange: (v: string) => void; error?: string; hint?: string; clearable?: boolean; max?: string }) {
  const id = useId();
  return (
    <Labelled id={id} label={label} error={error} note={hint}>
      <div className="relative">
        <div className="field flex items-center gap-2.5" aria-hidden="true"><Icon name="calendar" size={18} /><span className={value ? '' : 'text-stone-500'}>{value ? showDate(value) : t.choose}</span></div>
        <input id={id} type="date" max={max} value={value} aria-invalid={!!error} onChange={(e) => onChange(e.target.value)} onClick={(e) => { try { e.currentTarget.showPicker(); } catch { /* the browser opens it by itself */ } }} className="peer absolute inset-0 size-full cursor-pointer rounded-[12px] opacity-0" />
        <span className="pointer-events-none absolute inset-0 rounded-[12px] peer-focus:shadow-[0_0_0_3px_var(--color-forest-100),inset_0_0_0_1px_var(--color-forest-400)]" />
        {clearable && value && <button type="button" aria-label={`${label}: ${t.delete}`} onClick={() => onChange('')} className="absolute inset-y-0 right-1 grid w-11 place-items-center text-stone-500"><Icon name="close" size={16} /></button>}
      </div>
    </Labelled>
  );
}
export function Segment({ label, value, options, onChange, hint }: { label: string; value: string; options: readonly Option[]; onChange: (v: string) => void; hint?: string }) {
  const id = useId();
  return (
    <fieldset>
      <legend id={id} className="mb-1.5 text-[15px] font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([k, text]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={`min-h-11 rounded-full px-4 font-medium transition-colors ${value === k ? 'bg-forest-700 text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'}`}>{text}</button>)}
      </div>
      {hint && <p className="mt-1.5 text-sm text-stone-500">{hint}</p>}
    </fieldset>
  );
}
function Toggle({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <button type="button" role="switch" aria-checked={value} onClick={() => onChange(!value)} className="flex min-h-12 w-full items-center justify-between gap-4 text-left">
      <span><span className="block text-[15px] font-semibold">{label}</span>{hint && <span className="text-sm text-stone-500">{hint}</span>}</span>
      <span className={`flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors ${value ? 'bg-forest-700' : 'bg-stone-300'}`}><span className={`size-6 rounded-full bg-white transition-transform ${value ? 'translate-x-6' : ''}`} /></span>
    </button>
  );
}
/** Shrinks the photo on the phone, so it is quick to save and send. */
async function shrink(file: File) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 900 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  for (const q of [0.75, 0.55, 0.35]) { const url = c.toDataURL('image/jpeg', q); if (url.length < 390_000) return url; }
  throw new Error('photo too large');
}
function PhotoField({ label, value, onChange }: { label: string; value: string | null; onChange: (v: string | null) => void }) {
  const [bad, setBad] = useState(false);
  return (
    <div>
      <p className="mb-1.5 text-[15px] font-semibold">{label}</p>
      <div className="flex items-center gap-4">
        {value && <img src={value} alt="" className="size-20 rounded-[14px] object-cover" />}
        <label className="btn-soft cursor-pointer focus-within:outline-2 focus-within:outline-forest-400"><Icon name="camera" />{value ? t.edit : t.f.photo}
          <input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { onChange(await shrink(f)); setBad(false); } catch { setBad(true); } }} />
        </label>
        {value && <button type="button" className="min-h-11 font-medium text-stone-600" onClick={() => onChange(null)}>{t.delete}</button>}
      </div>
      {bad && <p role="alert" className="mt-1.5 text-sm font-medium text-brick-700">{t.errors.photo}</p>}
    </div>
  );
}

export const matchTag = (c: CowView, q: string) => { const s = toLatinDigits(q).trim().toLowerCase(); return !s || toLatinDigits(c.cow.tag).toLowerCase().includes(s) || c.cow.oldTags.some((o) => toLatinDigits(o.tag).toLowerCase().includes(s)); };
/** Type a tag, then choose from cows shown with picture and weight, so the wrong cow is easy to notice. */
export function CowPicker({ label, cows, value, onChange, error }: { label: string; cows: CowView[]; value: string | null; onChange: (id: string | null) => void; error?: string }) {
  const id = useId();
  const { calc } = useFarm();
  const [q, setQ] = useState('');
  const chosen = value ? calc.cowById.get(value) : null;
  if (chosen) {
    return (
      <div>
        <p className="mb-1.5 text-[15px] font-semibold">{label}</p>
        <div className="flex items-center gap-3 rounded-[14px] bg-stone-50 p-2.5"><CowLine c={chosen} /><button type="button" className="min-h-11 shrink-0 px-2 font-semibold text-forest-700" onClick={() => onChange(null)}>{t.edit}</button></div>
      </div>
    );
  }
  const found = cows.filter((c) => matchTag(c, q)).slice(0, 6);
  return (
    <Labelled id={id} label={label} error={error}>
      <input id={id} className="field" value={q} aria-invalid={!!error} placeholder={t.cow.search} autoComplete="off" onChange={(e) => setQ(e.target.value)} />
      <div className="mt-2 grid max-h-64 gap-1 overflow-y-auto">
        {found.map((c) => <button key={c.cow.id} type="button" className="row bg-stone-50" onClick={() => { onChange(c.cow.id); setQ(''); }}><CowLine c={c} /></button>)}
        {!found.length && <p className="py-2 text-stone-600">{t.cow.emptyFilter}</p>}
      </div>
    </Labelled>
  );
}
export const CowLine = ({ c, sub }: { c: CowView; sub?: ReactNode }) => (
  <span className="flex min-w-0 flex-1 items-center gap-3"><Avatar cow={c.cow} size={48} /><span className="min-w-0"><Tag>{c.cow.tag}</Tag><span className="block text-sm text-stone-600">{sub ?? `${t.breed[c.cow.breed]}${c.weight ? `, ${kg(c.weight)}` : ''}`}</span></span></span>
);

import { useState } from 'react';
import { addDays, tapeWeight, type CowView } from '../../../shared/calc.ts';
import { toLatinDigits } from '../../../shared/index.ts';
import { BREEDS, COLORS, type Data, type Row } from '../../../shared/model.ts';
import { date, kg, readNumber, t } from '../bn.ts';
import { toast, useFarm } from '../farm.ts';
import { DateField, FormDialog, type FieldDef, type Values } from '../form.tsx';
import { Alert, Dialog, Field } from '../ui.tsx';

export const options = <K extends string>(keys: readonly K[], names: { [P in K]: string }) => keys.map((k) => [k, names[k]] as const);
export const emptyCow = (today: string): Data['cows'] => ({
  tag: '', photo: null, sex: 'male', breed: 'deshi', color: 'red', birthDate: null, category: 'fattening', batchId: null, source: 'bought', startDate: today, startWeight: null,
  price: 0, transport: 0, fee: 0, otherCost: 0, seller: '', sellerPhone: '', market: '', motherId: null, father: '', targetWeight: null, targetDate: null, note: '', places: [], oldTags: [],
});
const same = (a: string, b: string) => toLatinDigits(a).trim().toLowerCase() === toLatinDigits(b).trim().toLowerCase();
/** A tag is used once, forever: sold cows and replaced tags count too. */
export const tagTaken = (cows: Row<'cows'>[], tag: string, self?: string) => cows.some((c) => c.id !== self && (same(c.tag, tag) || c.oldTags.some((o) => same(o.tag, tag))));

export function useCowFields(): { identity: FieldDef[]; origin: FieldDef[]; target: FieldDef[] } {
  const { book, calc } = useFarm();
  const bought = (v: Values) => v.source === 'bought', born = (v: Values) => v.source === 'born';
  return {
    identity: [
      { key: 'category', type: 'segment', options: options(['fattening', 'milking', 'breeding'], t.cat) },
      { key: 'sex', type: 'segment', options: options(['male', 'female'], t.sex), half: true },
      { key: 'breed', type: 'select', required: true, options: options(BREEDS, t.breed), half: true },
      { key: 'color', type: 'color', options: options(COLORS, t.color) },
      { key: 'shedId', type: 'select', options: book.sheds.map((s) => [s.id, s.name]), placeholder: t.cow.noShed, half: true },
      { key: 'batchId', type: 'select', options: book.batches.map((b) => [b.id, b.name]), placeholder: t.cow.noBatch, half: true },
    ],
    origin: [
      { key: 'source', type: 'segment', options: [['bought', t.cow.bought], ['born', t.cow.born]], head: t.cow.buying },
      { key: 'startDate', type: 'date', required: true, half: true },
      { key: 'startWeight', type: 'kg', blank: true, half: true },
      { key: 'price', type: 'money', required: true, show: bought, half: true }, { key: 'transport', type: 'money', show: bought, half: true },
      { key: 'fee', type: 'money', show: bought, half: true }, { key: 'otherCost', type: 'money', show: bought, half: true },
      { key: 'seller', show: bought, half: true }, { key: 'sellerPhone', type: 'phone', show: bought, half: true }, { key: 'market', show: bought },
      { key: 'motherId', type: 'cow', show: born, cows: calc.cows.filter((c) => c.cow.sex === 'female') }, { key: 'father', show: born },
    ],
    target: [
      { key: 'targetWeight', type: 'kg', blank: true, half: true, head: t.cow.target, show: (v) => v.category === 'fattening' },
      { key: 'targetDate', type: 'date', show: (v) => v.category === 'fattening' },
      { key: 'birthDate', type: 'date' }, { key: 'note', type: 'area' },
    ],
  };
}
/** Turns the chosen shed into a new line of the cow's history. */
export const placed = (places: Data['cows']['places'], shedId: string | null, from: string) => ((places.at(-1)?.shedId ?? null) === shedId && places.length ? places : [...places.filter((p) => p.from < from), { shedId, from }]);

export function WeighDialog({ c, onClose }: { c: CowView; onClose: () => void }) {
  const { store, today, book } = useFarm();
  return (
    <FormDialog
      title={t.weigh.add} onClose={onClose} initial={{ date: today, method: 'scale', weight: null, girth: null, length: null }}
      fields={[
        { key: 'method', type: 'segment', options: [['scale', t.weigh.scale], ['tape', t.weigh.tape]] },
        { key: 'weight', type: 'kg', required: true, show: (v) => v.method === 'scale', hint: (v) => (c.weight ? `${t.weigh.last} ${kg(c.weight)}${v.weight && Math.abs(v.weight - c.weight) / c.weight > 0.2 ? `. ${t.weigh.odd}` : ''}` : undefined) },
        { key: 'girth', type: 'number', required: true, show: (v) => v.method === 'tape', half: true }, { key: 'length', type: 'number', required: true, show: (v) => v.method === 'tape', half: true },
        { key: 'date', type: 'date', required: true },
      ]}
      extra={(v) => (v.method === 'tape' ? <Alert tone="info">{v.girth && v.length ? `${t.weigh.estimate(kg(tapeWeight(v.girth, v.length)))}. ` : ''}{t.weigh.tapeHelp}</Alert> : null)}
      onSave={async (v) => {
        if (v.date > today || v.date < c.cow.startDate) return { date: t.errors.invalid };
        const old = book.weights.find((w) => w.cowId === c.cow.id && w.date === v.date);
        await store.save('weights', old?.id ?? null, { cowId: c.cow.id, date: v.date, weight: v.method === 'tape' ? tapeWeight(v.girth, v.length) : v.weight, method: v.method });
        toast(t.saved);
      }}
    />
  );
}

export function TreatmentDialog({ c, row, onClose }: { c?: CowView; row?: Row<'treatments'>; onClose: () => void }) {
  const { store, today, calc, book } = useFarm();
  const medicines = book.items.filter((i) => i.kind === 'medicine');
  return (
    <FormDialog
      wide title={row ? t.health.edit : t.health.add} onClose={onClose}
      initial={row ?? { cowId: c?.cow.id ?? null, date: today, problem: '', medicine: '', dose: '', days: null, vet: '', itemId: null, itemQty: null, cost: 0, status: 'ongoing', nextCheck: null, milkUntil: null, meatUntil: null, note: '' }}
      fields={[
        ...(c || row ? [] : [{ key: 'cowId', type: 'cow' as const, required: true, cows: calc.active }]),
        { key: 'problem', required: true }, { key: 'date', type: 'date', required: true, half: true },
        { key: 'status', label: t.f.result, type: 'segment', options: [['ongoing', t.health.ongoing], ['recovered', t.health.recovered]], half: true },
        { key: 'medicine', half: true }, { key: 'dose', half: true }, { key: 'days', type: 'int', blank: true, half: true }, { key: 'vet', half: true },
        ...(medicines.length ? [{ key: 'itemId', label: t.f.stockItem, type: 'select' as const, options: medicines.map((i) => [i.id, i.name] as const), half: true }, { key: 'itemQty', type: 'qty' as const, blank: true, required: true, show: (v: Values) => !!v.itemId, half: true }] : []),
        { key: 'cost', label: t.f.healthCost, type: 'money', half: true }, { key: 'nextCheck', type: 'date', half: true },
        { key: 'meatUntil', type: 'date', head: t.health.wait, hint: t.health.waitHelp }, { key: 'milkUntil', type: 'date', show: (v) => calc.cowById.get(v.cowId)?.cow.sex === 'female' },
        { key: 'note', type: 'area' },
      ]}
      onSave={async (v) => {
        const { id: _id, rev: _rev, deleted: _d, ...data } = v;
        await store.save('treatments', row?.id ?? null, { ...data, itemQty: v.itemId ? v.itemQty : null, nextCheck: v.status === 'recovered' ? null : v.nextCheck } as Data['treatments']);
        toast(t.saved);
      }}
    />
  );
}

export function BreedingDialog({ c, onClose, onCalf }: { c?: CowView; onClose: () => void; onCalf?: (eventId: string, motherId: string, date: string) => void }) {
  const { store, today, calc } = useFarm();
  const is = (...k: string[]) => (v: Values) => k.includes(v.kind);
  return (
    <FormDialog
      title={t.breeding.add} onClose={onClose}
      initial={{ cowId: c?.cow.id ?? null, date: today, kind: c?.repro.state === 'served' ? 'check' : c?.repro.state === 'pregnant' ? 'calving' : 'service', method: 'ai', bull: '', person: '', cost: 0, pregnant: 'yes', calf: true, note: '' }}
      fields={[
        ...(c ? [] : [{ key: 'cowId', type: 'cow' as const, required: true, cows: calc.active.filter((x) => x.cow.sex === 'female') }]),
        { key: 'kind', label: t.f.use, type: 'segment', options: options(['heat', 'service', 'check', 'calving', 'dry', 'loss'], t.breeding.kind) },
        { key: 'date', type: 'date', required: true },
        { key: 'method', type: 'segment', options: options(['ai', 'natural'], t.breeding.method), show: is('service') },
        { key: 'bull', show: is('service'), half: true }, { key: 'person', show: is('service', 'check'), half: true },
        { key: 'pregnant', label: t.f.result, type: 'segment', options: [['yes', t.breeding.yes], ['no', t.breeding.no]], show: is('check') },
        { key: 'calf', label: t.breeding.addCalf, type: 'toggle', show: is('calving') },
        { key: 'cost', label: t.f.eventCost, type: 'money', show: is('service', 'check', 'calving', 'loss') }, { key: 'note', type: 'area' },
      ]}
      extra={(v) => (v.kind === 'service' ? <Alert tone="info">{t.breeding.due(date(addDays(v.date, calc.prefs.carryDays)))}</Alert> : null)}
      onSave={async (v) => {
        if (v.date > today) return { date: t.errors.invalid };
        const id = await store.save('breeding', null, { cowId: v.cowId, date: v.date, kind: v.kind, method: v.method, bull: v.kind === 'service' ? v.bull : '', person: v.person, cost: v.cost, pregnant: v.kind === 'check' && v.pregnant === 'yes', calfId: null, note: v.note });
        toast(t.saved);
        if (v.kind === 'calving' && v.calf) onCalf?.(id, v.cowId, v.date);
      }}
    />
  );
}

export function GiveVaccineDialog({ vaccineId, cowIds, onClose }: { vaccineId?: string; cowIds?: string[]; onClose: () => void }) {
  const { store, today, calc, book } = useFarm();
  const every = (id: string) => book.vaccines.find((v) => v.id === id)?.everyDays;
  const pick = (v: Values) => (cowIds ?? calc.active.filter((c) => v.group === 'all' || c.shedId === v.group).map((c) => c.cow.id));
  return (
    <FormDialog
      title={t.health.give} onClose={onClose} initial={{ vaccineId: vaccineId ?? null, date: today, group: 'all', cost: 0, next: null, note: '' }}
      fields={[
        { key: 'vaccineId', type: 'select', required: true, options: book.vaccines.map((v) => [v.id, v.name]) },
        ...(cowIds ? [] : [{ key: 'group', label: t.f.cows, type: 'select' as const, required: true, options: [['all', t.health.whole] as const, ...book.sheds.map((s) => [s.id, s.name] as const)] }]),
        { key: 'date', type: 'date', required: true, half: true }, { key: 'cost', label: t.f.eventCost, type: 'money', half: true },
        { key: 'next', type: 'date', hint: (v) => (!v.next && every(v.vaccineId) ? date(addDays(v.date, every(v.vaccineId)!)) : undefined) },
      ]}
      extra={(v) => <p className="font-medium text-stone-600">{t.cow.count(pick(v as never).length)}</p>}
      onSave={async (v) => {
        const ids = pick(v as never);
        if (!ids.length) return { group: t.weigh.none };
        await store.save('vaccinations', null, { vaccineId: v.vaccineId, date: v.date, cowIds: ids, cost: v.cost, next: v.next ?? (every(v.vaccineId) ? addDays(v.date, every(v.vaccineId)!) : null), note: '' });
        toast(t.saved);
      }}
    />
  );
}

export function MoveDialog({ c, onClose }: { c: CowView; onClose: () => void }) {
  const { store, today, book } = useFarm();
  return (
    <FormDialog title={t.cow.move} onClose={onClose} initial={{ shedId: c.shedId, date: today }}
      fields={[{ key: 'shedId', label: t.cow.moveTo, type: 'select', options: book.sheds.map((s) => [s.id, s.name]), placeholder: t.cow.noShed }, { key: 'date', label: t.f.until, type: 'date', required: true }]}
      onSave={async (v) => { if (v.date < c.cow.startDate || v.date > today) return { date: t.errors.invalid }; await store.patch('cows', c.cow, { places: placed(c.cow.places, v.shedId, v.date) }); toast(t.saved); }} />
  );
}
export function RetagDialog({ c, onClose }: { c: CowView; onClose: () => void }) {
  const { store, today, book } = useFarm();
  return (
    <FormDialog title={t.cow.retag} onClose={onClose} initial={{ tag: '' }} fields={[{ key: 'tag', label: t.cow.newTag, required: true, hint: t.cow.retagHelp }]}
      onSave={async (v) => { if (v.tag.length > 30) return { tag: t.errors.invalid }; if (tagTaken(book.cows, v.tag)) return { tag: t.cow.tagTaken }; await store.patch('cows', c.cow, { tag: v.tag, oldTags: [...c.cow.oldTags, { tag: c.cow.tag, until: today }] }); toast(t.saved); }} />
  );
}
export function DeathDialog({ c, onClose }: { c: CowView; onClose: () => void }) {
  const { store, today } = useFarm();
  return (
    <FormDialog title={t.death.title} onClose={onClose} initial={{ date: today, cause: '' }} fields={[{ key: 'date', type: 'date', required: true, hint: t.death.help }, { key: 'cause', type: 'area' }]}
      onSave={async (v) => { if (v.date < c.cow.startDate || v.date > today) return { date: t.errors.invalid }; await store.save('deaths', null, { cowId: c.cow.id, date: v.date, cause: v.cause }); toast(t.saved); }} />
  );
}

/** Many cows from one purchase: shared details once, then tag, weight and price for each. */
export function BulkDialog({ onClose }: { onClose: () => void }) {
  const { store, today, book } = useFarm();
  const blank = () => ({ tag: '', weight: '', price: '', key: Math.random() });
  const [rows, setRows] = useState([blank(), blank(), blank()]);
  const [v, setV] = useState({ breed: 'deshi', color: 'red', shedId: '', batchId: '', startDate: today, transport: '', fee: '', seller: '', market: '' });
  const [bad, setBad] = useState('');
  const set = (k: string) => (x: string) => setV((o) => ({ ...o, [k]: x }));
  const used = rows.filter((r) => r.tag.trim() || r.price.trim() || r.weight.trim());
  async function save() {
    if (!used.length) return setBad(t.required);
    const seen: string[] = [];
    for (const r of used) {
      if (!r.tag.trim()) return setBad(`${t.f.tag}: ${t.required}`);
      if (tagTaken(book.cows, r.tag) || seen.some((s) => same(s, r.tag))) return setBad(`${r.tag}: ${t.cow.tagTaken}`);
      if (!readNumber(r.price) || Number.isNaN(readNumber(r.weight))) return setBad(`${r.tag}: ${t.badNumber}`);
      seen.push(r.tag);
    }
    const transport = readNumber(v.transport) ?? 0, fee = readNumber(v.fee) ?? 0;
    if (Number.isNaN(transport) || Number.isNaN(fee)) return setBad(t.badNumber);
    const each = (total: number) => Math.round((total * 100) / used.length);
    for (const r of used) {
      const w = readNumber(r.weight);
      await store.save('cows', null, { ...emptyCow(today), tag: r.tag.trim(), breed: v.breed as never, color: v.color as never, batchId: v.batchId || null, startDate: v.startDate, startWeight: w ? Math.round(w * 1000) : null, price: Math.round(readNumber(r.price)! * 100), transport: each(transport), fee: each(fee), seller: v.seller.trim(), market: v.market.trim(), places: [{ shedId: v.shedId || null, from: v.startDate }] });
    }
    toast(t.saved); onClose();
  }
  const select = (k: 'breed' | 'color' | 'shedId' | 'batchId', opts: (readonly [string, string])[], none?: string) => <label className="block text-[15px] font-semibold">{t.f[k]}<select className="field mt-1.5 font-normal" value={v[k]} onChange={(e) => set(k)(e.target.value)}>{none && <option value="">{none}</option>}{opts.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select></label>;
  return (
    <Dialog wide title={t.cow.bulk} onClose={onClose}>
      <p className="mb-4 text-stone-600">{t.cow.rowHelp}</p>
      <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        {bad && <Alert>{bad}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <DateField label={t.f.startDate} value={v.startDate} onChange={(x) => set('startDate')(x || today)} max={today} /><Field label={t.f.market} value={v.market} onChange={(e) => set('market')(e.target.value)} maxLength={100} />
          {select('breed', options(BREEDS, t.breed))}{select('color', options(COLORS, t.color))}
          {select('shedId', book.sheds.map((s) => [s.id, s.name]), t.cow.noShed)}{select('batchId', book.batches.map((b) => [b.id, b.name]), t.cow.noBatch)}
          <Field label={t.f.transport} inputMode="decimal" value={v.transport} onChange={(e) => set('transport')(e.target.value)} /><Field label={t.f.fee} inputMode="decimal" value={v.fee} onChange={(e) => set('fee')(e.target.value)} />
        </div>
        <p className="text-sm text-stone-500">{t.cow.sharedCosts}</p>
        <div className="grid gap-2">
          <div className="grid grid-cols-3 gap-2 text-sm font-semibold"><span>{t.f.tag}</span><span>{t.f.weight}</span><span>{t.f.price}</span></div>
          {rows.map((r, i) => (
            <div key={r.key} className="grid grid-cols-3 gap-2">
              {(['tag', 'weight', 'price'] as const).map((k) => <input key={k} className="field px-3" aria-label={`${t.f[k]} ${i + 1}`} maxLength={k === 'tag' ? 30 : 12} inputMode={k === 'tag' ? undefined : 'decimal'} value={r[k]} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} />)}
            </div>
          ))}
          <button type="button" className="btn-soft justify-self-start" onClick={() => setRows([...rows, blank()])}>{t.cow.addRow}</button>
        </div>
        <button className="btn-main">{t.cow.saveN(used.length)}</button>
      </form>
    </Dialog>
  );
}

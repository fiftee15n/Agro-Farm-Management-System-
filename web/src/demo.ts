// Sample farm for looking around. Dates follow today, so it always looks alive. Prices are made up.
import { addDays, addMonths, monthOf, todayDate } from '../../shared/calc.ts';
import type { Me } from '../../shared/index.ts';
import { defaultPrefs, type Data, type Table } from '../../shared/model.ts';
import { t } from './bn.ts';
import { DEMO, type FarmStore } from './store.ts';

export const demoMe: Me = { user: { id: DEMO, name: t.demo.owner, phone: '+8801700000000' }, farm: { id: DEMO, name: t.demo.farm, maundKg: 40 } };
const TK = 100, KG = 1000;

export async function fillDemo(store: FarmStore) {
  if (await store.table('cows').count()) return;
  const today = todayDate(), ago = (n: number) => addDays(today, -n);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const between = (a: number, b: number) => a + (b - a) * rnd();
  const out: Record<string, object[]> = {};
  const add = <T extends Table>(table: T, id: string, data: Data[T]) => { (out[table] ??= []).push({ ...data, id, rev: 0, deleted: false }); };
  let k = 0;
  const auto = () => `d${++k}`;

  add('prefs', DEMO, { ...defaultPrefs, partners: true });
  add('sheds', 'north', { name: 'উত্তর শেড', capacity: 10, note: '' });
  add('sheds', 'south', { name: 'দক্ষিণ শেড', capacity: 8, note: '' });
  add('sheds', 'dairy', { name: 'দুধের শেড', capacity: 8, note: '' });
  add('batches', 'eid', { name: 'ঈদ ২০২৭', targetDate: '2027-05-10', targetWeight: 320 * KG, note: '' });
  add('batches', 'winter', { name: 'শীতের লট', targetDate: ago(12), targetWeight: 280 * KG, note: '' });

  const base: Data['cows'] = { tag: '', photo: null, sex: 'male', breed: 'cross', color: 'red', birthDate: null, category: 'fattening', batchId: null, source: 'bought', startDate: today, startWeight: null, price: 0, transport: 0, fee: 0, otherCost: 0, seller: '', sellerPhone: '', market: '', motherId: null, father: '', targetWeight: null, targetDate: null, note: '', places: [], oldTags: [] };
  const cow = (tag: string, days: number, shed: string, d: Partial<Data['cows']>) => add('cows', `c${tag}`, { ...base, tag, startDate: ago(days), places: [{ shedId: shed, from: ago(days) }], birthDate: ago(days + 640 + Math.round(between(0, 200))), ...d });
  const weigh = (tag: string, days: number, start: number, gain: number, until = 0) => {
    for (let d = days - 15; d >= until; d -= 15) add('weights', auto(), { cowId: `c${tag}`, date: ago(d), weight: Math.round((start * KG + gain * (days - d) + between(-900, 900)) / 100) * 100, method: 'scale' });
  };
  const fat: [string, Data['cows']['breed'], Data['cows']['color'], number, number, string][] = [
    ['101', 'rcc', 'red', 168, 780, 'north'], ['102', 'cross', 'pied', 192, 860, 'north'], ['103', 'sahiwal', 'brown', 205, 810, 'north'], ['104', 'deshi', 'black', 142, 390, 'north'], ['105', 'cross', 'white', 188, 740, 'north'], ['106', 'rcc', 'red', 160, 690, 'north'],
    ['107', 'brahman', 'grey', 224, 980, 'south'], ['108', 'cross', 'black', 180, 720, 'south'], ['109', 'deshi', 'red', 138, 300, 'south'], ['110', 'sahiwal', 'brown', 210, 890, 'south'],
  ];
  fat.forEach(([tag, breed, color, kg, gain, shed], i) => {
    const days = i < 6 ? 92 : 76;
    cow(tag, days, shed, { breed, color, batchId: 'eid', startWeight: kg * KG, price: Math.round(kg * between(480, 530)) * TK, transport: 800 * TK, fee: 1200 * TK, market: i < 6 ? 'গাবতলী হাট' : 'সিরাজগঞ্জ হাট', seller: i < 6 ? 'মো. সেলিম' : 'আবুল কাশেম', targetWeight: (tag === '107' ? 295 : tag === '104' || tag === '109' ? 260 : 320) * KG, targetDate: '2027-05-10' });
    weigh(tag, days, kg, gain, 2);
  });
  const old: [string, Data['cows']['breed'], Data['cows']['color'], number, number][] = [['091', 'cross', 'black', 190, 760], ['092', 'sahiwal', 'brown', 214, 840], ['093', 'deshi', 'white', 150, 420]];
  old.forEach(([tag, breed, color, kg, gain]) => { cow(tag, 140, 'south', { breed, color, batchId: 'winter', startWeight: kg * KG, price: kg * 500 * TK, transport: 700 * TK, fee: 1000 * TK, market: 'গাবতলী হাট', targetWeight: 280 * KG }); weigh(tag, 140, kg, gain, 20); });
  add('sales', 'sale1', { date: ago(16), place: 'haat', buyer: 'হাজী মোস্তফা', phone: '01811111111', cows: [{ cowId: 'c091', weight: 284 * KG, price: 156200 * TK }, { cowId: 'c092', weight: 318 * KG, price: 178000 * TK }], delivery: 2500 * TK, fee: 3000 * TK, note: '', cancelled: false });
  add('payments', auto(), { saleId: 'sale1', date: ago(16), amount: 250000 * TK, method: 'cash', cancelled: false });
  add('payments', auto(), { saleId: 'sale1', date: ago(6), amount: 44200 * TK, method: 'bkash', cancelled: false });
  add('sales', 'sale2', { date: ago(9), place: 'farm', buyer: 'জামাল মাংস ঘর', phone: '01822222222', cows: [{ cowId: 'c093', weight: 203 * KG, price: 104000 * TK }], delivery: 0, fee: 500 * TK, note: '', cancelled: false });
  add('payments', auto(), { saleId: 'sale2', date: ago(9), amount: 104000 * TK, method: 'cash', cancelled: false });

  const dairy: [string, Data['cows']['color'], number][] = [['201', 'pied', 7200], ['202', 'pied', 6100], ['203', 'brown', 4600]];
  dairy.forEach(([tag, color]) => cow(tag, 130, 'dairy', { sex: 'female', category: 'milking', breed: color === 'pied' ? 'friesian' : 'sahiwal', color, startWeight: 340 * KG, price: 165000 * TK, transport: 1500 * TK, fee: 1500 * TK, market: 'সাভার', birthDate: ago(1700) }));
  cow('204', 130, 'dairy', { sex: 'female', category: 'breeding', breed: 'rcc', color: 'red', startWeight: 230 * KG, price: 98000 * TK, birthDate: ago(1200) });
  cow('205', 110, 'dairy', { sex: 'female', category: 'breeding', breed: 'sahiwal', color: 'brown', startWeight: 265 * KG, price: 112000 * TK, birthDate: ago(1300) });
  cow('301', 48, 'dairy', { sex: 'male', category: 'breeding', breed: 'friesian', color: 'pied', source: 'born', startWeight: 31 * KG, motherId: 'c202', father: 'ফ্রিজিয়ান বীজ', birthDate: ago(48) });
  weigh('301', 48, 31, 480, 3);

  add('items', 'straw', { name: 'খড়', kind: 'feed', unit: 'kg', lowAt: 300 * KG, expiry: null, parts: [] });
  add('items', 'grass', { name: 'কাঁচা ঘাস', kind: 'feed', unit: 'kg', lowAt: null, expiry: null, parts: [] });
  add('items', 'bran', { name: 'গমের ভুসি', kind: 'feed', unit: 'kg', lowAt: 150 * KG, expiry: null, parts: [] });
  add('items', 'cake', { name: 'সরিষার খৈল', kind: 'feed', unit: 'kg', lowAt: 60 * KG, expiry: null, parts: [] });
  add('items', 'salt', { name: 'লবণ ও মিনারেল', kind: 'feed', unit: 'kg', lowAt: 10 * KG, expiry: addDays(today, 160), parts: [] });
  add('items', 'mix', { name: 'দানাদার মিশ্রণ', kind: 'mix', unit: 'kg', lowAt: null, expiry: null, parts: [{ itemId: 'bran', qty: 70 * KG }, { itemId: 'cake', qty: 27 * KG }, { itemId: 'salt', qty: 3 * KG }] });
  add('items', 'worm', { name: 'কৃমির বড়ি', kind: 'medicine', unit: 'piece', lowAt: 10 * KG, expiry: addDays(today, 5), parts: [] });
  const buy = (itemId: string, day: number, qty: number, each: number, seller: string, owe = 0) => add('purchases', auto(), { itemId, date: ago(day), qty: qty * KG, cost: Math.round(qty * each) * TK, seller, phone: '01833333333', paid: Math.round(qty * each - owe) * TK, method: 'cash', later: [], cancelled: false });
  for (const [d, x] of [[139, 1], [95, 1.02], [50, 1.05], [14, 1.08]]) {
    buy('straw', d, d === 14 ? 1900 : 2900, 11 * x, 'খড় ঘর', d === 14 ? 5000 : 0);
    buy('grass', d, 6400, 4 * x, 'নিজের জমি');
    buy('bran', d, d === 14 ? 900 : 1750, 46 * x, 'করিম ট্রেডার্স', d === 14 ? 12000 : 0);
    buy('cake', d, d === 14 ? 260 : 680, 54 * x, 'করিম ট্রেডার্স');
    buy('salt', d, 75, 38 * x, 'করিম ট্রেডার্স');
  }
  buy('worm', 60, 40, 25, 'পশু ফার্মেসি');
  const plan = (straw: number, grass: number, mix: number) => [{ itemId: 'straw', perCow: straw * KG }, { itemId: 'grass', perCow: grass * KG }, { itemId: 'mix', perCow: mix * KG }];
  const plans = { north: plan(3, 8, 2.8), south: plan(3, 9, 3.2), dairy: plan(4, 14, 4) };
  for (const [shedId, lines] of Object.entries(plans)) {
    add('plans', auto(), { shedId, lines });
    for (let d = 139; d >= 1; d--) {
      const heads = shedId === 'north' ? (d <= 92 ? 6 : 0) : shedId === 'south' ? (d > 16 ? 3 : d > 9 ? 1 : 0) + (d <= 76 ? 4 : 0) : d <= 110 ? 5 : d <= 130 ? 4 : 0;
      if (!heads || (shedId === 'south' && (d === 1 || d === 2))) continue;
      add('feedings', auto(), { shedId, date: ago(d), lines: lines.map((l) => ({ itemId: l.itemId, qty: l.perCow * heads })) });
    }
  }

  const care = (tag: string, day: number, problem: string, d: Partial<Data['treatments']>) => add('treatments', auto(), { cowId: `c${tag}`, date: ago(day), problem, medicine: '', dose: '', days: null, vet: 'ডা. নাসির', itemId: null, itemQty: null, cost: 0, status: 'recovered', nextCheck: null, milkUntil: null, meatUntil: null, note: '', ...d });
  care('104', 3, 'পেট ফাঁপা ও কম খাওয়া', { medicine: 'এন্টাসিড সাসপেনশন', dose: 'দিনে ২ বার', days: 5, cost: 850 * TK, status: 'ongoing', nextCheck: addDays(today, 1), meatUntil: addDays(today, 9) });
  care('203', 2, 'ওলান ফোলা', { medicine: 'এন্টিবায়োটিক', dose: 'দিনে ১ বার', days: 4, cost: 1300 * TK, status: 'ongoing', nextCheck: today, milkUntil: addDays(today, 4), meatUntil: addDays(today, 16) });
  care('102', 41, 'জ্বর', { medicine: 'জ্বরের ওষুধ', days: 3, cost: 600 * TK });
  care('091', 80, 'পায়ে ঘা', { medicine: 'মলম', days: 7, cost: 1400 * TK });
  const here = [...fat.map((f) => `c${f[0]}`), 'c201', 'c202', 'c203', 'c204', 'c205'];
  add('vaccines', 'fmd', { name: t.health.starter[0], kind: 'vaccine', everyDays: 180 });
  add('vaccines', 'anthrax', { name: t.health.starter[1], kind: 'vaccine', everyDays: 365 });
  add('vaccines', 'lsd', { name: t.health.starter[4], kind: 'vaccine', everyDays: 365 });
  add('vaccines', 'deworm', { name: t.health.dewormName, kind: 'deworm', everyDays: 90 });
  add('vaccinations', auto(), { vaccineId: 'fmd', date: ago(70), cowIds: here, cost: 2250 * TK, next: addDays(today, 110), note: '' });
  add('vaccinations', auto(), { vaccineId: 'anthrax', date: ago(64), cowIds: here, cost: 1200 * TK, next: addDays(today, 301), note: '' });
  add('vaccinations', auto(), { vaccineId: 'deworm', date: ago(88), cowIds: here.slice(0, 6), cost: 900 * TK, next: addDays(today, 2), note: '' });

  for (let d = 60; d >= 0; d--) {
    const cows = Object.fromEntries(dairy.map(([tag, , ml]) => { const fall = tag === '203' && d < 3 ? 0.68 : 1, day = Math.round((ml * fall * (1 - (60 - d) * 0.0016) * between(0.95, 1.05)) / 100) * 100; return [`c${tag}`, { am: Math.round(day * 0.58 / 100) * 100, pm: d === 0 ? 0 : Math.round(day * 0.42 / 100) * 100 }]; }));
    add('milk', auto(), { date: ago(d), cows });
    if (d) { add('milkOut', auto(), { date: ago(d), use: 'sold', qty: 14000, rate: 72 * TK, buyer: 'মিষ্টি মুখ সুইটস', phone: '01844444444', paid: (d < 4 ? 0 : 1008) * TK, later: [], cancelled: false }); add('milkOut', auto(), { date: ago(d), use: 'calf', qty: 2500, rate: 0, buyer: '', phone: '', paid: 0, later: [], cancelled: false }); }
  }
  const ev = (tag: string, day: number, kind: Data['breeding']['kind'], d: Partial<Data['breeding']> = {}) => add('breeding', auto(), { cowId: `c${tag}`, date: ago(day), kind, method: 'ai', bull: '', person: '', cost: 0, pregnant: false, calfId: null, note: '', ...d });
  ev('202', 48, 'calving', { calfId: 'c301' });
  ev('201', 42, 'service', { bull: 'ফ্রিজিয়ান ৭৫%', person: 'রফিক (এআই কর্মী)', cost: 600 * TK });
  ev('204', 19, 'service', { bull: 'রেড চিটাগাং', person: 'রফিক (এআই কর্মী)', cost: 500 * TK });
  ev('205', 105, 'service', { method: 'natural', bull: 'শাহীওয়াল ষাঁড়', cost: 500 * TK }); ev('205', 55, 'check', { pregnant: true, cost: 300 * TK });

  const thisMonth = monthOf(today);
  const people: [string, string, string, number][] = [['kamal', 'কামাল হোসেন', 'গরু দেখাশোনা', 14000], ['jony', 'জনি মিয়া', 'খাবার ও ঘাস কাটা', 12000]];
  for (const [id, name, job, pay] of people) add('staff', id, { name, phone: id === 'kamal' ? '01855555555' : '01866666666', photo: null, address: 'সিরাজগঞ্জ', nid: '', emergency: '', job, duties: 'সকাল ৬টায় খাবার, বিকালে পরিষ্কার', joined: ago(210), payType: 'monthly', pay: pay * TK, active: true });
  add('staff', 'moti', { name: 'মতি', phone: '01877777777', photo: null, address: '', nid: '', emergency: '', job: 'দিনমজুর', duties: '', joined: ago(60), payType: 'daily', pay: 550 * TK, active: true });
  for (let d = 75; d >= 1; d--) add('attendance', auto(), { date: ago(d), marks: { kamal: d % 23 === 5 ? 'leave' : 'present', jony: d % 17 === 3 ? 'absent' : d % 29 === 4 ? 'half' : 'present', ...(d <= 60 ? { moti: d % 3 ? 'present' : 'absent' } : {}) } });
  for (const back of [4, 3, 2, 1]) {
    const m = addMonths(thisMonth, -back);
    for (const [id, , , pay] of people) add('salaries', auto(), { staffId: id, month: m, base: pay * TK, deduction: 0, overtime: 0, bonus: 0, advanceCut: 0, paid: back > 1 || id === 'kamal' ? [{ date: `${addMonths(m, 1)}-02` > today ? today : `${addMonths(m, 1)}-02`, amount: pay * TK }] : [], cancelled: false });
    add('expenses', auto(), { category: 'electricity', date: `${m}-10`, amount: Math.round(between(1900, 2600)) * TK, note: '', cancelled: false });
    add('expenses', auto(), { category: 'rent', date: `${m}-05`, amount: 6000 * TK, note: 'জমির ভাড়া', cancelled: false });
    add('incomes', auto(), { category: 'dung', date: `${m}-20`, amount: 2400 * TK, note: '', cancelled: false });
  }
  add('expenses', auto(), { category: 'repair', date: `${thisMonth}-01`, amount: 3200 * TK, note: 'শেডের চাল মেরামত', cancelled: false });
  add('advances', auto(), { staffId: 'jony', date: ago(8), amount: 3000 * TK, note: 'বাড়ির কাজ', cancelled: false });
  add('partners', 'p1', { name: 'শফিক ভাই', phone: '01888888888', scope: 'batch', scopeId: 'winter', percent: 40 });
  add('partnerMoney', auto(), { partnerId: 'p1', kind: 'invest', date: ago(140), amount: 100000 * TK, cancelled: false });
  add('tasks', auto(), { title: 'পানির পাত্র পরিষ্কার', staffId: 'jony', date: today, done: false });
  add('tasks', auto(), { title: 'ঘাসের জমিতে সেচ', staffId: 'kamal', date: today, done: false });
  add('tasks', auto(), { title: 'উত্তর শেডে চুন ছিটানো', staffId: 'kamal', date: ago(1), done: true });

  await store.db.transaction('rw', store.db.tables, async () => { for (const [table, rows] of Object.entries(out)) await store.db.table(table).bulkPut(rows); });
}

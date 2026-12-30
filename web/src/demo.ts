// Sample farm for looking around. Dates follow today, so it always looks alive. All of it is made up.
import { addDays, addMonths, monthOf, todayDate } from '../../shared/calc.ts';
import type { Me } from '../../shared/index.ts';
import type { Data, Table } from '../../shared/model.ts';
import { t } from './bn.ts';
import { DEMO, type FarmStore } from './store.ts';

export const demoMe: Me = { user: { id: DEMO, name: t.demo.owner, phone: '+8801700000000' }, farm: { id: DEMO, name: t.demo.farm, maundKg: 40 } };
const TK = 100, KG = 1000;

export async function fillDemo(store: FarmStore) {
  if (await store.table('cows').count()) return;
  const today = todayDate(), ago = (n: number) => addDays(today, -n);
  const out: Record<string, object[]> = {};
  let k = 0;
  const add = <T extends Table>(table: T, data: Data[T], id = `d${++k}`) => { (out[table] ??= []).push({ ...data, id, rev: 0, deleted: false }); return id; };

  // tag, breed, days ago, price, weight in kg, grams gained a day
  const list: [string, Data['cows']['breed'], number, number, number, number][] = [
    ['101', 'rcc', 128, 68000, 168, 620], ['102', 'cross', 128, 82000, 195, 760], ['103', 'sahiwal', 126, 88000, 204, 700], ['104', 'deshi', 126, 56000, 142, 310], ['105', 'cross', 95, 79000, 186, 740],
    ['106', 'rcc', 95, 71000, 171, 590], ['107', 'brahman', 95, 98000, 221, 880], ['108', 'cross', 92, 76000, 182, 690], ['109', 'deshi', 60, 54000, 138, 360], ['110', 'sahiwal', 60, 86000, 200, 720],
    ['111', 'cross', 9, 84000, 198, 0], ['112', 'rcc', 9, 69000, 170, 0], ['113', 'deshi', 4, 57000, 145, 0], ['090', 'sahiwal', 150, 81000, 190, 720], ['091', 'cross', 150, 77000, 184, 760],
  ];
  const ids: Record<string, string> = {};
  for (const [tag, breed, days, price, kilos, gain] of list) {
    const fresh = days < 15, sold = tag === '090' ? 22 : tag === '091' ? 12 : null, at = (d: number) => Math.round((kilos + (gain * (days - d)) / 1000) * 10) * (KG / 10);
    ids[tag] = add('cows', {
      tag, photo: null, breed, sex: 'male', boughtOn: ago(days), price: price * TK, startWeight: kilos * KG, seller: days > 100 ? 'গাবতলী হাট' : 'সাভার হাট',
      place: fresh ? 'quarantine' : 'main', placeSince: ago(fresh ? days : days - 21), routine: fresh ? 'সকাল ও বিকাল: খড় ৩ কেজি, ভুসি ১ কেজি' : 'সকালে ভুসি ও খৈল ২.৫ কেজি\nবিকালে কাঁচা ঘাস ১০ কেজি, রাতে খড় ৩ কেজি', note: '',
      booking: tag === '107' ? { name: 'হাজী আব্দুল করিম', phone: '01711111111', price: 165000 * TK, advance: 20000 * TK, date: ago(5), note: 'ঈদের তিন দিন আগে নেবেন' } : tag === '103' ? { name: 'মাসুদ রানা', phone: '01722222222', price: 138000 * TK, advance: 10000 * TK, date: ago(2), note: '' } : null,
      sale: sold === null ? null : { date: ago(sold), price: (tag === '090' ? 132000 : 129000) * TK, weight: at(sold), buyer: tag === '090' ? 'রুবেল মিয়া' : 'সোহেল আহমেদ', phone: '' }, death: null,
    }, `c${tag}`);
    // One weight a month, always earlier than the current month for two cows, so something is left to weigh.
    for (let d = days - 30; d >= (sold ?? 0) + 1; d -= 30) if (!(monthOf(ago(d)) === monthOf(today) && ['104', '109'].includes(tag))) add('weights', { cowId: ids[tag], date: ago(d), weight: at(d) });
  }
  const older = list.filter((c) => c[2] >= 90).map((c) => ids[c[0]]), middle = [ids['109'], ids['110']], fresh = [ids['111'], ids['112'], ids['113']];
  add('medical', { cowIds: older, kind: 'vaccine', name: 'ক্ষুরারোগের টিকা', date: ago(88), next: addDays(today, 6), note: '' });
  add('medical', { cowIds: older, kind: 'vaccine', name: 'তড়কা রোগের টিকা', date: ago(74), next: null, note: '' });
  add('medical', { cowIds: middle, kind: 'vaccine', name: 'ক্ষুরারোগের টিকা', date: ago(50), next: null, note: '' });
  add('medical', { cowIds: [...older, ...middle], kind: 'treatment', name: 'কৃমির ওষুধ', date: ago(45), next: null, note: '' });
  add('medical', { cowIds: fresh.slice(0, 2), kind: 'treatment', name: 'কৃমির ওষুধ', date: ago(7), next: addDays(today, 14), note: '' });
  add('medical', { cowIds: [ids['104']], kind: 'treatment', name: 'পেট ফাঁপা, অ্যান্টাসিড', date: ago(16), next: null, note: 'ডা. নাসির দেখেছেন, এখন ভালো আছে' });

  const buy = (category: Data['expenses']['category'], name: string, qty: string, days: number, amount: number) => add('expenses', { category, name, qty, date: ago(days), amount: amount * TK, note: '' });
  buy('feed', 'গমের ভুসি', '৪০ বস্তা', 124, 62000); buy('feed', 'খড়', '২ ট্রাক', 118, 38000); buy('feed', 'সরিষার খৈল', '১০ বস্তা', 90, 27500); buy('feed', 'গমের ভুসি', '৫০ বস্তা', 72, 79000); buy('feed', 'খড়', '১ ট্রাক', 48, 20500); buy('feed', 'ভুট্টা ভাঙা', '২০ বস্তা', 26, 34000); buy('feed', 'গমের ভুসি', '৩০ বস্তা', 6, 48000);
  buy('medical', 'টিকা ও সিরিঞ্জ', '', 88, 4200); buy('medical', 'কৃমির ওষুধ', '', 45, 2600); buy('medical', 'ডাক্তারের ফি ও ওষুধ', '', 16, 1800); buy('medical', 'স্যালাইন ও ভিটামিন', '', 8, 3100);
  buy('other', 'গরু আনার গাড়ি ভাড়া', '', 128, 9000); buy('other', 'বিদ্যুৎ বিল', '', 60, 2300); buy('other', 'শেডের চাল মেরামত', '', 35, 6500); buy('other', 'বিদ্যুৎ বিল', '', 30, 2150);

  const month = monthOf(today), people: [string, string, number, string][] = [['কামাল হোসেন', 'রাখাল', 14000, '01733333333'], ['জনি মিয়া', 'রাখাল', 12000, '01744444444'], ['মতিন', 'ঘাস কাটা ও পরিষ্কার', 9000, '01755555555']];
  people.forEach(([name, job, pay, phone], i) => {
    const staffId = add('staff', { name, phone, photo: null, job, address: 'সিরাজগঞ্জ', joined: ago(170 - i * 20), pay: pay * TK, active: true, note: '' }, `s${i + 1}`);
    for (let b = 4; b >= 1; b--) { const m = addMonths(month, -b), d = `${addMonths(m, 1)}-0${i + 1}`; add('salaries', { staffId, month: m, date: d > today ? today : d, amount: pay * TK, note: '' }); }
    if (!i) add('salaries', { staffId, month, date: today, amount: pay * TK, note: '' });
  });
  await store.db.transaction('rw', store.db.tables, async () => { for (const [table, rows] of Object.entries(out)) await store.db.table(table).bulkPut(rows); });
}

// Every word shown on screen. An English file with the same keys can be added later.
import { toLatinDigits } from '../../shared/index.ts';

// ---------- numbers ----------
const nf = new Intl.NumberFormat('bn-BD', { maximumFractionDigits: 2 });
const nf1 = new Intl.NumberFormat('bn-BD', { maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat('bn-BD', { maximumFractionDigits: 0 });
export const num = (n: number) => nf.format(n);
export const bnDigits = (s: string) => s.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
/** Poisha to taka, for example ৳১,৩১,০০০ */
export const taka = (p: number) => { const v = Math.round(p / 100); return `${v < 0 ? '−' : ''}৳${nf0.format(Math.abs(v))}`; };
/** Short form for chart axes: ৳১.৫ লাখ */
export const takaShort = (p: number) => {
  const v = p / 100, a = Math.abs(v);
  return a >= 1e7 ? `৳${nf1.format(v / 1e7)} কোটি` : a >= 1e5 ? `৳${nf1.format(v / 1e5)} লাখ` : a >= 1e3 ? `৳${nf1.format(v / 1e3)} হাজার` : `৳${nf0.format(v)}`;
};
export const kg = (g: number) => `${nf1.format(g / 1000)} কেজি`;
export const maund = (g: number, maundKg: number) => `${nf.format(g / 1000 / maundKg)} মণ`;
export const litre = (ml: number) => `${nf1.format(ml / 1000)} লিটার`;
export const gainText = (g: number | null) => (g === null ? '—' : `${g < 0 ? '−' : ''}${nf0.format(Math.abs(g))} গ্রাম`);
export const units = { kg: 'কেজি', litre: 'লিটার', piece: 'টি' };
export const qty = (milli: number, unit: keyof typeof units) => `${nf1.format(milli / 1000)}${unit === 'piece' ? '' : ' '}${units[unit]}`;

/** Reads a number typed with Bangla or English digits. Empty gives null, nonsense gives NaN. */
export function readNumber(s: string): number | null {
  const v = toLatinDigits(s).replace(/[,\s৳]/g, '');
  if (!v) return null;
  return /^\d+(\.\d+)?$/.test(v) || /^\.\d+$/.test(v) ? Number(v) : NaN;
}
/** For filling a form with a saved number. */
export const typed = (n: number | null | undefined, per = 1) => (n === null || n === undefined ? '' : bnDigits(String(Math.round((n / per) * 1000) / 1000)));

// ---------- dates ----------
const utc = (d: string) => new Date(`${d}T00:00:00Z`);
const fmt = (o: Intl.DateTimeFormatOptions) => { const f = new Intl.DateTimeFormat('bn-BD', { timeZone: 'UTC', ...o }); return (d: string) => f.format(utc(d)); };
export const date = fmt({ day: 'numeric', month: 'long', year: 'numeric' });
export const shortDate = fmt({ day: 'numeric', month: 'short' });
export const longDay = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
const my = fmt({ month: 'long', year: 'numeric' }), mo = fmt({ month: 'short' });
export const monthName = (m: string) => my(`${m}-01`);
export const monthShort = (m: string) => mo(`${m}-01`);
export const age = (days: number) => {
  const m = Math.floor(days / 30.44), y = Math.floor(m / 12);
  return m < 1 ? `${num(days)} দিন` : y ? `${num(y)} বছর${m % 12 ? ` ${num(m % 12)} মাস` : ''}` : `${num(m)} মাস`;
};
/** আজ, আগামীকাল, ৩ দিন পর, ২ দিন আগে */
export const when = (n: number) => (n === 0 ? 'আজ' : n === 1 ? 'আগামীকাল' : n === -1 ? 'গতকাল' : n > 0 ? `${num(n)} দিন পর` : `${num(-n)} দিন আগে`);

const n = num;
export const t = {
  appName: 'গরুর খামার',
  nav: { home: 'হোম', cows: 'গরু', work: 'দৈনিক কাজ', money: 'হিসাব', more: 'আরও' },
  save: 'সেভ করুন', cancel: 'বাতিল করুন', close: 'বন্ধ করুন', back: 'ফিরে যান', required: 'এটি লিখুন', edit: 'বদলান', add: 'যোগ করুন', delete: 'মুছে ফেলুন',
  sureDelete: 'হ্যাঁ, মুছে ফেলুন', sureCancel: 'হ্যাঁ, বাতিল করুন', saved: 'সেভ হয়েছে', seeAll: 'সব দেখুন', all: 'সব', none: 'নেই', optional: 'দরকার হলে লিখুন', print: 'প্রিন্ট করুন', excel: 'এক্সেল ফাইল', total: 'মোট', today: 'আজ', details: 'বিস্তারিত', done: 'হয়েছে', badNumber: 'সঠিক সংখ্যা দিন', choose: 'বেছে নিন', table: 'তালিকা দেখুন', chart: 'চার্ট দেখুন',
  notFound: 'এটি খুঁজে পাওয়া যায়নি',

  auth: {
    welcome: 'খামারে স্বাগতম', welcomeSub: 'আপনার গরুর সব হিসাব এক জায়গায়।',
    login: 'লগ ইন করুন', register: 'খামার খুলুন', registerSub: 'নিজের খামারের নাম দিয়ে শুরু করুন।',
    noAccount: 'নতুন এসেছেন?', haveAccount: 'আগে থেকেই খামার আছে?', demo: 'নমুনা খামার ঘুরে দেখুন', or: 'অথবা আগে দেখে নিন',
    farmName: 'খামারের নাম', ownerName: 'আপনার নাম', phone: 'মোবাইল নম্বর', password: 'পাসওয়ার্ড',
    passwordHint: 'অন্তত ৮ অক্ষর', show: 'পাসওয়ার্ড দেখুন', hide: 'পাসওয়ার্ড লুকান',
    expired: 'আবার লগ ইন করুন। ফোনে রাখা তথ্য ঠিক আছে।',
  },
  demo: { chip: 'নমুনা খামার', note: 'এটি নমুনা তথ্য। যা খুশি বদলে দেখুন, আসল হিসাবে কিছু হবে না।', leave: 'নমুনা থেকে বের হন', farm: 'সবুজ ছায়া খামার', owner: 'রহিম' },
  local: 'শেড ছাড়া বাকি তথ্য এখন শুধু এই ডিভাইসে থাকছে। সার্ভারে রাখার কাজ পরের ধাপে হবে, তাই আসল হিসাব এখনো এখানে রাখবেন না।',
  sync: { onlyHere: 'শুধু এই ফোনে আছে',
    synced: 'সব পাঠানো হয়েছে', syncing: 'পাঠানো হচ্ছে', offline: 'ইন্টারনেট নেই', error: 'সার্ভারে সমস্যা',
    waiting: (x: number) => `${n(x)}টি পাঠানো বাকি`, problems: (x: number) => `${n(x)}টি ঠিক করতে হবে`,
    offlineHelp: 'তথ্য লিখতে থাকুন। ইন্টারনেট এলে নিজে থেকেই পাঠানো হবে।', title: 'তথ্য পাঠানোর অবস্থা', now: 'এখন পাঠান',
    waitingHelp: 'এগুলো এখন শুধু এই ফোনে আছে। ইন্টারনেট চালু করে অ্যাপটি খোলা রাখুন।', allGood: 'এই ফোনের সব তথ্য সার্ভারে জমা আছে।',
    mine: 'এই ফোনের তথ্য', theirs: 'সার্ভারের তথ্য', deleted: 'মুছে ফেলা হয়েছে', keepMine: 'এই ফোনেরটা রাখুন', keepTheirs: 'সার্ভারেরটা রাখুন', edit: 'বদলে নিন', discard: 'বাদ দিন',
    stale: 'অন্য ফোন থেকেও এটি বদলানো হয়েছে। কোনটি ঠিক?', duplicate: 'এই নামে আরেকটি শেড আছে। নতুন নাম দিন অথবা বাদ দিন।', invalid: 'এই তথ্য জমা নেওয়া যায়নি। ঠিক করে আবার দিন।',
  },
  home: {
    greeting: (h: number) => (h < 12 ? 'শুভ সকাল' : h < 17 ? 'শুভ অপরাহ্ণ' : 'শুভ সন্ধ্যা'),
    cows: 'টি গরু এখন খামারে', none: 'প্রথম গরু যোগ করুন', noneSub: 'কানের ট্যাগ নম্বর দিয়েই সব হিসাব শুরু।',
    find: 'ট্যাগ নম্বর লিখে গরু খুঁজুন', todo: 'আজ যা দেখতে হবে', todoNone: 'এই সপ্তাহে কিছু বাকি নেই', todoCount: (x: number) => `আগামী ৭ দিনে ${n(x)}টি কাজ`,
    slow: 'কম বাড়ছে', slowSub: (g: string) => `দিনে ${g} এর কম`, ready: 'বিক্রির জন্য তৈরি', readySub: 'লক্ষ্য ওজনে পৌঁছেছে', milkToday: 'আজকের দুধ', milkYesterday: 'গতকালের দুধ', dues: 'পাওনা টাকা', lowStock: 'কমে গেছে',
    cash: 'আয় ও ব্যয়', cashSub: 'গত ৬ মাসে নগদ টাকার হিসাব', eidLeft: (x: number) => `ঈদের ${n(x)} দিন বাকি`,
  },
  cat: { fattening: 'মোটাতাজা', milking: 'দুধের গরু', breeding: 'প্রজনন' },
  status: { active: 'খামারে আছে', sold: 'বিক্রি হয়েছে', dead: 'মারা গেছে' },
  sex: { male: 'ষাঁড়', female: 'গাভী' },
  breed: { deshi: 'দেশি', rcc: 'রেড চিটাগাং', sahiwal: 'শাহীওয়াল', sindhi: 'সিন্ধি', friesian: 'ফ্রিজিয়ান', brahman: 'ব্রাহমা', cross: 'সংকর', other: 'অন্য জাত' },
  color: { red: 'লাল', pied: 'সাদা-কালো', grey: 'ধূসর', black: 'কালো', white: 'সাদা', brown: 'বাদামি' },
  method: { cash: 'নগদ', bkash: 'বিকাশ', nagad: 'নগদ অ্যাপ', bank: 'ব্যাংক' },
  /** Form labels, by field name. */
  f: {
    tag: 'ট্যাগ নম্বর', photo: 'ছবি', sex: 'ষাঁড় না গাভী', breed: 'জাত', color: 'গায়ের রং', birthDate: 'জন্ম তারিখ (আনুমানিক)', category: 'কী কাজে', batchId: 'লট', source: 'কোথা থেকে এলো', startDate: 'খামারে আসার তারিখ', startWeight: 'তখনকার ওজন (কেজি)',
    price: 'কেনা দাম (টাকা)', transport: 'গাড়ি ভাড়া (টাকা)', fee: 'হাসিল বা দালালি (টাকা)', otherCost: 'অন্য খরচ (টাকা)', seller: 'বিক্রেতার নাম', sellerPhone: 'বিক্রেতার মোবাইল', market: 'হাট বা জায়গা', motherId: 'মা গরু', father: 'বাবা বা বীজের তথ্য',
    targetWeight: 'লক্ষ্য ওজন (কেজি)', targetDate: 'কবে বিক্রি করতে চান', shedId: 'শেড', note: 'নোট', name: 'নাম', date: 'তারিখ', weight: 'ওজন (কেজি)', method: 'কীভাবে', girth: 'বুকের বেড় (ইঞ্চি)', length: 'লম্বা (ইঞ্চি)',
    capacity: 'কয়টি গরু রাখা যায়', kind: 'ধরন', unit: 'মাপ', lowAt: 'কত হলে সতর্ক করবে', expiry: 'মেয়াদ শেষ', qty: 'পরিমাণ', cost: 'মোট দাম (টাকা)', paid: 'কত টাকা দিয়েছেন', phone: 'মোবাইল নম্বর', itemId: 'কোন জিনিস',
    problem: 'কী সমস্যা', medicine: 'ওষুধ', dose: 'মাত্রা ও নিয়ম', days: 'কত দিন চলবে', vet: 'ডাক্তারের নাম', stockItem: 'মজুদ থেকে ওষুধ', itemQty: 'কতটুকু লাগল', healthCost: 'ডাক্তার ও ওষুধের খরচ (টাকা)', nextCheck: 'আবার কবে দেখবেন', milkUntil: 'কত তারিখ পর্যন্ত দুধ বেচা যাবে না', meatUntil: 'কত তারিখ পর্যন্ত মাংসের জন্য বেচা যাবে না',
    vaccineId: 'টিকা বা কৃমিনাশক', everyDays: 'কত দিন পর পর', next: 'পরের তারিখ', cause: 'কারণ', cowId: 'গরু', amount: 'টাকা', place: 'কোথায় বিক্রি', buyer: 'ক্রেতার নাম', delivery: 'পৌঁছানোর খরচ (টাকা)', sellFee: 'হাসিল বা দালালি (টাকা)', got: 'এখন কত টাকা পেলেন',
    percent: 'কত ভাগ (%)', scope: 'কিসের অংশীদার', address: 'ঠিকানা', nid: 'জাতীয় পরিচয়পত্র নম্বর', emergency: 'জরুরি নম্বর', job: 'কাজ', duties: 'দায়িত্ব', joined: 'কাজে যোগ', payType: 'বেতনের ধরন', pay: 'বেতন (টাকা)', dayPay: 'দিনের মজুরি (টাকা)', title: 'কী কাজ', staffId: 'কে করবে', cows: 'কোন গরু',
    use: 'কী হলো', milkQty: 'কত লিটার', rate: 'প্রতি লিটার (টাকা)', bull: 'ষাঁড় বা বীজের তথ্য', person: 'কর্মীর নাম', eventCost: 'খরচ (টাকা)', result: 'ফলাফল', until: 'কোন তারিখ থেকে',
    eidDate: 'কোরবানির ঈদের তারিখ', meatPercent: 'ওজনের কত ভাগ মাংস (%)', targetGain: 'দিনে কত গ্রাম বাড়া উচিত', weighEvery: 'কত দিন পর পর ওজন', partners: 'অংশীদারের হিসাব রাখব', heatDays: 'আবার গরম দেখার দিন', checkDays: 'গর্ভ পরীক্ষার দিন', carryDays: 'গর্ভকাল (দিন)', dryDays: 'বাচ্চার কত দিন আগে দুধ বন্ধ', calmDays: 'বাচ্চার কত দিন আগে প্রস্তুতি', maund: '১ মণ সমান কত কেজি', farmName: 'খামারের নাম',
    overtime: 'ওভারটাইম (টাকা)', bonus: 'বোনাস (টাকা)', advanceCut: 'অগ্রিম থেকে কাটা (টাকা)', payNow: 'এখন দিচ্ছেন (টাকা)',
  } as Record<string, string>,
  cow: {
    add: 'গরু যোগ করুন', bulk: 'একসাথে অনেক গরু', edit: 'গরুর তথ্য', count: (x: number) => `${n(x)}টি গরু`, empty: 'এখনো কোনো গরু নেই', emptyFilter: 'এই খোঁজে কোনো গরু মেলেনি', clear: 'সব গরু দেখুন', search: 'ট্যাগ নম্বর',
    bought: 'কেনা', born: 'খামারে জন্ম', tagTaken: 'এই ট্যাগ আগে ব্যবহার হয়েছে', noShed: 'শেড দেওয়া হয়নি', noBatch: 'লট নেই',
    weight: 'ওজন', gain: 'দিনে বাড়ছে', recent: 'শেষ মাপে', days: 'খামারে', cost: 'মোট খরচ', even: 'লোকসান ছাড়া দাম', perKg: (s: string) => `প্রতি কেজি ${s}`, daysN: (x: number) => `${n(x)} দিন`, totalGain: 'মোট বেড়েছে', profit: 'লাভ', loss: 'লোকসান', soldFor: 'বিক্রি', noWeight: 'ওজন নেওয়া হয়নি', perDay: 'দিনে',
    tabs: { weight: 'ওজন', health: 'চিকিৎসা', milk: 'দুধ', breed: 'প্রজনন', cost: 'খরচ', info: 'তথ্য', time: 'সব ঘটনা' },
    more: 'আরও কাজ', move: 'শেড বদলান', retag: 'ট্যাগ বদলান', dead: 'মারা গেছে', sell: 'বিক্রি করুন', card: 'ক্রেতার জন্য কার্ড', moveTo: 'নতুন শেড', newTag: 'নতুন ট্যাগ নম্বর', retagHelp: 'আগের সব হিসাব ঠিক থাকবে। পুরোনো নম্বর আর কোনো গরুতে দেওয়া যাবে না।', oldTag: (s: string) => `আগের ট্যাগ ${s}`,
    noMeat: (d: string) => `${d} পর্যন্ত মাংসের জন্য বিক্রি করবেন না`, noMilk: (d: string) => `${d} পর্যন্ত দুধ বিক্রি করবেন না`, sick: 'চিকিৎসা চলছে', slow: 'কম বাড়ছে', losing: 'ওজন কমছে', ready: 'বিক্রির জন্য তৈরি', pregnant: 'গর্ভবতী',
    identity: 'পরিচয়', buying: 'কেনার হিসাব', target: 'লক্ষ্য', first: 'শুরুতে', rowHelp: 'প্রতিটি গরুর ট্যাগ, ওজন আর দাম লিখুন। বাকি তথ্য সবার জন্য এক।', addRow: 'আরেকটি গরু', sharedCosts: 'গাড়ি ভাড়া ও হাসিল সবার মধ্যে সমান ভাগ হবে।', saveN: (x: number) => `${n(x)}টি গরু সেভ করুন`, eachTotal: 'মোট দাম',
  },
  costs: { buy: 'কেনা', feed: 'খাবার', health: 'চিকিৎসা', breeding: 'প্রজনন', shared: 'বেতন, ভাড়া ও অন্য', title: 'কোথায় কত খরচ', perKgGain: 'প্রতি কেজি ওজন বাড়াতে খরচ', feedPerKg: 'প্রতি কেজি বাড়াতে খাবার', eaten: 'মোট খাবার', sharedHelp: 'খামারের মাসের খরচ সব গরুর মধ্যে দিন হিসাবে ভাগ করা।', milkIn: 'দুধ থেকে আয়', sellCost: 'বিক্রির খরচ' },
  weigh: { add: 'ওজন লিখুন', shed: 'শেডের ওজন নিন', scale: 'মিটারে মাপা', tape: 'ফিতায় মাপা', start: 'আসার সময়', chart: 'ওজন বাড়ার চার্ট', last: 'আগের', tapeHelp: 'ফিতার ওজন আনুমানিক। বিক্রির আগে মিটারে মাপুন।', odd: 'আগের ওজনের চেয়ে অনেক আলাদা। আবার দেখে নিন।', estimate: (s: string) => `আনুমানিক ${s}`, saveN: (x: number) => `${n(x)}টি ওজন সেভ করুন`, none: 'এই শেডে কোনো গরু নেই', target: 'লক্ষ্য', once: 'আরেকবার ওজন নিলে চার্ট দেখা যাবে।' },
  batch: { title: 'লট', add: 'নতুন লট', name: 'লটের নাম', ph: 'যেমন: ঈদ ২০২৭', empty: 'এখনো কোনো লট নেই', emptySub: 'একসাথে কেনা গরু এক লটে রাখলে পুরো লটের লাভ দেখা যায়।', cows: 'লটের গরু', avgGain: 'গড়ে দিনে বাড়ছে', compare: 'লটের তুলনা', invested: 'এ পর্যন্ত খরচ', targetFor: (d: string) => `লক্ষ্য ${d}`, soldOf: (a: number, b: number) => `${n(b)}টির মধ্যে ${n(a)}টি বিক্রি` },
  shed: {
    title: 'শেড', add: 'শেড যোগ করুন', edit: 'শেডের তথ্য', name: 'শেডের নাম', namePh: 'যেমন: উত্তর শেড', capacityPh: 'যেমন: ২০', count: (x: number) => `${n(x)}টি শেড`, cows: (x: number) => `${n(x)}টি গরুর জায়গা`, noCapacity: 'জায়গা লেখা হয়নি',
    empty: 'এখনো কোনো শেড নেই', emptySub: 'গরু যেখানে থাকে, সেই ঘর বা শেডের নাম দিন।', waiting: 'পাঠানো বাকি', problem: 'ঠিক করতে হবে', nameTaken: 'এই নামে শেড আছে', capacityBad: '১ থেকে ১০,০০০ এর মধ্যে পূর্ণ সংখ্যা দিন',
    inUse: 'এই শেডে গরু আছে। আগে গরুগুলো অন্য শেডে নিন।', has: (a: number, b: number | null) => (b ? `${n(b)}টি জায়গায় ${n(a)}টি গরু` : `${n(a)}টি গরু`),
  },
  work: {
    title: 'দৈনিক কাজ', feed: 'খাবার দেওয়া', feedDone: (a: number, b: number) => `${n(b)}টি শেডের মধ্যে ${n(a)}টিতে দেওয়া হয়েছে`, weigh: 'ওজন নেওয়া', weighDue: (x: number) => (x ? `${n(x)}টি গরুর ওজন বাকি` : 'সব গরুর ওজন নেওয়া আছে'), milk: 'দুধের হিসাব', milkDone: (s: string) => `আজ ${s}`, notYet: 'আজ এখনো লেখা হয়নি', attendance: 'কর্মীদের হাজিরা', attendanceDone: (a: number, b: number) => `${n(b)} জনের মধ্যে ${n(a)} জন এসেছেন`,
    health: 'চিকিৎসা ও টিকা', healthNow: (x: number) => (x ? `${n(x)}টি গরুর চিকিৎসা চলছে` : 'কোনো গরু অসুস্থ নেই'), breeding: 'প্রজনন', breedingNow: (x: number) => (x ? `${n(x)}টি গাভী গর্ভবতী` : 'এখন কোনো গাভী গর্ভবতী নেই'), tasks: 'কাজের তালিকা', tasksLeft: (x: number) => (x ? `${n(x)}টি কাজ বাকি` : 'কোনো কাজ বাকি নেই'),
  },
  feed: {
    title: 'খাবার দেওয়া', asPlan: 'নিয়ম মতো দেওয়া হয়েছে', allPlan: 'সব শেডে নিয়ম মতো দেওয়া হয়েছে', given: 'দেওয়া হয়েছে', noPlan: 'এই শেডের খাবারের নিয়ম ঠিক করা হয়নি', setPlan: 'নিয়ম ঠিক করুন', plan: 'খাবারের নিয়ম', planHelp: 'একটি গরু সারাদিনে কোনটা কত খাবে।', change: 'পরিমাণ বদলান', perCow: 'একটি গরুর জন্য', forCows: (x: number) => `${n(x)}টি গরুর জন্য`, missed: (x: number) => `গত ৭ দিনে ${n(x)} দিনের খাবার লেখা হয়নি`, fillMissed: 'বাকি দিনগুলো নিয়ম মতো পূরণ করুন', noSheds: 'আগে শেডে গরু রাখুন', cost: 'খরচ', addLine: 'আরেকটি খাবার', noItems: 'আগে মজুদে খাবার যোগ করুন', undo: 'মুছে আবার লিখুন',
  },
  stock: {
    title: 'মজুদ', add: 'নতুন জিনিস', paidAll: 'পুরো টাকা দিয়েছি', buy: 'কেনা লিখুন', empty: 'মজুদে কিছু নেই', emptySub: 'খড়, ভুসি, খৈল বা ওষুধ যোগ করুন। খাওয়ালে মজুদ নিজে থেকেই কমবে।', kind: { feed: 'খাবার', mix: 'মিশ্র খাবার', medicine: 'ওষুধ', other: 'অন্য' }, lasts: (x: number) => `আরও ${n(x)} দিন চলবে`, low: 'কমে গেছে', short: 'হিসাবে ঘাটতি', avg: (s: string, u: string) => `গড়ে ${s} প্রতি ${u}`, history: 'কেনার হিসাব', noHistory: 'এখনো কিছু কেনা হয়নি', parts: 'কী কী মেশানো হয়', partsHelp: 'একবার বানাতে কোনটা কত লাগে।', mixes: 'মিশ্র খাবার', inUse: 'এটি ব্যবহার হয়েছে, তাই মুছে ফেলা যাবে না।', due: (s: string) => `${s} বাকি`, expiry: (d: string) => `মেয়াদ ${d}`, plans: 'খাবারের নিয়ম', partsNeeded: 'অন্তত একটি খাবার দিন',
  },
  health: {
    title: 'চিকিৎসা ও টিকা', add: 'চিকিৎসা লিখুন', edit: 'চিকিৎসার তথ্য', now: 'চিকিৎসা চলছে', none: 'কোনো গরুর চিকিৎসা চলছে না', history: 'আগের চিকিৎসা', noneCow: 'এই গরুর কোনো চিকিৎসা নেই', recovered: 'সুস্থ হয়েছে', ongoing: 'চলছে', vaccines: 'টিকা ও কৃমিনাশক', give: 'টিকা দেওয়া লিখুন', addVaccine: 'নতুন টিকা', every: (x: number) => `${n(x)} দিন পর পর`, once: 'সময় ঠিক করা হয়নি', last: (d: string) => `শেষ দেওয়া ${d}`, never: 'এখনো দেওয়া হয়নি', vaccineKind: { vaccine: 'টিকা', deworm: 'কৃমিনাশক' }, vetHelp: 'টিকার সময় আপনার পশু চিকিৎসক বা উপজেলা প্রাণিসম্পদ অফিস থেকে জেনে নিন।', whole: 'খামারের সব গরু', starters: 'সাধারণ টিকার নামগুলো যোগ করুন', starter: ['ক্ষুরারোগ (FMD)', 'তড়কা (অ্যানথ্রাক্স)', 'বাদলা (BQ)', 'গলাফুলা (HS)', 'লাম্পি স্কিন (LSD)'], dewormName: 'কৃমিনাশক', waitHelp: 'ওষুধের প্যাকেট দেখে বা ডাক্তারের কাছে জেনে লিখুন।', wait: 'বিক্রি বন্ধ রাখার সময়',
  },
  death: { title: 'মারা যাওয়ার তথ্য', help: 'গরুটি আর খামারের তালিকায় থাকবে না, তবে সব হিসাব থেকে যাবে।', undo: 'ভুল হয়েছে, ফিরিয়ে আনুন' },
  milk: {
    title: 'দুধের হিসাব', am: 'সকাল', pm: 'বিকাল', total: 'মোট দুধ', none: 'দুধের কোনো গাভী নেই', noneSub: 'গরু যোগ করার সময় "দুধের গরু" বেছে নিন।', out: 'দুধ কোথায় গেল', addOut: 'দুধ বিক্রি বা ব্যবহার লিখুন', use: { sold: 'বিক্রি', calf: 'বাছুর খেয়েছে', home: 'বাড়িতে', waste: 'নষ্ট' }, chart: 'প্রতিদিনের দুধ', dropped: 'দুধ কমে গেছে', income: 'দুধ বিক্রি থেকে', avg7: '৭ দিনের গড়', left: 'হিসাব বাকি', blocked: 'ওষুধ চলছে, এই দুধ বিক্রি করবেন না', noOut: 'এই মাসে কিছু লেখা হয়নি', noneCow: 'এই গাভীর দুধের হিসাব নেই',
  },
  breeding: {
    title: 'প্রজনন', add: 'ঘটনা লিখুন', kind: { heat: 'গরম হয়েছে', service: 'বীজ বা পাল দেওয়া', check: 'গর্ভ পরীক্ষা', calving: 'বাচ্চা হয়েছে', loss: 'গর্ভ নষ্ট', dry: 'দুধ বন্ধ করা' }, method: { ai: 'কৃত্রিম বীজ', natural: 'ষাঁড় দিয়ে' }, yes: 'গর্ভবতী', no: 'গর্ভ হয়নি',
    state: { open: 'খালি', served: 'বীজ দেওয়া হয়েছে', pregnant: 'গর্ভবতী' }, due: (d: string) => `বাচ্চা হবে ${d}`, checkOn: (d: string) => `পরীক্ষা ${d}`, none: 'কোনো গাভী নেই', noneCow: 'এখনো কিছু লেখা হয়নি', calf: 'বাছুরের তথ্য', addCalf: 'বাছুরকে গরুর তালিকায় যোগ করুন', services: 'বীজ দেওয়া হয়েছে', calvings: 'বাচ্চা হয়েছে', times: (x: number) => `${n(x)} বার`, lastCalving: 'শেষ বাচ্চা', dry: 'দুধ বন্ধ',
  },
  staff: {
    title: 'কর্মী', add: 'কর্মী যোগ করুন', edit: 'কর্মীর তথ্য', empty: 'এখনো কোনো কর্মী নেই', emptySub: 'কর্মীর নাম ও বেতন দিলে হাজিরা থেকে মাসের বেতন নিজে থেকেই হিসাব হবে।', monthly: 'মাসিক', daily: 'দৈনিক', perMonth: 'মাসে', perDay: 'দিনে', advance: 'অগ্রিম দিন', advances: 'অগ্রিম', advanceLeft: 'অগ্রিম বাকি', left: 'কাজ ছেড়েছেন', stop: 'কাজ ছেড়েছেন', restart: 'আবার কাজে নিন', call: 'কল করুন', marks: { present: 'এসেছেন', half: 'আধা দিন', leave: 'ছুটি', absent: 'আসেননি' }, allPresent: 'সবাই এসেছেন', attendance: 'হাজিরা', thisMonth: 'এই মাসে', noAdvance: 'কোনো অগ্রিম নেই',
  },
  salary: { title: 'বেতন', make: 'বেতন ঠিক করুন', base: 'মূল বেতন', deduction: 'অনুপস্থিতির জন্য কাটা', net: 'পাবেন', due: 'বাকি', paid: 'দেওয়া হয়েছে', locked: 'ঠিক করা হয়েছে', pay: 'টাকা দিন', slip: 'বেতনের রসিদ', absent: (x: number) => `${n(x)} দিন অনুপস্থিত`, worked: (x: number) => `${n(x)} দিন কাজ`, undo: 'বেতন বাতিল করুন', lockHelp: 'সেভ করার পর হাজিরা বদলালেও এই বেতন বদলাবে না।', monthTotal: 'এই মাসের মোট বেতন', history: 'আগের বেতন' },
  task: { title: 'কাজের তালিকা', add: 'কাজ যোগ করুন', empty: 'কোনো কাজ লেখা নেই', anyone: 'যে কেউ', open: 'বাকি', done: 'শেষ হয়েছে' },
  money: {
    title: 'হিসাব', in: 'এসেছে', out: 'গেছে', left: 'হাতে থাকল', short: 'বেশি খরচ', sell: 'গরু বিক্রি', expense: 'খরচ লিখুন', income: 'অন্য আয় লিখুন', dues: 'পাওনা ও দেনা', get: 'আপনি পাবেন', give: 'আপনি দেবেন', since: (d: string, x: number) => `${d} থেকে ${n(x)} বারের`, noGet: 'কারও কাছে পাওনা নেই', noGive: 'কোনো দেনা নেই', soldProfit: 'বিক্রি হওয়া গরুর লাভ', where: 'টাকা কোথায় গেল', from: 'টাকা কোথা থেকে এলো', sales: 'বিক্রির তালিকা', expenses: 'খরচের তালিকা', noExpense: 'এই মাসে কোনো খরচ লেখা হয়নি', received: 'টাকা পেয়েছি', gave: 'টাকা দিয়েছি', cashHelp: 'হাতে আসা আর হাত থেকে যাওয়া টাকা। গরুর লাভ আলাদা দেখানো হয়।',
    kinds: { sale: 'গরু বিক্রি', milk: 'দুধ বিক্রি', other: 'অন্য আয়', partner: 'অংশীদার', cow: 'গরু কেনা', feed: 'খাবার ও মজুদ', health: 'চিকিৎসা', expense: 'খামারের খরচ', salary: 'বেতন', purchase: 'মজুদ কেনা' } as Record<string, string>,
    expenseKinds: { rent: 'ভাড়া', electricity: 'বিদ্যুৎ', water: 'পানি', repair: 'মেরামত', equipment: 'যন্ত্রপাতি', transport: 'গাড়ি ভাড়া', labour: 'বাইরের শ্রমিক', other: 'অন্য' }, incomeKinds: { dung: 'গোবর বিক্রি', other: 'অন্য' }, cancelled: 'বাতিল',
  },
  sale: {
    title: 'গরু বিক্রি', none: 'এখনো কোনো গরু বিক্রি হয়নি', pick: 'কোন গরু বিক্রি হচ্ছে', addCow: 'গরু বেছে নিন', perKg: 'কেজি হিসাবে', fixed: 'মোট দাম', rate: 'প্রতি কেজি (টাকা)', price: 'দাম (টাকা)', place: { farm: 'খামার থেকে', haat: 'হাটে', online: 'অনলাইনে' }, total: 'মোট বিক্রি', profit: 'সব খরচ বাদে লাভ', loss: 'সব খরচ বাদে লোকসান', save: 'বিক্রি সেভ করুন', receipt: 'বিক্রির রসিদ', due: 'বাকি', paid: 'পাওয়া গেছে', getPaid: 'টাকা পাওয়া লিখুন', undo: 'বিক্রি বাতিল করুন', undoHelp: 'গরুগুলো আবার খামারের তালিকায় ফিরে আসবে।', needCow: 'অন্তত একটি গরু বেছে নিন', needPrice: 'সব গরুর দাম লিখুন', tooMuch: 'মোট দামের চেয়ে বেশি', anyway: 'এই গরু বিক্রির নিষেধ আছে। ডাক্তারের সাথে কথা বলে নিশ্চিত হয়ে তবেই বিক্রি করুন।', sure: 'বুঝেছি, তবুও বিক্রি করছি', payments: 'টাকা পাওয়ার হিসাব', signature: 'স্বাক্ষর', buyerTotal: (x: number) => `${n(x)}টি গরু`,
  },
  check: { title: 'দাম যাচাই', sub: 'ক্রেতা দাম বললে এখানে লিখুন। লাভ হবে কি না সঙ্গে সঙ্গে দেখুন।', offer: 'ক্রেতার দাম (টাকা)', profit: 'লাভ হবে', loss: 'লোকসান হবে', even: 'এর কমে বিক্রি করলে লোকসান', meat: 'আনুমানিক মাংস', sell: 'এই দামে বিক্রি করুন', pick: 'আগে গরু বেছে নিন', perKg: 'প্রতি কেজিতে পড়ছে' },
  eid: { title: 'ঈদের পরিকল্পনা', left: 'দিন বাকি', date: (d: string) => `ঈদ ${d}`, moon: 'চাঁদ দেখার পর তারিখ বদলে নিন।', expect: 'ঈদে ওজন হবে', even: 'লোকসান ছাড়া দাম', onTrack: 'লক্ষ্যে পৌঁছাবে', behind: (s: string) => `${s} কম হবে`, noTarget: 'লক্ষ্য দেওয়া নেই', none: 'মোটাতাজা করার কোনো গরু নেই', total: 'ঈদে মোট ওজন', costs: 'ঈদ পর্যন্ত মোট খরচ', help: 'এখন যেভাবে বাড়ছে আর খরচ হচ্ছে, সেভাবে চললে।', changeDate: 'তারিখ বদলান', okCount: (a: number, b: number) => `${n(b)}টির মধ্যে ${n(a)}টি` },
  partner: { title: 'অংশীদার', add: 'অংশীদার যোগ করুন', edit: 'অংশীদারের তথ্য', empty: 'এখনো কোনো অংশীদার নেই', scope: { farm: 'পুরো খামার', batch: 'একটি লট', cow: 'একটি গরু' }, share: 'লাভের ভাগ', lossShare: 'লোকসানের ভাগ', invested: 'টাকা দিয়েছেন', returned: 'মূল টাকা ফেরত', paid: 'লাভ দেওয়া হয়েছে', due: 'লাভ পাবেন', kinds: { invest: 'টাকা দিয়েছেন', return: 'মূল টাকা ফেরত দিলাম', profit: 'লাভের টাকা দিলাম' }, addMoney: 'টাকা লেনদেন লিখুন', of: (p: number) => `${n(p)}% ভাগ`, help: 'বিক্রি হওয়া বা মারা যাওয়া গরুর সব খরচ বাদে যা থাকে, তার ভাগ।', finished: (a: number, b: number) => `${n(b)}টি গরুর মধ্যে ${n(a)}টির হিসাব শেষ`, statement: 'হিসাবের বিবরণ' },
  more: { title: 'আরও', farm: 'খামার', people: 'মানুষ', plan: 'পরিকল্পনা ও রিপোর্ট' },
  settings: {
    title: 'সেটিংস', farm: 'খামারের তথ্য', rules: 'খামারের নিয়ম', rulesHelp: 'এগুলো দিয়ে সতর্কতা আর হিসাব ঠিক হয়।', breeding: 'প্রজননের দিন', maundHelp: 'আপনার বাজারে যে হিসাব চলে।', maundBad: '১ থেকে ২০০ এর মধ্যে সংখ্যা দিন', saved: 'সেভ হয়েছে', account: 'অ্যাকাউন্ট', logout: 'লগ আউট',
    logoutWaiting: (x: number) => `${n(x)}টি তথ্য এখনো পাঠানো হয়নি। লগ আউট করলে সেগুলো এই ফোনেই থাকবে, আবার লগ ইন করলে পাঠানো হবে।`, logoutLocal: 'গরু ও হিসাবের তথ্য এখন শুধু এই ডিভাইসে আছে। লগ আউট করলেও এখানে থাকবে, আবার লগ ইন করলে দেখা যাবে।', logoutAnyway: 'তবুও লগ আউট করুন', partnersHelp: 'অংশীদার না থাকলে বন্ধ রাখুন।',
  },
  remind: {
    title: 'যা যা দেখতে হবে', none: 'আগামী ৭ দিনে কোনো কাজ নেই', vaccine: (s: string) => `${s} দিতে হবে`, check: (s: string) => `আবার দেখতে হবে: ${s}`, weigh: 'ওজন নিতে হবে', heat: 'আবার গরম হয় কি না দেখুন', pregnancy: 'গর্ভ পরীক্ষা করান', dry: 'দুধ বন্ধ করুন', calving: (d: string) => `বাচ্চা হওয়ার প্রস্তুতি, সম্ভাব্য ${d}`, stock: (s: string) => `${s} কমে গেছে`, expiry: (s: string) => `${s} এর মেয়াদ শেষ হচ্ছে`, feed: (s: string) => `${s}টি শেডে আজকের খাবার লেখা হয়নি`, tag: (s: string) => `ট্যাগ ${bnDigits(s)}`, manyCows: (x: number) => `${n(x)}টি গরু`,
  },
  report: {
    title: 'রিপোর্ট', month: 'মাস', empty: 'দেখানোর মতো তথ্য নেই',
    names: { profit: 'গরু অনুযায়ী লাভ', cash: 'মাসের আয় ও ব্যয়', growth: 'ওজন বাড়া', feed: 'খাবারের ব্যবহার', health: 'চিকিৎসা ও টিকা', milk: 'দুধ', breeding: 'প্রজনন', sales: 'বিক্রি', salary: 'বেতন', compare: 'জাত অনুযায়ী তুলনা' },
    subs: { profit: 'কোন গরুতে কত লাভ বা লোকসান', cash: 'প্রতি মাসে কত এলো, কত গেল', growth: 'কোন গরু দিনে কত বাড়ছে', feed: 'কোন খাবার কত লেগেছে', health: 'কোন গরুর কী হয়েছিল', milk: 'কোন দিন কত দুধ', breeding: 'কোন গাভী কোন অবস্থায়', sales: 'কার কাছে কত টাকায়', salary: 'কে কত পেয়েছেন', compare: 'কোন জাতে বেশি লাভ' },
  },
  card: { title: 'গরুর পরিচয় কার্ড', health: 'চিকিৎসা ও টিকা', growth: 'ওজনের হিসাব', noCost: 'এই কার্ডে আপনার খরচ বা লাভ দেখানো হয় না।', contact: 'যোগাযোগ' },
  event: { arrived: 'খামারে এলো', bornHere: 'খামারে জন্ম', weighed: (s: string) => `ওজন ${s}`, treated: (s: string) => `চিকিৎসা: ${s}`, vaccinated: (s: string) => `${s} দেওয়া হলো`, moved: (s: string) => `${s} এ নেওয়া হলো`, sold: (s: string) => `${s} এর কাছে বিক্রি`, died: 'মারা গেছে', retagged: (s: string) => `ট্যাগ ${s} বদলানো হলো` },
  errors: {
    wrong_login: 'মোবাইল নম্বর বা পাসওয়ার্ড ঠিক নয়', phone_taken: 'এই নম্বরে আগে থেকেই খামার আছে। লগ ইন করুন।', too_many_tries: 'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।', registration_closed: 'এখন নতুন খামার খোলা বন্ধ আছে', invalid: 'তথ্যগুলো আবার দেখে নিন', offline: 'ইন্টারনেট নেই। সংযোগ চালু করে আবার চেষ্টা করুন।',
    phone: 'সঠিক মোবাইল নম্বর দিন, যেমন ০১৭১২৩৪৫৬৭৮', password: 'পাসওয়ার্ড অন্তত ৮ অক্ষরের হতে হবে', other: 'কাজটি হয়নি। আবার চেষ্টা করুন।', photo: 'ছবিটি খোলা যায়নি। অন্য ছবি দিন।', range: 'সংখ্যাটি অনেক বেশি বা কম',
  } as Record<string, string>,
};

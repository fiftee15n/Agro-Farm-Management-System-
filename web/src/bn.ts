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
export const kg = (g: number) => `${nf1.format(g / 1000)} কেজি`;
export const maund = (g: number, maundKg: number) => `${nf.format(g / 1000 / maundKg)} মণ`;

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
export const longDay = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
const my = fmt({ month: 'long', year: 'numeric' });
export const monthName = (m: string) => my(`${m}-01`);
/** আজ, আগামীকাল, ৩ দিন পর, ২ দিন আগে */
export const when = (n: number) => (n === 0 ? 'আজ' : n === 1 ? 'আগামীকাল' : n === -1 ? 'গতকাল' : n > 0 ? `${num(n)} দিন পর` : `${num(-n)} দিন আগে`);

const n = num;
export const t = {
  appName: 'গরুর খামার',
  nav: { home: 'হোম', cows: 'গরু', expenses: 'খরচ', staff: 'কর্মী', settings: 'সেটিংস' },
  save: 'সেভ করুন', back: 'ফিরে যান', close: 'বন্ধ করুন', required: 'এটি লিখুন', edit: 'বদলান', add: 'যোগ করুন', delete: 'মুছে ফেলুন', sureDelete: 'হ্যাঁ, মুছে ফেলুন', saved: 'সেভ হয়েছে', all: 'সব', none: 'নেই', optional: 'দরকার হলে লিখুন', badNumber: 'সঠিক সংখ্যা দিন', choose: 'বেছে নিন', table: 'তালিকা দেখুন', chart: 'চার্ট দেখুন',
  kg: 'কেজি', yes: 'হ্যাঁ', no: 'না', notFound: 'এটি খুঁজে পাওয়া যায়নি',

  auth: {
    welcome: 'খামারে স্বাগতম', welcomeSub: 'আপনার গরুর সব হিসাব এক জায়গায়।',
    login: 'লগ ইন করুন', register: 'খামার খুলুন', registerSub: 'নিজের খামারের নাম দিয়ে শুরু করুন।',
    noAccount: 'নতুন এসেছেন?', haveAccount: 'আগে থেকেই খামার আছে?', demo: 'নমুনা খামার ঘুরে দেখুন', or: 'অথবা আগে দেখে নিন',
    farmName: 'খামারের নাম', ownerName: 'আপনার নাম', phone: 'মোবাইল নম্বর', password: 'পাসওয়ার্ড',
    passwordHint: 'অন্তত ৮ অক্ষর', show: 'পাসওয়ার্ড দেখুন', hide: 'পাসওয়ার্ড লুকান',
    expired: 'আবার লগ ইন করুন। ফোনে রাখা তথ্য ঠিক আছে।',
  },
  demo: { chip: 'নমুনা খামার', note: 'এটি নমুনা তথ্য। যা খুশি বদলে দেখুন, আসল হিসাবে কিছু হবে না।', leave: 'নমুনা থেকে বের হন', farm: 'সবুজ ছায়া খামার', owner: 'রহিম' },
  sync: {
    synced: 'সব পাঠানো হয়েছে', syncing: 'পাঠানো হচ্ছে', offline: 'ইন্টারনেট নেই', error: 'সার্ভারে সমস্যা',
    waiting: (x: number) => `${n(x)}টি পাঠানো বাকি`, problems: (x: number) => `${n(x)}টি ঠিক করতে হবে`,
    offlineHelp: 'তথ্য লিখতে থাকুন। ইন্টারনেট এলে নিজে থেকেই পাঠানো হবে।', title: 'তথ্য পাঠানোর অবস্থা', now: 'এখন পাঠান',
    waitingHelp: 'এগুলো এখন শুধু এই ফোনে আছে। ইন্টারনেট চালু করে অ্যাপটি খোলা রাখুন।', allGood: 'এই ফোনের সব তথ্য সার্ভারে জমা আছে।',
    mine: 'এই ফোনের তথ্য', theirs: 'সার্ভারের তথ্য', deleted: 'মুছে ফেলা হয়েছে', keepMine: 'এই ফোনেরটা রাখুন', keepTheirs: 'সার্ভারেরটা রাখুন', edit: 'বদলে নিন', discard: 'বাদ দিন',
    stale: 'অন্য ফোন থেকেও এটি বদলানো হয়েছে। কোনটি ঠিক?', duplicate: 'এই ট্যাগ নম্বরে আরেকটি গরু আছে। নতুন নম্বর দিন অথবা বাদ দিন।', invalid: 'এই তথ্য জমা নেওয়া যায়নি।',
    kinds: { cows: 'গরু', weights: 'ওজন', medical: 'টিকা ও চিকিৎসা', expenses: 'খরচ', staff: 'কর্মী', salaries: 'বেতন', prefs: 'ঈদের তারিখ' },
  },
  home: {
    greeting: (h: number) => (h < 12 ? 'শুভ সকাল' : h < 17 ? 'শুভ অপরাহ্ণ' : 'শুভ সন্ধ্যা'),
    cows: 'টি গরু এখন খামারে', none: 'প্রথম গরু যোগ করুন', noneSub: 'কানের ট্যাগ নম্বর, কেনা দাম আর ওজন দিয়েই শুরু।', find: 'ট্যাগ নম্বর লিখে গরু খুঁজুন',
    mainSub: 'সুস্থ গরু', quarantineSub: 'নতুন আসা গরু', bookedSub: 'ক্রেতা ঠিক হয়েছে', soldSub: 'এই হিসাবের সময়ে',
    weigh: 'এ মাসের ওজন বাকি', weighAll: 'এ মাসে সব গরুর ওজন নেওয়া হয়েছে', weighNow: 'ওজন লিখুন', dueTitle: 'সামনের টিকা ও চিকিৎসা', dueNone: 'আগামী ১৪ দিনে কিছু নেই', bookings: 'বুকিং দেওয়া গরু', bookingsNone: 'এখন কোনো গরু বুকিং দেওয়া নেই',
  },
  period: {
    label: 'কোন সময়ের হিসাব', month: 'শুধু এই মাস', all: 'শুরু থেকে সব',
    name: (after: string | null, until: string | null) => { const y = (d: string) => `ঈদ ${bnDigits(d.slice(0, 4))}`; return after && until ? `${y(after)} থেকে ${y(until)}` : until ? `${y(until)} পর্যন্ত` : `${y(after!)} এর পর থেকে`; },
  },
  money: {
    title: 'টাকার হিসাব', spent: 'মোট খরচ', sales: 'গরু বিক্রি', left: 'বিক্রি থেকে খরচ বাদে', leftHelp: (x: number) => (x ? `খামারে থাকা ${n(x)}টি গরুর দাম এতে ধরা হয়নি` : 'সব গরুর হিসাব শেষ'),
    cows: 'গরু কেনা', feed: 'খাবার', medical: 'চিকিৎসা ও ওষুধ', salary: 'কর্মীদের বেতন', other: 'অন্য খরচ', where: 'কোথায় কত খরচ', nothing: 'এই সময়ে কোনো খরচ লেখা নেই',
  },
  place: { main: 'মূল শেড', quarantine: 'কোয়ারেন্টাইন' }, booked: 'বুকিং', sold: 'বিক্রি হয়েছে', dead: 'মারা গেছে',
  sex: { male: 'ষাঁড়', female: 'গাভী' },
  breed: { deshi: 'দেশি', rcc: 'রেড চিটাগাং', sahiwal: 'শাহীওয়াল', sindhi: 'সিন্ধি', friesian: 'ফ্রিজিয়ান', brahman: 'ব্রাহমা', cross: 'সংকর', other: 'অন্য জাত' },
  /** Form labels, by field name. */
  f: {
    tag: 'ট্যাগ নম্বর', photo: 'ছবি', breed: 'জাত', sex: 'ষাঁড় না গাভী', boughtOn: 'কেনার তারিখ', price: 'দাম (টাকা)', startWeight: 'কেনার সময় ওজন (কেজি)', seller: 'কার কাছ থেকে বা কোন হাট', place: 'কোথায় আছে', placeSince: 'সেখানে কবে থেকে', routine: 'এখন কী খাবার দেওয়া হচ্ছে', note: 'নোট',
    date: 'তারিখ', weight: 'ওজন (কেজি)', name: 'নাম', phone: 'মোবাইল নম্বর', advance: 'অগ্রিম (টাকা)', buyer: 'ক্রেতার নাম', cause: 'কারণ', next: 'আবার কবে দিতে হবে', kind: 'ধরন', category: 'কিসের খরচ', qty: 'পরিমাণ', amount: 'টাকা', job: 'কাজ', address: 'ঠিকানা', joined: 'কাজে যোগ', pay: 'মাসের বেতন (টাকা)', active: 'এখন কাজ করছেন', month: 'কোন মাসের বেতন', maund: '১ মণ সমান কত কেজি', farmName: 'খামারের নাম',
    cowIds: 'কোন গরু', staffId: 'কর্মী', eids: 'ঈদের তারিখ', booking: 'বুকিং', sale: 'বিক্রি', death: 'মারা গেছে',
  } as Record<string, string>,
  cow: {
    add: 'গরু যোগ করুন', edit: 'গরুর তথ্য', change: 'গরুর তথ্য বদলান', count: (x: number) => `${n(x)}টি গরু`, empty: 'এখনো কোনো গরু নেই', emptyFilter: 'এই খোঁজে কোনো গরু মেলেনি', search: 'ট্যাগ নম্বর লিখে খুঁজুন', tagTaken: 'এই ট্যাগ নম্বরে গরু আছে',
    buyPrice: 'কেনা দাম (টাকা)', bought: 'কেনা দাম', startWeight: 'কেনার সময় ওজন', now: 'এখন ওজন', gain: 'মোট বেড়েছে', lost: 'মোট কমেছে', days: (x: number) => `${n(x)} দিন`, onFarm: 'খামারে আছে', wasOnFarm: 'খামারে ছিল', noWeight: 'লেখা হয়নি', since: (x: number) => (x ? `${n(x)} দিন ধরে` : 'আজ থেকে'),
    routine: 'খাবারের রুটিন', routineHelp: 'শুধু মনে রাখার জন্য। প্রতিদিন কিছু লিখতে হবে না।', routinePh: 'যেমন: সকালে ভুসি ২ কেজি, বিকালে খড় ৪ কেজি', routineNone: 'এখনো লেখা হয়নি',
    toMain: 'মূল শেডে নিন', toMainDone: 'মূল শেডে নেওয়া হয়েছে', dead: 'মারা গেছে', deadHelp: 'গরুটি আর খামারের গণনায় থাকবে না, তবে তথ্য থেকে যাবে।', undoDead: 'ভুল হয়েছে, ফিরিয়ে আনুন', deleteHelp: 'ভুল করে লেখা গরু মুছতে পারেন। এর ওজনের হিসাবও মুছে যাবে।', info: 'কেনার তথ্য',
  },
  weigh: { title: 'মাসের ওজন', add: 'ওজন লিখুন', edit: 'ওজন বদলান', start: 'কেনার সময়', sale: 'বিক্রির সময়', help: 'যে গরুগুলোর এ মাসের ওজন লেখা হয়নি। যতগুলো মেপেছেন, শুধু সেগুলো লিখুন।', last: (w: string, d: string) => `আগের ওজন ${w}, ${d}`, saveN: (x: number) => `${n(x)}টি ওজন সেভ করুন`, up: (s: string) => `${s} বেড়েছে`, down: (s: string) => `${s} কমেছে`, none: 'এখনো কোনো ওজন লেখা হয়নি', before: 'কেনার আগের তারিখ দেওয়া যাবে না' },
  medical: { title: 'টিকা ও চিকিৎসা', add: 'টিকা বা চিকিৎসা লিখুন', edit: 'টিকা বা চিকিৎসার তথ্য', kind: { vaccine: 'টিকা', treatment: 'চিকিৎসা' }, none: 'এখনো কোনো টিকা বা চিকিৎসা লেখা হয়নি', namePh: 'যেমন: ক্ষুরারোগের টিকা', name: 'টিকা, অসুখ বা ওষুধের নাম', whole: 'খামারের সব গরুকে দেওয়া হয়েছে', wholeHelp: (x: number) => `চালু করলে ${n(x)}টি গরুতেই একবারে লেখা হবে`, next: (d: string) => `আবার ${d}`, shared: (x: number) => `এটি একসাথে ${n(x)}টি গরুর জন্য লেখা। বদলালে সবার বদলাবে।`, tags: (s: string) => `ট্যাগ ${bnDigits(s)}` },
  booking: { add: 'বুকিং দিন', title: (tag: string) => `ট্যাগ ${bnDigits(tag)} এর বুকিং`, see: 'বুকিং দেখুন', name: 'যিনি বুকিং দিচ্ছেন', price: 'ঠিক করা দাম (টাকা)', cancel: 'বুকিং বাতিল করুন', sureCancel: 'হ্যাঁ, বুকিং বাতিল', cancelled: 'বুকিং বাতিল হয়েছে', by: (s: string) => `বুকিং: ${s}`, advance: (s: string) => `অগ্রিম ${s}`, tooMuch: 'দামের চেয়ে বেশি' },
  sale: { add: 'বিক্রি করুন', title: (tag: string) => `ট্যাগ ${bnDigits(tag)} বিক্রি`, price: 'মোট বিক্রির দাম (টাকা)', weight: 'বিক্রির সময় ওজন (কেজি)', box: 'বিক্রির তথ্য', edit: 'বিক্রির তথ্য বদলান', diff: 'কেনা দামের চেয়ে বেশি', less: 'কেনা দামের চেয়ে কম', diffHelp: 'খাবার ও অন্য খরচ এতে ধরা হয়নি', undo: 'বিক্রি বাতিল করুন', sureUndo: 'হ্যাঁ, বিক্রি বাতিল', done: 'বিক্রি লেখা হয়েছে', advanceNote: (s: string) => `অগ্রিম ${s} পেয়েছেন। এখানে অগ্রিমসহ মোট দাম লিখুন।` },
  expense: { title: 'খরচ', add: 'খরচ লিখুন', edit: 'খরচের তথ্য', kinds: { feed: 'খাবার', medical: 'চিকিৎসা ও ওষুধ', other: 'অন্য' }, name: 'কী কেনা হলো', namePh: { feed: 'যেমন: গমের ভুসি', medical: 'যেমন: ভ্যাকসিন, সিরিঞ্জ', other: 'যেমন: বিদ্যুৎ বিল' }, qtyPh: 'যেমন: ৫০ বস্তা', none: 'এই সময়ে কোনো খরচ লেখা নেই', auto: 'গরু কেনার দাম আর বেতন এখানে লিখতে হবে না। সেগুলো হোম পেজের হিসাবে নিজে থেকেই যোগ হয়।' },
  staff: { title: 'কর্মী', add: 'কর্মী যোগ করুন', edit: 'কর্মীর তথ্য', empty: 'এখনো কোনো কর্মী নেই', emptySub: 'রাখাল বা অন্য কর্মীর নাম, মোবাইল নম্বর আর মাসের বেতন লিখে রাখুন।', jobPh: 'যেমন: রাখাল', left: 'এখন কাজ করছেন না', monthly: (s: string) => `মাসে ${s}`, pay: 'বেতন দিন', payEdit: 'বেতনের তথ্য', payTitle: (s: string) => `${s} এর বেতন`, paid: (m: string) => `${m} মাসের বেতন দেওয়া হয়েছে`, part: (s: string, m: string) => `${m} মাসের ${s} বাকি`, unpaid: (m: string) => `${m} মাসের বেতন বাকি`, history: 'বেতন দেওয়ার হিসাব', none: 'এখনো কোনো বেতন দেওয়া হয়নি', when: 'কবে দিলেন', given: (d: string) => `দেওয়া হয়েছে ${d}`, already: (s: string) => `এই মাসে আগে দেওয়া হয়েছে ${s}`, total: 'এ পর্যন্ত মোট', inUse: 'বেতনের হিসাব আছে, তাই মুছে ফেলা যাবে না। কাজ ছেড়ে দিলে "এখন কাজ করছেন" বন্ধ করে দিন।' },
  settings: {
    title: 'সেটিংস', farm: 'খামারের তথ্য', maundHelp: 'আপনার বাজারে যে হিসাব চলে।', maundBad: '১ থেকে ২০০ এর মধ্যে সংখ্যা দিন', account: 'অ্যাকাউন্ট', logout: 'লগ আউট', eids: 'কোরবানির ঈদের তারিখ', eidsHelp: 'হোম পেজের হিসাব এক ঈদের পরের দিন থেকে পরের ঈদ পর্যন্ত। চাঁদ দেখার পর তারিখ মিলিয়ে নিন।', eidOf: (d: string) => `ঈদ ${bnDigits(d.slice(0, 4))}`, eid: (i: number) => `ঈদ ${n(i)}`, addEid: 'আরেকটি ঈদ', eidTwice: 'একই তারিখ দুইবার আছে',
    logoutWaiting: (x: number) => `${n(x)}টি তথ্য এখনো পাঠানো হয়নি। লগ আউট করলে সেগুলো এই ফোনেই থাকবে, আবার লগ ইন করলে পাঠানো হবে।`, logoutAnyway: 'তবুও লগ আউট করুন',
  },
  errors: {
    wrong_login: 'মোবাইল নম্বর বা পাসওয়ার্ড ঠিক নয়', phone_taken: 'এই নম্বরে আগে থেকেই খামার আছে। লগ ইন করুন।', too_many_tries: 'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।', registration_closed: 'এখন নতুন খামার খোলা বন্ধ আছে', invalid: 'তথ্যগুলো আবার দেখে নিন', offline: 'ইন্টারনেট নেই। সংযোগ চালু করে আবার চেষ্টা করুন।',
    phone: 'সঠিক মোবাইল নম্বর দিন, যেমন ০১৭১২৩৪৫৬৭৮', password: 'পাসওয়ার্ড অন্তত ৮ অক্ষরের হতে হবে', other: 'কাজটি হয়নি। আবার চেষ্টা করুন।', photo: 'ছবিটি খোলা যায়নি। অন্য ছবি দিন।', future: 'আজকের পরের তারিখ দেওয়া যাবে না', range: 'সংখ্যাটি অনেক বেশি বা কম',
  } as Record<string, string>,
};

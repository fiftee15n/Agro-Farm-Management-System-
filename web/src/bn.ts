// Every word shown on screen. An English file with the same keys can be added later.
import { toLatinDigits } from '../../shared/index.ts';

const nf = new Intl.NumberFormat('bn-BD', { maximumFractionDigits: 2 });
export const num = (n: number) => nf.format(n);
const df = new Intl.DateTimeFormat('bn-BD', { weekday: 'long', day: 'numeric', month: 'long' });
export const today = () => df.format(new Date());

/** Reads a number typed with Bangla or English digits. Empty gives null, nonsense gives NaN. */
export function readNumber(s: string): number | null {
  const t = toLatinDigits(s).replace(/[,\s]/g, '');
  if (!t) return null;
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

export const t = {
  appName: 'গরুর খামার',
  nav: { home: 'হোম', sheds: 'শেড', settings: 'সেটিংস' },
  auth: {
    welcome: 'খামারে স্বাগতম', welcomeSub: 'আপনার গরুর সব হিসাব এক জায়গায়।',
    login: 'লগ ইন করুন', register: 'খামার খুলুন', registerSub: 'নিজের খামারের নাম দিয়ে শুরু করুন।',
    noAccount: 'নতুন এসেছেন?', haveAccount: 'আগে থেকেই খামার আছে?',
    farmName: 'খামারের নাম', ownerName: 'আপনার নাম', phone: 'মোবাইল নম্বর', password: 'পাসওয়ার্ড',
    passwordHint: 'অন্তত ৮ অক্ষর', show: 'পাসওয়ার্ড দেখুন', hide: 'পাসওয়ার্ড লুকান',
    expired: 'আবার লগ ইন করুন। ফোনে রাখা তথ্য ঠিক আছে।',
  },
  sync: {
    synced: 'সব পাঠানো হয়েছে', syncing: 'পাঠানো হচ্ছে', offline: 'ইন্টারনেট নেই', error: 'সার্ভারে সমস্যা',
    waiting: (n: number) => `${num(n)}টি পাঠানো বাকি`,
    problems: (n: number) => `${num(n)}টি ঠিক করতে হবে`,
    offlineHelp: 'তথ্য লিখতে থাকুন। ইন্টারনেট এলে নিজে থেকেই পাঠানো হবে।',
    title: 'তথ্য পাঠানোর অবস্থা', now: 'এখন পাঠান',
    waitingHelp: 'এগুলো এখন শুধু এই ফোনে আছে। ইন্টারনেট চালু করে অ্যাপটি খোলা রাখুন।',
    allGood: 'এই ফোনের সব তথ্য সার্ভারে জমা আছে।',
    mine: 'এই ফোনের তথ্য', theirs: 'সার্ভারের তথ্য', deleted: 'মুছে ফেলা হয়েছে',
    keepMine: 'এই ফোনেরটা রাখুন', keepTheirs: 'সার্ভারেরটা রাখুন', edit: 'বদলে নিন', discard: 'বাদ দিন',
    stale: 'অন্য ফোন থেকেও এটি বদলানো হয়েছে। কোনটি ঠিক?',
    duplicate: 'এই নামে আরেকটি শেড আছে। নতুন নাম দিন অথবা বাদ দিন।',
    invalid: 'এই তথ্য জমা নেওয়া যায়নি। ঠিক করে আবার দিন।',
  },
  home: {
    greeting: (h: number) => (h < 12 ? 'শুভ সকাল' : h < 17 ? 'শুভ অপরাহ্ণ' : 'শুভ সন্ধ্যা'),
    capacity: 'গরুর জায়গা', shedsHave: (n: number) => `আপনার ${num(n)}টি শেডে মোট ধারণক্ষমতা`,
    noSheds: 'প্রথমে আপনার শেড যোগ করুন', noShedsSub: 'গরু যোগ করার সময় শেড বেছে নিতে পারবেন।',
    yourSheds: 'আপনার শেড', seeAll: 'সব দেখুন',
  },
  shed: {
    add: 'শেড যোগ করুন', edit: 'শেডের তথ্য', name: 'শেডের নাম', namePh: 'যেমন: উত্তর শেড',
    capacity: 'কয়টি গরু রাখা যায়', capacityPh: 'যেমন: ২০', note: 'নোট', notePh: 'দরকার হলে লিখুন',
    count: (n: number) => `${num(n)}টি শেড`, cows: (n: number) => `${num(n)}টি গরুর জায়গা`, noCapacity: 'জায়গা লেখা হয়নি',
    empty: 'এখনো কোনো শেড নেই', emptySub: 'গরু যেখানে থাকে, সেই ঘর বা শেডের নাম দিন।',
    delete: 'মুছে ফেলুন', confirmDelete: 'হ্যাঁ, মুছে ফেলুন', waiting: 'পাঠানো বাকি', problem: 'ঠিক করতে হবে',
    nameTaken: 'এই নামে শেড আছে', capacityBad: '১ থেকে ১০,০০০ এর মধ্যে পূর্ণ সংখ্যা দিন',
  },
  settings: {
    farm: 'খামারের তথ্য', maund: '১ মণ সমান কত কেজি', maundHelp: 'আপনার বাজারে যে হিসাব চলে।', maundBad: '১ থেকে ২০০ এর মধ্যে সংখ্যা দিন',
    saved: 'সেভ হয়েছে', account: 'অ্যাকাউন্ট', logout: 'লগ আউট',
    logoutWaiting: (n: number) => `${num(n)}টি তথ্য এখনো পাঠানো হয়নি। লগ আউট করলে সেগুলো এই ফোনেই থাকবে, আবার লগ ইন করলে পাঠানো হবে।`,
    logoutAnyway: 'তবুও লগ আউট করুন',
  },
  save: 'সেভ করুন', cancel: 'বাতিল', close: 'বন্ধ করুন', back: 'ফিরে যান', required: 'এটি লিখুন',
  errors: {
    wrong_login: 'মোবাইল নম্বর বা পাসওয়ার্ড ঠিক নয়', phone_taken: 'এই নম্বরে আগে থেকেই খামার আছে। লগ ইন করুন।',
    too_many_tries: 'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।', registration_closed: 'এখন নতুন খামার খোলা বন্ধ আছে',
    invalid: 'তথ্যগুলো আবার দেখে নিন', offline: 'ইন্টারনেট নেই। সংযোগ চালু করে আবার চেষ্টা করুন।',
    phone: 'সঠিক মোবাইল নম্বর দিন, যেমন ০১৭১২৩৪৫৬৭৮', password: 'পাসওয়ার্ড অন্তত ৮ অক্ষরের হতে হবে',
    other: 'কাজটি হয়নি। আবার চেষ্টা করুন।',
  } as Record<string, string>,
};

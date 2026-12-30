import { useState, type FormEvent } from 'react';
import { normalizePhone, type Me } from '../../shared/index.ts';
import { api, ApiError } from './api.ts';
import farm from './assets/farm.webp';
import { t } from './bn.ts';
import { demoMe } from './demo.ts';
import { Alert, Field, Icon } from './ui.tsx';

export function Auth({ expired, onLogin }: { expired: boolean; onLogin: (me: Me) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const isNew = mode === 'register';

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const bad: Record<string, string> = {};
    if (!normalizePhone(v.phone)) bad.phone = t.errors.phone;
    if (isNew) {
      if (!v.farmName.trim()) bad.farmName = t.required;
      if (!v.ownerName.trim()) bad.ownerName = t.required;
      if (v.password.length < 8) bad.password = t.errors.password;
    } else if (!v.password) bad.password = t.required;
    setErrors(bad);
    if (Object.keys(bad).length) return;
    setBusy(true);
    try {
      onLogin(await api<Me>('POST', `/auth/${mode}`, v));
    } catch (err) {
      setErrors({ form: t.errors[(err as ApiError).code] ?? t.errors.other });
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-[1240px] content-start items-center gap-2 px-4 pt-6 pb-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:content-center lg:gap-10 lg:px-8">
      <img src={farm} width={1400} height={800} alt="" className="scene -mb-4 h-auto w-full lg:mb-0 lg:-ml-8" />
      <div className="mx-auto w-full max-w-[440px]">
        <p className="mb-3 flex items-center gap-2.5 text-xl font-bold text-forest-700"><img src="/icon-192.png" width={40} height={40} alt="" className="rounded-[12px]" />{t.appName}</p>
        <div className="panel sm:p-8">
          <h1 className="text-3xl font-semibold">{isNew ? t.auth.register : t.auth.welcome}</h1>
          <p className="mt-1 mb-6 text-stone-600">{isNew ? t.auth.registerSub : t.auth.welcomeSub}</p>
          <form onSubmit={submit} noValidate className="grid gap-4">
            {expired && !errors.form && <p role="status" className="rounded-[12px] bg-amber-100 px-4 py-3 text-[15px] font-medium text-amber-700">{t.auth.expired}</p>}
            {errors.form && <Alert>{errors.form}</Alert>}
            {isNew && <Field name="farmName" label={t.auth.farmName} error={errors.farmName} maxLength={100} />}
            {isNew && <Field name="ownerName" label={t.auth.ownerName} error={errors.ownerName} autoComplete="name" maxLength={100} />}
            <Field name="phone" label={t.auth.phone} error={errors.phone} type="tel" inputMode="tel" autoComplete="username" placeholder="০১৭XXXXXXXX" />
            <Field
              name="password" label={t.auth.password} error={errors.password} hint={isNew ? t.auth.passwordHint : undefined}
              type={show ? 'text' : 'password'} autoComplete={isNew ? 'new-password' : 'current-password'}
              end={<button type="button" onClick={() => setShow(!show)} aria-pressed={show} aria-label={show ? t.auth.hide : t.auth.show} className={`grid size-11 place-items-center rounded-full ${show ? 'text-forest-700' : 'text-stone-500'}`}><Icon name="eye" /></button>}
            />
            <button className="btn-main mt-1 w-full" disabled={busy}>{isNew ? t.auth.register : t.auth.login}</button>
          </form>
          {!isNew && <><p className="mt-4 mb-2 text-center text-stone-500">{t.auth.or}</p><button type="button" className="btn-lime w-full" onClick={() => onLogin(demoMe)}>{t.auth.demo}</button></>}
          <p className="mt-5 text-center text-stone-600">
            {isNew ? t.auth.haveAccount : t.auth.noAccount}{' '}
            <button type="button" className="min-h-11 px-1 font-semibold text-stone-900 underline decoration-lime-500 decoration-2 underline-offset-4" onClick={() => { setMode(isNew ? 'login' : 'register'); setErrors({}); }}>
              {isNew ? t.auth.login : t.auth.register}
            </button>
          </p>
        </div>
      </div>
    </main>
  );
}

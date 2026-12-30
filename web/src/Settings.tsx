import { useState, type FormEvent } from 'react';
import type { Me } from '../../shared/index.ts';
import { api, ApiError } from './api.ts';
import { num, readNumber, t } from './bn.ts';
import { useFarm } from './farm.ts';
import { Alert, Field } from './ui.tsx';

export function Settings() {
  const { me, setMe, store, ops } = useFarm();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const message = (e: unknown) => t.errors[(e as ApiError).code] ?? t.errors.other;

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaved(false);
    const f = new FormData(e.currentTarget);
    const name = String(f.get('name')).trim();
    const maundKg = readNumber(String(f.get('maund')));
    const bad: Record<string, string> = {};
    if (!name) bad.name = t.required;
    if (maundKg === null || !(maundKg >= 1 && maundKg <= 200)) bad.maund = t.settings.maundBad;
    setErrors(bad);
    if (Object.keys(bad).length) return;
    try {
      setMe(await api<Me>('PUT', '/farm', { name, maundKg }));
      setSaved(true);
    } catch (err) { setErrors({ form: message(err) }); }
  }

  async function logout() {
    if (ops.length && !leaving) return setLeaving(true);
    try {
      await api('POST', '/auth/logout');
      // Unsent entries stay on the phone. Otherwise nothing is left behind.
      if (!(await store.ops.count())) await store.db.delete();
      setMe(null);
    } catch (err) { setErrors({ account: message(err) }); }
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-6 text-3xl font-semibold">{t.nav.settings}</h1>
      <form onSubmit={save} noValidate className="panel grid gap-4">
        <h2 className="text-xl font-semibold">{t.settings.farm}</h2>
        {errors.form && <Alert>{errors.form}</Alert>}
        <Field name="name" label={t.auth.farmName} defaultValue={me.farm.name} error={errors.name} maxLength={100} />
        <Field name="maund" label={t.settings.maund} hint={t.settings.maundHelp} defaultValue={num(me.farm.maundKg)} error={errors.maund} inputMode="decimal" />
        <div className="flex items-center gap-4">
          <button className="btn-main">{t.save}</button>
          <span role="status">{saved && <span className="chip bg-lime-200 text-lime-800">{t.settings.saved}</span>}</span>
        </div>
      </form>
      <section className="panel mt-4 grid justify-items-start gap-4">
        <div>
          <h2 className="text-xl font-semibold">{t.settings.account}</h2>
          <p className="text-stone-600">{me.user.name}, {me.user.phone.slice(3).replace(/\d/g, (d) => num(Number(d)))}</p>
        </div>
        {errors.account && <Alert>{errors.account}</Alert>}
        {leaving && <p role="alert" className="rounded-[12px] bg-amber-100 px-4 py-3 text-[15px] font-medium text-amber-700">{t.settings.logoutWaiting(ops.length)}</p>}
        <button className={leaving ? 'btn-danger' : 'btn-soft'} onClick={() => void logout()}>{leaving ? t.settings.logoutAnyway : t.settings.logout}</button>
      </section>
    </div>
  );
}

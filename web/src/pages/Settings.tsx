import { useEffect, useState } from 'react';
import type { Me } from '../../../shared/index.ts';
import { api, ApiError } from '../api.ts';
import { bnDigits, t } from '../bn.ts';
import { toast, useFarm } from '../farm.ts';
import { RecordForm } from '../form.tsx';
import { Alert, Page, Panel } from '../ui.tsx';
import { usePrefs } from './Plan.tsx';

export function Settings() {
  const { me, setMe, store, ops } = useFarm(), { prefs, save } = usePrefs();
  const [bad, setBad] = useState(''), [leaving, setLeaving] = useState(false), [local, setLocal] = useState(0);
  const message = (e: unknown) => t.errors[(e as ApiError).code] ?? t.errors.other;
  useEffect(() => { void store.localCount().then(setLocal); }, [store]);
  async function logout() {
    if (!store.demo && (ops.length || local) && !leaving) return setLeaving(true);
    try {
      if (!store.demo) await api('POST', '/auth/logout');
      // Anything not on the server stays on the phone. Otherwise nothing is left behind.
      if (store.demo || (!(await store.ops.count()) && !(await store.localCount()))) await store.db.delete();
      location.hash = '#/'; setMe(null);
    } catch (e) { setBad(message(e)); }
  }
  return (
    <Page title={t.settings.title} back="/more">
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title={t.settings.farm}>
          <RecordForm initial={{ name: me.farm.name, maund: me.farm.maundKg }} fields={[{ key: 'name', label: t.f.farmName, required: true }, { key: 'maund', type: 'number', required: true, hint: t.settings.maundHelp }]}
            onSave={async (v) => { if (v.maund < 1 || v.maund > 200) return { maund: t.settings.maundBad }; const farm = { name: v.name.slice(0, 100), maundKg: v.maund }; try { setMe(store.demo ? { ...me, farm: { ...me.farm, ...farm } } : await api<Me>('PUT', '/farm', farm)); toast(t.saved); } catch (e) { return { form: message(e) }; } }} />
        </Panel>
        <Panel title={t.settings.rules} sub={t.settings.rulesHelp} className="lg:row-span-2">
          <RecordForm initial={prefs} fields={[{ key: 'targetGain', type: 'int', required: true, half: true }, { key: 'weighEvery', type: 'int', required: true, half: true }, { key: 'eidDate', type: 'date', required: true, half: true, hint: t.eid.moon }, { key: 'meatPercent', type: 'number', required: true, half: true }, { key: 'partners', type: 'toggle', hint: t.settings.partnersHelp }, ...(['heatDays', 'checkDays', 'carryDays', 'dryDays', 'calmDays'] as const).map((key, i) => ({ key, type: 'int' as const, required: true, half: true, head: i ? undefined : t.settings.breeding }))]}
            onSave={async (v) => { if (v.meatPercent < 30 || v.meatPercent > 70) return { meatPercent: t.errors.range }; if (v.weighEvery > 180) return { weighEvery: t.errors.range }; for (const k of ['heatDays', 'checkDays', 'carryDays', 'dryDays', 'calmDays']) if (v[k] > 400) return { [k]: t.errors.range }; const { id: _i, rev: _r, deleted: _d, ...rest } = v; await save(rest); toast(t.saved); }} />
        </Panel>
        <Panel title={t.settings.account}>
          <p className="mb-4 text-stone-600">{me.user.name}{!store.demo && `, ${bnDigits(me.user.phone.slice(3))}`}</p>
          <div className="grid gap-4 justify-items-start">{bad && <Alert>{bad}</Alert>}{leaving && ops.length > 0 && <Alert tone="warn">{t.settings.logoutWaiting(ops.length)}</Alert>}{leaving && local > 0 && <Alert tone="warn">{t.settings.logoutLocal}</Alert>}<button className={leaving ? 'btn-danger' : 'btn-soft'} onClick={() => void logout()}>{store.demo ? t.demo.leave : leaving ? t.settings.logoutAnyway : t.settings.logout}</button></div>
        </Panel>
      </div>
    </Page>
  );
}

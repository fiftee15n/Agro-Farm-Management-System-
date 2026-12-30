import { useState } from 'react';
import type { Me } from '../../../shared/index.ts';
import { PREFS_ID } from '../../../shared/model.ts';
import { api, ApiError } from '../api.ts';
import { bnDigits, t } from '../bn.ts';
import { toast, useFarm } from '../farm.ts';
import { DateField, RecordForm } from '../form.tsx';
import { Alert, Icon, Page, Panel } from '../ui.tsx';

function Eids() {
  const { calc, store } = useFarm();
  const [list, setList] = useState(calc.eids), [bad, setBad] = useState('');
  const set = (i: number, d: string) => setList(list.map((x, j) => (j === i ? d : x)));
  async function save() {
    const eids = list.filter(Boolean).sort();
    const wrong = !eids.length ? t.required : new Set(eids).size < eids.length ? t.settings.eidTwice : '';
    setBad(wrong);
    if (wrong) return;
    setList(eids); await store.save('prefs', PREFS_ID, { eids }); toast(t.saved);
  }
  return (
    <Panel title={t.settings.eids} sub={t.settings.eidsHelp}>
      <div className="grid gap-4">
        {bad && <Alert>{bad}</Alert>}
        {list.map((d, i) => <DateField key={i} label={d ? t.settings.eidOf(d) : t.settings.eid(i + 1)} value={d} clearable={list.length > 1} onChange={(x) => set(i, x)} />)}
        <div className="flex flex-wrap gap-3"><button type="button" className="btn-soft" onClick={() => setList([...list, ''])}><Icon name="plus" />{t.settings.addEid}</button><button type="button" className="btn-main flex-1" onClick={() => void save()}>{t.save}</button></div>
      </div>
    </Panel>
  );
}

export function Settings() {
  const { me, setMe, store, ops } = useFarm();
  const [bad, setBad] = useState(''), [leaving, setLeaving] = useState(false);
  const message = (e: unknown) => t.errors[(e as ApiError).code] ?? t.errors.other;
  async function logout() {
    if (!store.demo && ops.length && !leaving) return setLeaving(true);
    try {
      if (!store.demo) await api('POST', '/auth/logout');
      // Anything not on the server stays on the phone. Otherwise nothing is left behind.
      if (store.demo || !(await store.ops.count())) await store.db.delete();
      location.hash = '#/'; setMe(null);
    } catch (e) { setBad(message(e)); }
  }
  return (
    <Page title={t.settings.title}>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Eids />
        <div className="grid gap-4">
          <Panel title={t.settings.farm}>
            <RecordForm initial={{ name: me.farm.name, maund: me.farm.maundKg }} fields={[{ key: 'name', label: t.f.farmName, required: true }, { key: 'maund', type: 'number', required: true, hint: t.settings.maundHelp }]}
              onSave={async (v) => { if (v.maund < 1 || v.maund > 200) return { maund: t.settings.maundBad }; const farm = { name: v.name.slice(0, 100), maundKg: v.maund }; try { setMe(store.demo ? { ...me, farm: { ...me.farm, ...farm } } : await api<Me>('PUT', '/farm', farm)); toast(t.saved); } catch (e) { return { form: message(e) }; } }} />
          </Panel>
          <Panel title={t.settings.account}>
            <p className="mb-4 text-stone-600">{me.user.name}{!store.demo && `, ${bnDigits(me.user.phone.slice(3))}`}</p>
            <div className="grid justify-items-start gap-4">{bad && <Alert>{bad}</Alert>}{leaving && ops.length > 0 && <Alert tone="warn">{t.settings.logoutWaiting(ops.length)}</Alert>}<button className={leaving ? 'btn-danger' : 'btn-soft'} onClick={() => void logout()}>{store.demo ? t.demo.leave : leaving ? t.settings.logoutAnyway : t.settings.logout}</button></div>
          </Panel>
        </div>
      </div>
    </Page>
  );
}

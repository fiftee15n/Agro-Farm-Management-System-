import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import type { CowView } from '../../shared/calc.ts';
import black from './assets/cow-black.webp';
import brown from './assets/cow-brown.webp';
import grey from './assets/cow-grey.webp';
import pied from './assets/cow-pied.webp';
import red from './assets/cow-red.webp';
import white from './assets/cow-white.webp';
import { bnDigits, t } from './bn.ts';

const paths = {
  home: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  cow: 'M7 8c-2.500 0-4-1-4-3 2 .5 3 .5 4 1.500M17 8c2.500 0 4-1 4-3-2 .5-3 .5-4 1.500M7 6.500h10v5l-1.500 7a2 2 0 0 1-2 1.500h-3a2 2 0 0 1-2-1.500L7 11.500zM9.500 16h5M10 10.500v.5M14 10.500v.5',
  work: 'M9 4h6v3H9zM9 5.500H6a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6.500a1 1 0 0 0-1-1h-3M8.500 14l2.500 2.500 4.500-5',
  money: 'M3 7h18v11H3zM12 15a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5M6 10v.01M18 15v.01',
  more: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
  shed: 'M3 10 12 4l9 6M5 9v11M19 9v11M5 14h14M10 14v6M14 14v6',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  plus: 'M12 5v14M5 12h14', arrow: 'M5 12h14M13 6l6 6-6 6', close: 'M6 6l12 12M18 6 6 18', check: 'M5 12.500l4.500 4.500L19 7.500', search: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13ZM15.500 15.500 20 20',
  eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  scale: 'M5 20h14l-1.500-11h-11zM9 9a3 3 0 0 1 6 0M12 9l1.500-2',
  feed: 'M7 21h10a2 2 0 0 0 2-2c0-4-2-6-2-10H7c0 4-2 6-2 10a2 2 0 0 0 2 2ZM7 9 6 5l3 1.500L12 4l3 2.500L18 5l-1 4',
  health: 'M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z', milk: 'M9 3h6v3l2 3v11a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V9l2-3zM7 13h10',
  heart: 'M12 20s-7.500-4.500-7.500-10A4 4 0 0 1 12 7.500 4 4 0 0 1 19.500 10c0 5.500-7.500 10-7.500 10Z',
  people: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM3 20c0-3.500 2.500-6 6-6s6 2.500 6 6M16 4.500a3.500 3.500 0 0 1 0 6.500M17.500 14.500c2 .8 3.500 2.800 3.500 5.500',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4', chart: 'M4 20h16M7 16v-5M12 16V6M17 16v-8', calendar: 'M4 6h16v14H4zM4 10h16M8 3.500V7M16 3.500V7', box: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8', print: 'M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z', phone: 'M6 3.500h3l1.500 4.500-2 1.500a12 12 0 0 0 6 6l1.500-2 4.500 1.500v3a2 2 0 0 1-2 2A16.500 16.500 0 0 1 4 5.500a2 2 0 0 1 2-2Z', camera: 'M4 8h3.500L9 5.500h6L16.500 8H20v11H4zM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z', card: 'M3 6h18v12H3zM8 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4M5.500 15.500c.5-1.500 4.500-1.500 5 0M14 10h4M14 13.500h4', list: 'M8 6h12M8 12h12M8 18h12M4 6v.01M4 12v.01M4 18v.01',
};
export type IconName = keyof typeof paths;
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d={paths[name]} />
    </svg>
  );
}

export function Labelled({ id, label, note, error, children }: { id: string; label: string; note?: ReactNode; error?: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-semibold">{label}</label>
      {children}
      {(error || note) && <div id={`${id}-n`} className={`mt-1.5 text-sm ${error ? 'font-medium text-brick-700' : 'text-stone-500'}`}>{error || note}</div>}
    </div>
  );
}
type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string; end?: ReactNode };
export function Field({ label, hint, error, end, ...input }: FieldProps) {
  const id = useId();
  return (
    <Labelled id={id} label={label} note={hint} error={error}>
      <div className="relative">
        <input id={id} className="field" aria-invalid={!!error} aria-describedby={error || hint ? `${id}-n` : undefined} style={end ? { paddingRight: 52 } : undefined} {...input} />
        {end && <div className="absolute inset-y-0 right-1 flex items-center">{end}</div>}
      </div>
    </Labelled>
  );
}

export const Alert = ({ children, tone = 'bad' }: { children: ReactNode; tone?: 'bad' | 'warn' | 'info' }) => (
  <p role={tone === 'info' ? undefined : 'alert'} className={`rounded-[12px] px-4 py-3 text-[15px] font-medium ${{ bad: 'bg-brick-100 text-brick-700', warn: 'bg-amber-100 text-amber-700', info: 'bg-sky-100 text-sky-700' }[tone]}`}>{children}</p>
);

/** A sheet from the bottom on phones, a centred window on computers. */
export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { ref.current!.showModal(); }, []);
  return (
    <dialog
      ref={ref} aria-labelledby={id} onClose={(e) => { if (e.target === ref.current) onClose(); }} onClick={(e) => { if (e.target === ref.current) ref.current!.close(); }}
      className={`mx-auto mt-auto mb-0 max-h-[92dvh] w-full rounded-t-2xl bg-white p-0 text-stone-900 backdrop:bg-forest-800/45 sm:mb-auto sm:rounded-2xl ${wide ? 'max-w-[640px]' : 'max-w-[460px]'}`}
    >
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 id={id} className="text-2xl font-semibold">{title}</h2>
          <button type="button" className="grid size-11 shrink-0 place-items-center rounded-full bg-stone-100 hover:bg-stone-200" aria-label={t.close} onClick={() => ref.current!.close()}><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** Needs a second tap, for things that are hard to undo. */
export function ConfirmButton({ label, sure, onConfirm }: { label: string; sure: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  return <button type="button" className={asking ? 'btn-danger' : 'btn-soft'} onBlur={() => setAsking(false)} onClick={() => (asking ? onConfirm() : setAsking(true))}>{asking ? sure : label}</button>;
}

export function Page({ title, sub, back, actions, children }: { title: string; sub?: ReactNode; back?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <>
      {back && <a href={`#${back}`} className="no-print mb-1 inline-flex min-h-11 items-center gap-2 font-medium text-stone-600"><span className="rotate-180"><Icon name="arrow" size={18} /></span>{t.back}</a>}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0"><h1 className="text-3xl font-semibold [overflow-wrap:anywhere]">{title}</h1>{sub && <div className="text-stone-600">{sub}</div>}</div>
        {actions && <div className="no-print flex flex-wrap gap-2.5">{actions}</div>}
      </div>
      {children}
    </>
  );
}
export function Panel({ title, sub, action, children, className = '' }: { title?: string; sub?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`panel min-w-0 ${className}`}>
      {title && <div className="mb-4 flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="text-xl font-semibold">{title}</h2>{sub && <p className="text-[15px] text-stone-600">{sub}</p>}</div>{action}</div>}
      {children}
    </section>
  );
}
export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'good' | 'bad' }) {
  return (
    <div className="min-w-0">
      <p className="text-[15px] text-stone-600">{label}</p>
      <p className={`text-2xl leading-snug font-semibold [overflow-wrap:anywhere] ${tone === 'bad' ? 'text-brick-700' : tone === 'good' ? 'text-lime-800' : ''}`}>{value}</p>
      {sub && <p className="text-sm text-stone-500">{sub}</p>}
    </div>
  );
}
export function Empty({ image, title, sub, children }: { image?: string; title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="panel grid justify-items-center py-9 text-center">
      {image && <img src={image} alt="" className="mb-2 h-40 w-auto" />}
      <h2 className="text-xl font-semibold">{title}</h2>
      {sub && <p className="mt-1 max-w-sm text-stone-600">{sub}</p>}
      {children && <div className="mt-5 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
export function Tabs<T extends string>({ value, options, onChange, label }: { value: T; options: (readonly [T, string])[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="no-print -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
      {options.map(([k, text]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={`min-h-11 shrink-0 rounded-full px-4.5 font-medium transition-colors ${value === k ? 'bg-forest-700 text-white' : 'bg-white text-stone-600 hover:bg-stone-50'}`}>{text}</button>
      ))}
    </div>
  );
}
export const Bar = ({ value, tone = 'bg-lime-400' }: { value: number; tone?: string }) => (
  <div className="h-2.5 overflow-hidden rounded-full bg-stone-200"><div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} /></div>
);
export const Rows = ({ rows }: { rows: [string, ReactNode][] }) => (
  <dl className="divide-y divide-stone-100">{rows.filter(([, v]) => v !== null && v !== '' && v !== undefined).map(([k, v]) => <div key={k} className="flex justify-between gap-5 py-2.5"><dt className="text-stone-600">{k}</dt><dd className="text-right font-medium [overflow-wrap:anywhere]">{v}</dd></div>)}</dl>
);

export const Tag = ({ children, big }: { children: string; big?: boolean }) => <span className={`ear-tag ${big ? 'py-1.5 text-2xl' : 'py-0.5 text-base'}`}>{bnDigits(children)}</span>;
export const coats = { red, pied, grey, black, white, brown };
export function Avatar({ cow, size = 56 }: { cow: CowView['cow']; size?: number }) {
  return <span className="sky block shrink-0 overflow-hidden rounded-[14px]" style={{ width: size, height: size }}><img src={cow.photo ?? coats[cow.color]} alt="" loading="lazy" className={`size-full ${cow.photo ? 'object-cover' : 'object-contain object-bottom pt-[6%]'}`} /></span>;
}

export function Toasts() {
  const [text, setText] = useState('');
  useEffect(() => {
    let timer = 0;
    const on = (e: Event) => { setText((e as CustomEvent<string>).detail); clearTimeout(timer); timer = window.setTimeout(() => setText(''), 2600); };
    addEventListener('toast', on);
    return () => { removeEventListener('toast', on); clearTimeout(timer); };
  }, []);
  return <div role="status" className="no-print pointer-events-none fixed inset-x-0 bottom-24 z-30 flex justify-center lg:bottom-8">{text && <span className="flex items-center gap-2 rounded-full bg-forest-800 px-5 py-3 font-medium text-white"><Icon name="check" />{text}</span>}</div>;
}

import { useEffect, useId, useRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { t } from './bn.ts';

const paths = {
  home: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  shed: 'M3 10 12 4l9 6M5 9v11M19 9v11M5 14h14M10 14v6M14 14v6',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  plus: 'M12 5v14M5 12h14',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  close: 'M6 6l12 12M18 6 6 18',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
};
export function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d={paths[name]} />
    </svg>
  );
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string; end?: ReactNode };
export function Field({ label, hint, error, end, ...input }: FieldProps) {
  const id = useId();
  const note = error || hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-semibold">{label}</label>
      <div className="relative">
        <input id={id} className="field" aria-invalid={!!error} aria-describedby={note ? `${id}-n` : undefined} style={end ? { paddingRight: 52 } : undefined} {...input} />
        {end && <div className="absolute inset-y-0 right-1 flex items-center">{end}</div>}
      </div>
      {note && <p id={`${id}-n`} className={`mt-1.5 text-sm ${error ? 'font-medium text-brick-700' : 'text-stone-500'}`}>{note}</p>}
    </div>
  );
}

export function Alert({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-[12px] bg-brick-100 px-4 py-3 text-[15px] font-medium text-brick-700">{children}</p>;
}

/** A sheet from the bottom on phones, a centred window on computers. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { ref.current!.showModal(); }, []);
  return (
    <dialog
      ref={ref} aria-labelledby={id} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current!.close(); }}
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-[460px] rounded-t-2xl bg-white p-0 text-stone-900 backdrop:bg-forest-800/45 sm:mb-auto sm:rounded-2xl"
    >
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 id={id} className="text-2xl font-semibold">{title}</h2>
          <button type="button" className="grid size-11 place-items-center rounded-full bg-stone-100 hover:bg-stone-200" aria-label={t.close} onClick={() => ref.current!.close()}><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

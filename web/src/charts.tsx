import { useId, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { t } from './bn.ts';

/** Checked for colour-blind readers. The order is fixed: green, orange, blue, lime. */
export const series = ['#0b7a53', '#e0912f', '#2f78b8', '#8fb52a'];
const H = 230, L = 74, R = 18, T = 22, B = 30;

/** Charts are drawn at their real width, so the letters stay readable on a phone. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null), [W, setW] = useState(320);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const o = new ResizeObserver(() => el.clientWidth && setW(el.clientWidth));
    setW(el.clientWidth || 320); o.observe(el);
    return () => o.disconnect();
  }, []);
  return [ref, W] as const;
}
/** Clean steps for the side axis. */
function ticks(lo: number, hi: number) {
  const raw = (hi - lo || 1) / 4, p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * p).find((s) => s >= raw)!;
  const out: number[] = [];
  for (let v = Math.floor(lo / step) * step; out.length < 2 || out.at(-1)! < hi; v += step) out.push(v);
  return out;
}
export const Legend = ({ items }: { items: [string, string][] }) => <div className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-600">{items.map(([name, color]) => <span key={name} className="flex items-center gap-2"><span className="size-3 rounded-[3px]" style={{ background: color }} />{name}</span>)}</div>;

function Frame({ label, table, legend, children }: { label: string; table: [string[], string[][]]; legend?: ReactNode; children: ReactNode }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <figure aria-label={label}>
      {!asTable && legend}
      {asTable && (
        <div className="max-h-72 overflow-auto"><table className="w-full"><thead><tr>{table[0].map((h, i) => <th key={h} className={i ? 'n' : ''}>{h}</th>)}</tr></thead><tbody>{table[1].map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j ? 'n' : ''}>{c}</td>)}</tr>)}</tbody></table></div>
      )}
      <div hidden={asTable}>{children}</div>
      <button type="button" className="no-print mt-1 min-h-11 text-sm font-medium text-stone-600 underline underline-offset-4" onClick={() => setAsTable(!asTable)}>{asTable ? t.chart : t.table}</button>
    </figure>
  );
}
const Tip = ({ x, W, children }: { x: number; W: number; children: ReactNode }) => <div className="pointer-events-none absolute top-0 z-10 rounded-[12px] bg-forest-800 px-3.5 py-2 text-sm whitespace-nowrap text-white" style={{ left: `${(x / W) * 100}%`, transform: `translateX(${x > W * 0.6 ? '-108%' : '8%'})` }}>{children}</div>;
const Grid = ({ marks, y, W, format }: { marks: number[]; W: number; y: (v: number) => number; format: (v: number) => string }) => <>{marks.map((m) => <g key={m}><line x1={L} x2={W - R} y1={y(m)} y2={y(m)} stroke="var(--color-stone-200)" /><text x={L - 10} y={y(m) + 5} textAnchor="end" className="fill-stone-500 text-[13px]">{format(m)}</text></g>)}</>;

export type Point = { x: number; label: string; value: number };
/** One line over time, with an optional target. */
export function LineChart({ points, format, target, label, name }: { points: Point[]; format: (v: number) => string; target?: { value: number; name: string } | null; label: string; name: string }) {
  const [hover, setHover] = useState<number | null>(null), [box, W] = useWidth();
  const grad = useId();
  const all = [...points.map((p) => p.value), ...(target ? [target.value] : [])];
  const lo = Math.min(...all), hi = Math.max(...all), marks = ticks(Math.max(0, lo - (hi - lo) * 0.15), hi);
  const x0 = points[0].x, x1 = points.at(-1)!.x;
  const x = (v: number) => L + ((v - x0) / (x1 - x0 || 1)) * (W - L - R), y = (v: number) => H - B - ((v - marks[0]) / (marks.at(-1)! - marks[0])) * (H - T - B);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.x)},${y(p.value)}`).join('');
  const move = (e: PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W; let best = 0; points.forEach((p, i) => { if (Math.abs(x(p.x) - px) < Math.abs(x(points[best].x) - px)) best = i; }); setHover(best); };
  const h = hover === null ? null : points[hover], end = points.at(-1)!;
  return (
    <Frame label={label} table={[[t.f.date, name], points.map((p) => [p.label, format(p.value)])]}>
      <div className="relative" ref={box}>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHover(null)} aria-hidden="true">
          <defs><linearGradient id={grad} x2="0" y2="1"><stop stopColor={series[0]} stopOpacity=".16" /><stop offset="1" stopColor={series[0]} stopOpacity=".02" /></linearGradient></defs>
          <Grid marks={marks} y={y} W={W} format={format} />
          {target && <><line x1={L} x2={W - R} y1={y(target.value)} y2={y(target.value)} stroke="var(--color-stone-600)" strokeWidth="1.5" strokeDasharray="6 4" /><text x={L + 6} y={y(target.value) - 7} className="fill-stone-600 text-[13px]">{target.name} {format(target.value)}</text></>}
          <path d={`${line}L${x(x1)},${H - B}L${x(x0)},${H - B}Z`} fill={`url(#${grad})`} />
          <path d={line} fill="none" stroke={series[0]} strokeWidth="2.500" strokeLinejoin="round" strokeLinecap="round" />
          {h && <line x1={x(h.x)} x2={x(h.x)} y1={T} y2={H - B} stroke="var(--color-stone-500)" />}
          {points.map((p, i) => (points.length < 16 || i === hover || p === end) && <circle key={i} cx={x(p.x)} cy={y(p.value)} r={i === hover ? 6 : 4.500} fill={series[0]} stroke="#fff" strokeWidth="2" />)}
          <text x={x(x0)} y={H - 6} className="fill-stone-500 text-[13px]">{points[0].label}</text>
          {points.length > 1 && <text x={x(x1)} y={H - 6} textAnchor="end" className="fill-stone-500 text-[13px]">{end.label}</text>}
        </svg>
        {h && <Tip x={x(h.x)} W={W}><b>{format(h.value)}</b><br />{h.label}</Tip>}
      </div>
    </Frame>
  );
}

/** Columns with two values each: side by side, or one on top of the other. */
export function Columns({ rows, names, format, stacked, label, colors = [series[0], series[1]] }: { rows: { label: string; values: [number, number] }[]; names: [string, string]; format: (v: number) => string; stacked?: boolean; label: string; colors?: [string, string] }) {
  const [hover, setHover] = useState<number | null>(null), [box, W] = useWidth();
  const marks = ticks(0, Math.max(1, ...rows.map((r) => (stacked ? r.values[0] + r.values[1] : Math.max(...r.values)))));
  const y = (v: number) => H - B - (v / marks.at(-1)!) * (H - T - B), slot = (W - L - R) / rows.length;
  const bar = stacked ? Math.min(24, slot * 0.66) : Math.min(24, slot * 0.34);
  const rect = (bx: number, top: number, bottom: number, color: string, round: boolean) => { const h = bottom - top, r = round ? Math.min(4, h, bar / 2) : 0; return h > 0.3 && <path d={`M${bx},${bottom}V${top + r}Q${bx},${top} ${bx + r},${top}H${bx + bar - r}Q${bx + bar},${top} ${bx + bar},${top + r}V${bottom}Z`} fill={color} />; };
  const every = Math.ceil(rows.length / Math.max(1, Math.floor((W - L - R) / 52))), h = hover === null ? null : rows[hover];
  return (
    <Frame label={label} legend={<Legend items={[[names[0], colors[0]], [names[1], colors[1]]]} />} table={[[t.f.date, ...names], rows.map((r) => [r.label, format(r.values[0]), format(r.values[1])])]}>
      <div className="relative" ref={box}>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y" onPointerLeave={() => setHover(null)} aria-hidden="true">
          <Grid marks={marks} y={y} W={W} format={format} />
          {rows.map((r, i) => {
            const cx = L + slot * (i + 0.5), [a, b] = r.values, base = H - B;
            return (
              <g key={i} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}>
                <rect x={L + slot * i} y={T} width={slot} height={base - T} fill={hover === i ? 'var(--color-stone-100)' : 'transparent'} />
                {stacked ? <>{rect(cx - bar / 2, y(a), base, colors[0], !b)}{rect(cx - bar / 2, y(a + b), y(a) - (a ? 2 : 0), colors[1], true)}</> : <>{rect(cx - bar - 1, y(a), base, colors[0], true)}{rect(cx + 1, y(b), base, colors[1], true)}</>}
                {i % every === 0 && <text x={cx} y={H - 6} textAnchor="middle" className="fill-stone-500 text-[13px]">{r.label}</text>}
              </g>
            );
          })}
        </svg>
        {h && <Tip x={L + slot * (hover! + 0.5)} W={W}><b>{h.label}</b><br />{names[0]}: {format(h.values[0])}<br />{names[1]}: {format(h.values[1])}</Tip>}
      </div>
    </Frame>
  );
}

/** One bar split into parts, with every value written beside its colour. */
export function Split({ parts, format, label }: { parts: { name: string; value: number; color: string }[]; format: (v: number) => string; label: string }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  return (
    <figure aria-label={label}>
      <div className="flex h-5 gap-0.5" aria-hidden="true">{parts.filter((p) => p.value > 0).map((p) => <span key={p.name} title={`${p.name}: ${format(p.value)}`} className="min-w-1 first:rounded-l-[6px] last:rounded-r-[6px]" style={{ flexGrow: p.value / (total || 1), background: p.color }} />)}</div>
      <dl className="mt-3 grid gap-x-8 sm:grid-cols-2">{parts.map((p) => <div key={p.name} className="flex items-center gap-2.5 py-1.5"><span className="size-3 shrink-0 rounded-[3px]" style={{ background: p.color }} /><dt className="text-stone-600">{p.name}</dt><dd className="ml-auto font-medium">{format(p.value)}</dd></div>)}</dl>
    </figure>
  );
}

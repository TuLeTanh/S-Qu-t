import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { dm, short, vnd } from '../core/format';

export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null), [w, setW] = useState(0);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(ref.current!); return () => ro.disconnect(); }, []);
  return [ref, w] as const;
}
const nice = (max: number) => { const p = 10 ** Math.floor(Math.log10(max || 1)); return [1, 1.5, 2, 3, 4, 5, 8, 10].map((k) => k * p).find((v) => v >= max)!; };
const top = (x: number, y: number, w: number, h: number) => { const r = Math.min(4, w / 2, h); return `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`; };
const arrows = (n: number, i: number | null, set: (i: number) => void) => (e: KeyboardEvent) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); set(Math.max(0, Math.min(n - 1, (i ?? (e.key === 'ArrowRight' ? -1 : n)) + (e.key === 'ArrowRight' ? 1 : -1)))); }
};

/** Thu và chi từng tháng. */
export function MonthBars({ data, h = 220 }: { data: { m: number; revenue: number; cost: number }[]; h?: number }) {
  const [ref, w] = useWidth<HTMLDivElement>(), [at, setAt] = useState<number | null>(null);
  const L = 44, B = 24, T = 8, max = nice(Math.max(1, ...data.flatMap((d) => [d.revenue, d.cost]))), y = (v: number) => T + (h - T - B) * (1 - v / max), step = (w - L) / data.length, bw = Math.max(3, Math.min(14, step / 2 - 4));
  const d = at === null ? null : data[at];
  return (
    <figure className="chart" ref={ref}>
      <div className="legend"><span><i className="dot in" />Doanh thu</span><span><i className="dot out" />Chi phí</span></div>
      {w > 0 && <svg width={w} height={h} role="img" tabIndex={0} aria-label={'Doanh thu và chi phí theo tháng. ' + data.filter((x) => x.revenue).map((x) => `Tháng ${x.m}: thu ${short(x.revenue)}, chi ${short(x.cost)}`).join('. ')} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onKeyDown={arrows(data.length, at, setAt)}>
        {[0, 0.5, 1].map((k) => <g key={k}><line className="grid" x1={L} x2={w} y1={y(max * k)} y2={y(max * k)} /><text className="tick" x={L - 8} y={y(max * k) + 4} textAnchor="end">{k ? short(max * k) : '0'}</text></g>)}
        {data.map((x, i) => { const cx = L + step * (i + 0.5); return (
          <g key={x.m} opacity={at === null || at === i ? 1 : 0.35} style={{ transition: 'opacity .15s' }}>
            {x.revenue > 0 && <path className="bar in" style={{ animationDelay: `${i * 30}ms`, transformOrigin: `0 ${h - B}px` }} d={top(cx - bw - 1, y(x.revenue), bw, y(0) - y(x.revenue))} />}
            {x.cost > 0 && <path className="bar out" style={{ animationDelay: `${i * 30 + 40}ms`, transformOrigin: `0 ${h - B}px` }} d={top(cx + 1, y(x.cost), bw, y(0) - y(x.cost))} />}
            <text className="tick" x={cx} y={h - 6} textAnchor="middle">{w < 420 ? x.m : 'T' + x.m}</text>
            <rect x={cx - step / 2} y={0} width={step} height={h} fill="transparent" onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)} />
          </g>); })}
      </svg>}
      {d && <div className="tip" style={{ left: Math.min(Math.max(L + step * (at! + 0.5), 92), w - 92) }}><b>Tháng {d.m}</b><span><i className="dot in" />{vnd(d.revenue)}</span><span><i className="dot out" />{vnd(d.cost)}</span><span>Lãi {vnd(d.revenue - d.cost)}</span></div>}
    </figure>
  );
}

/** Đường dự báo tiền, đánh dấu ngày thấp nhất. */
export function CashLine({ pts, base, h = 240 }: { pts: { day: number; date: string; bal: number; notes: string[] }[]; base?: { bal: number }[]; h?: number }) {
  const [ref, w] = useWidth<HTMLDivElement>(), [at, setAt] = useState<number | null>(null);
  const L = 52, B = 24, T = 26, R = 10, all = [...pts, ...(base ?? [])].map((p) => p.bal), hi = Math.max(...all, 0), lo = Math.min(...all, 0), pad = (hi - lo || 1) * 0.08;
  const x = (i: number) => L + ((w - L - R) * i) / (pts.length - 1), y = (v: number) => T + (h - T - B) * (1 - (v - lo + (lo < 0 ? pad : 0)) / (hi - lo + pad + (lo < 0 ? pad : 0)));
  const path = (a: { bal: number }[]) => a.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.bal).toFixed(1)}`).join('');
  const low = pts.reduce((a, p) => (p.bal < a.bal ? p : a)), p = at === null ? null : pts[at];
  const move = (e: React.PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(pts.length - 1, Math.round(((e.clientX - r.left - L) / (w - L - R)) * (pts.length - 1))))); };
  return (
    <figure className="chart" ref={ref}>
      {w > 0 && <svg width={w} height={h} role="img" tabIndex={0} aria-label={`Dự báo tiền ${pts.length - 1} ngày. Thấp nhất ${vnd(low.bal)} vào ngày ${dm(low.date)}`} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onKeyDown={arrows(pts.length, at, setAt)}>
        {[lo, (hi + lo) / 2, hi].map((v, i) => <g key={i}><line className="grid" x1={L} x2={w} y1={y(v)} y2={y(v)} /><text className="tick" x={L - 8} y={y(v) + 4} textAnchor="end">{v ? short(v) : '0'}</text></g>)}
        {[0, 15, 30, 45, 60].filter((i) => i < pts.length).map((i) => <text key={i} className="tick" x={x(i)} y={h - 6} textAnchor={i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle'}>{i ? dm(pts[i].date) : 'Nay'}</text>)}
        {base && <path className="line ghost" d={path(base)} />}
        <path className="area" d={`${path(pts)}L${x(pts.length - 1)} ${y(lo)}L${x(0)} ${y(lo)}Z`} /><path className="line" d={path(pts)} />
        <circle className="low" cx={x(low.day)} cy={y(low.bal)} r="6" />
        {!p && <text className="mark" x={Math.min(Math.max(x(low.day), L + 60), w - 70)} y={y(low.bal) - 14} textAnchor="middle">Thấp nhất {short(low.bal)}</text>}
        {p && <><line className="cross" x1={x(at!)} x2={x(at!)} y1={T} y2={h - B} /><circle className="pt" cx={x(at!)} cy={y(p.bal)} r="5" /></>}
      </svg>}
      {p && <div className="tip" style={{ left: Math.min(Math.max(x(at!), 100), w - 100) }}><b>{dm(p.date)}</b><span>{vnd(p.bal)}</span>{p.notes.slice(0, 3).map((n, i) => <span key={i}>{n}</span>)}</div>}
    </figure>
  );
}
export function HBars({ rows, tone = 'out' }: { rows: { label: string; v: number; note?: string }[]; tone?: 'in' | 'out' | 'tax' }) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  return <ul className="hbars">{rows.map((r) => <li key={r.label}><span>{r.label}</span><b>{short(r.v)}{r.note && <small>{r.note}</small>}</b><i className="hb"><i className={tone} style={{ width: `${(r.v / max) * 100}%` }} /></i></li>)}</ul>;
}

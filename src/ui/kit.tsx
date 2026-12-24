import { useEffect, useId, useRef, useState, type ReactNode, type ButtonHTMLAttributes } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { ChevronsRight, X } from 'lucide-react';
import { nf } from '../core/format';

/* ---------- Lát quýt 12 múi: logo, đồng hồ năm, tiến độ ---------- */
export function Slice({ fill = Array(12).fill(1), size = 40, now, label, onDark }: { fill?: number[]; size?: number; now?: number; label?: string; onDark?: boolean }) {
  const n = fill.length, gap = n > 8 ? 0.07 : 0.1, step = (Math.PI * 2) / n;
  const wedge = (i: number) => {
    const a = -Math.PI / 2 + i * step + gap, b = a + step - gap * 2, p = (r: number, t: number) => `${(50 + r * Math.cos(t)).toFixed(2)} ${(50 + r * Math.sin(t)).toFixed(2)}`, mid = (a + b) / 2;
    return `M${p(9, mid)}L${p(35, a)}Q${p(42, mid)} ${p(35, b)}Z`;
  };
  return (
    <svg className={'slice' + (onDark ? ' on-dark' : '')} width={size} height={size} viewBox="0 0 100 100" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <circle className="rind" cx="50" cy="50" r="47" /><circle className="pith" cx="50" cy="50" r="43" />
      {fill.map((v, i) => (
        <g key={i} className={i === now ? 'seg now' : 'seg'}>
          <path className="seg-bg" d={wedge(i)} />
          <path className="seg-fg" d={wedge(i)} style={{ transform: `scale(${v > 0 ? 0.25 + 0.75 * Math.min(1, v) : 0})`, transitionDelay: `${i * 28}ms` }} />
        </g>
      ))}
    </svg>
  );
}

/* ---------- Lăn số ---------- */
/** Bề rộng từng chữ số của Unbounded (em), để số 1 không bị hở. */
const DW = [0.875, 0.49, 0.775, 0.785, 0.805, 0.755, 0.805, 0.695, 0.835, 0.805];
export function Roll({ value, suffix = 'đ' }: { value: number; suffix?: string }) {
  const s = (value < 0 ? '−' : '') + nf(Math.abs(value)), chars = [...s];
  return (
    <span className="roll">
      <span className="sr">{s}{suffix}</span>
      <span aria-hidden="true" className="roll-in">
        {chars.map((c, i) => {
          const key = chars.length - i;
          return /\d/.test(c)
            ? <span className="col" style={{ width: `${DW[+c]}em` }} key={key}><span className="strip" style={{ transform: `translateY(${-10 * +c}%)`, transitionDelay: `${Math.min(key, 8) * 22}ms` }}>{'0123456789'.split('').map((d) => <i key={d}>{d}</i>)}</span></span>
            : <span className="sep" key={key}>{c}</span>;
        })}
        <span className="unit">{suffix}</span>
      </span>
    </span>
  );
}

/* ---------- Núm gạt: kéo, bấm hoặc Enter đều được ---------- */
export function Swipe({ label, onDone, disabled }: { label: string; onDone: () => void; disabled?: boolean }) {
  const track = useRef<HTMLDivElement>(null), x = useMotionValue(0), [w, setW] = useState(240), [busy, setBusy] = useState(false), moved = useRef(false), still = useReducedMotion();
  useEffect(() => {
    const el = track.current!; const ro = new ResizeObserver(() => setW(Math.max(1, el.clientWidth - 64))); ro.observe(el); return () => ro.disconnect();
  }, []);
  const fade = useTransform(x, [0, w * 0.55], [1, 0]), fillW = useTransform(x, (v) => v + 60), turn = useTransform(x, [0, w], [0, 360]);
  const finish = () => {
    if (disabled || busy) return; setBusy(true); navigator.vibrate?.(12);
    animate(x, w, { duration: still ? 0 : 0.22, ease: [0.2, 0.8, 0.2, 1], onComplete: () => { onDone(); setTimeout(() => { setBusy(false); x.set(0); }, 350); } });
  };
  return (
    <div ref={track} className={'swipe' + (disabled ? ' off' : '')}>
      <motion.div className="swipe-fill" style={{ width: fillW }} />
      <motion.span className="swipe-label" style={{ opacity: fade }} aria-hidden="true">{label}</motion.span>
      <motion.button type="button" className="knob" style={{ x }} disabled={disabled} aria-label={label}
        drag={disabled || busy ? false : 'x'} dragConstraints={{ left: 0, right: w }} dragElastic={0.02} dragMomentum={false}
        onDragStart={() => (moved.current = true)}
        onDragEnd={() => { if (x.get() > w * 0.6) finish(); else animate(x, 0, { type: 'spring', stiffness: 500, damping: 30 }); setTimeout(() => (moved.current = false), 0); }}
        onClick={() => { if (!moved.current) finish(); }}>
        <motion.span style={{ rotate: turn, display: 'grid' }}><Slice size={44} fill={Array(8).fill(1)} /></motion.span>
      </motion.button>
      <ChevronsRight className="swipe-hint" aria-hidden="true" />
    </div>
  );
}

/* ---------- Cơ bản ---------- */
export function Toggle({ on, set, children, hideLabel }: { on: boolean; set: (v: boolean) => void; children: ReactNode; hideLabel?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="toggle" onClick={() => set(!on)}>
      <span className={hideLabel ? 'sr' : ''}>{children}</span><span className="toggle-track"><span className="toggle-dot"><Slice size={24} fill={Array(6).fill(on ? 1 : 0)} /></span></span>
    </button>
  );
}
export function Btn({ kind = 'soft', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'main' | 'soft' | 'ink' | 'text' | 'danger' }) {
  return <button type="button" className={`btn ${kind} ${className}`} {...p} />;
}
export function Seg<T extends string>({ value, set, items, label }: { value: T; set: (v: T) => void; items: [T, ReactNode][]; label: string }) {
  const id = useId();
  return (
    <div className="seg-ctl" role="group" aria-label={label}>
      {items.map(([k, t]) => (
        <button type="button" key={k} aria-pressed={k === value} onClick={() => set(k)}>
          {k === value && <motion.span layoutId={id} className="seg-pill" transition={{ type: 'spring', stiffness: 520, damping: 38 }} />}<span>{t}</span>
        </button>
      ))}
    </div>
  );
}
export const Chip = ({ on, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { on: boolean }) => <button type="button" className="chip" aria-pressed={on} {...p} />;
export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return <label className="field"><span className="field-l">{label}</span>{children}{hint && <span className="field-h">{hint}</span>}</label>;
}
export function Money({ value, set, big, id, autoFocus, label }: { value: number; set: (n: number) => void; big?: boolean; id?: string; autoFocus?: boolean; label: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className={big ? 'money big' : 'money'}>
      <span className="money-in">
        <input ref={ref} id={id} aria-label={label} data-focus={autoFocus || undefined} inputMode="numeric" autoComplete="off" placeholder="0" value={value ? nf(value) : ''}
          onChange={(e) => set(Math.min(999_999_999_999, +e.target.value.replace(/\D/g, '') || 0))} /><b>đ</b>
      </span>
      <button type="button" className="k000" disabled={!value || value > 999_999_999} onClick={() => { set(value * 1000); ref.current?.focus(); }}>.000</button>
    </div>
  );
}
export function Sheet({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); d.querySelector<HTMLElement>('[data-focus]')?.focus(); return () => { d.close(); }; }, []);
  const shut = () => { const d = ref.current; if (!d || d.classList.contains('out')) return; d.classList.add('out'); setTimeout(onClose, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 170); };
  const down = useRef(false);
  return (
    <dialog ref={ref} className={'sheet' + (wide ? ' wide' : '')} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); shut(); }}
      onPointerDown={(e) => (down.current = e.target === ref.current)} onClick={(e) => { if (e.target === ref.current && down.current) shut(); }}>
      <div className="sheet-in"><header><h2 id={id}>{title}</h2><button type="button" className="icon-btn" aria-label="Đóng" onClick={shut}><X /></button></header>{children}</div>
    </dialog>
  );
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="empty"><Slice size={72} fill={Array(12).fill(0)} /><h3>{title}</h3>{children}</div>;
}
export function Page({ title, sub, actions, children }: { title: string; sub?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <motion.div className="page" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0, 0, 0.2, 1] }}>
      <header className="page-h"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{actions && <div className="acts">{actions}</div>}</header>{children}
    </motion.div>
  );
}
export const Avatar = ({ name }: { name: string }) => {
  const w = name.trim().split(/\s+/), h = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 4;
  return <span className={`avatar a${h}`} aria-hidden="true">{((w[0]?.[0] ?? '?') + (w.length > 1 ? w.at(-1)![0] : '')).toUpperCase()}</span>;
};

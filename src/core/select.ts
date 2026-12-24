import type { Cat, State, Txn } from './types';
import { calcTax, noRev, quarterDue, type TaxCfg, type TaxResult } from './tax';
import { addDays, daysBetween, today } from './format';

export const CATS: Record<Cat, { label: string; dir: 1 | -1; cost?: true }> = {
  sale: { label: 'Bán hàng', dir: 1 },
  debt_in: { label: 'Khách trả nợ', dir: 1 },
  loan_in: { label: 'Vay, góp vốn', dir: 1 },
  move_in: { label: 'Nhận chuyển nội bộ', dir: 1 },
  other_in: { label: 'Thu khác, không tính thuế', dir: 1 },
  cogs: { label: 'Nhập hàng, nguyên liệu', dir: -1, cost: true },
  wage: { label: 'Lương', dir: -1, cost: true },
  rent: { label: 'Mặt bằng', dir: -1, cost: true },
  utility: { label: 'Điện, nước, mạng', dir: -1, cost: true },
  transport: { label: 'Vận chuyển, sửa chữa', dir: -1, cost: true },
  other_cost: { label: 'Chi phí khác', dir: -1, cost: true },
  debt_out: { label: 'Trả nợ mua hàng', dir: -1 },
  move_out: { label: 'Chuyển nội bộ', dir: -1 },
  tax: { label: 'Nộp thuế', dir: -1 },
  personal: { label: 'Rút tiêu riêng', dir: -1 },
  loan_out: { label: 'Trả gốc vay', dir: -1 },
};
export const CAT_KEYS = Object.keys(CATS) as Cat[];
export const isCost = (c: Cat) => !!CATS[c].cost;
export const signed = (t: Txn) => CATS[t.cat].dir * t.amount;

export const cfgOf = (s: State, year = s.year): TaxCfg => ({ year, method: s.biz.method, expected: s.biz.expected });
export const inOrder = (a: Txn, b: Txn) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.t - b.t);

export function totals(txns: Txn[]) {
  const rev = noRev(), byCat: Partial<Record<Cat, number>> = {};
  let cost = 0, costDoc = 0;
  for (const t of txns) {
    byCat[t.cat] = (byCat[t.cat] ?? 0) + t.amount;
    if (t.cat === 'sale') rev[t.group ?? 'goods'] += t.amount;
    else if (isCost(t.cat)) { cost += t.amount; if (t.doc) costDoc += t.amount; }
  }
  return { rev, revenue: rev.goods + rev.food + rev.service + rev.other, cost, costDoc, byCat };
}
export const between = (s: State, from: string, to: string) => s.txns.filter((t) => t.date >= from && t.date <= to);
export const yearTxns = (s: State, year = s.year) => between(s, `${year}-01-01`, `${year}-12-31`);

export function taxOf(s: State, txns: Txn[], year = s.year): TaxResult {
  const x = totals(txns);
  return calcTax(x.rev, x.costDoc, cfgOf(s, year));
}
export const taxUntil = (s: State, date: string) => taxOf(s, between(s, `${date.slice(0, 4)}-01-01`, date), +date.slice(0, 4));

/** Thuế lũy kế ngay sau từng giao dịch. */
export function runningTax(s: State, year = s.year) {
  const cfg = cfgOf(s, year), rev = noRev(), out = new Map<string, { after: number; delta: number }>();
  let cost = 0, prev = 0;
  for (const t of yearTxns(s, year).sort(inOrder)) {
    if (t.cat === 'sale') rev[t.group ?? 'goods'] += t.amount;
    else if (isCost(t.cat) && t.doc) cost += t.amount;
    const after = calcTax(rev, cost, cfg).total;
    out.set(t.id, { after, delta: after - prev });
    prev = after;
  }
  return out;
}

/** Những dòng hay tự ghi gần đây, để bấm một cái là điền lại. */
export function frequent(s: State, cats: Cat[], n = 4) {
  const m = new Map<string, { desc: string; count: number; last: Txn }>();
  for (const t of [...s.txns].sort(inOrder).slice(-400)) if (cats.includes(t.cat) && t.source !== 'import' && t.acc !== 'debt') {
    const k = m.get(t.desc); m.set(t.desc, { desc: t.desc, count: (k?.count ?? 0) + 1, last: t });
  }
  return [...m.values()].sort((a, b) => b.count - a.count).slice(0, n);
}

export interface Quarter {
  key: string; q: number; from: string; to: string; due: string; tax: TaxResult; owe: number; vat: number; pit: number;
  revenue: number; cost: number; state: 'filed' | 'open' | 'due' | 'late' | 'future' | 'none'; txns: Txn[];
}
export function quarters(s: State, year = s.year): Quarter[] {
  const now = today();
  let pv = 0, pp = 0;
  return [1, 2, 3, 4].map((q) => {
    const m = (q - 1) * 3 + 1;
    const from = `${year}-${String(m).padStart(2, '0')}-01`;
    const to = `${year}-${['03-31', '06-30', '09-30', '12-31'][q - 1]}`;
    const txns = between(s, from, to), x = totals(txns), tax = taxUntil(s, to);
    const vat = tax.vat - pv, pit = tax.pit - pp;
    pv = tax.vat; pp = tax.pit;
    const key = `${year}-Q${q}`, due = quarterDue(year, q);
    // Quý đã qua nhưng chưa từng ghi sổ thì không coi là trễ hạn
    const state = s.filed[key] ? 'filed' : now < from ? 'future' : now <= to ? 'open' : !txns.length && !vat && !pit ? 'none' : now <= due ? 'due' : 'late';
    return { key, q, from, to, due, tax, vat, pit, owe: vat + pit, revenue: x.revenue, cost: x.cost, state, txns };
  });
}

export function balances(s: State, until = '9999') {
  const b: Record<string, number> = Object.fromEntries(s.accounts.map((a) => [a.id, a.opening]));
  for (const t of s.txns) if (t.acc in b && t.date <= until) b[t.acc] += signed(t);
  return b;
}
export const cash = (s: State, until?: string) => Object.values(balances(s, until)).reduce((a, b) => a + b, 0);

export const monthly = (s: State, year = s.year) =>
  Array.from({ length: 12 }, (_, i) => {
    const m = `${year}-${String(i + 1).padStart(2, '0')}`;
    const x = totals(s.txns.filter((t) => t.date.startsWith(m)));
    const tax = `${m}-01` <= today() ? taxUntil(s, `${m}-31`).total : 0;
    return { m: i + 1, key: m, revenue: x.revenue, cost: x.cost, tax };
  });

export const left = (d: { amount: number; paid: number }) => d.amount - d.paid;
export const nameOf = (s: State, id?: string) => {
  const c = s.contacts.find((x) => x.id === id);
  return c ? c.nick || c.name : '';
};

/** Việc thiếu trong một kỳ, dùng cho Hồ sơ và Trang chủ. */
export function gaps(s: State, txns: Txn[]) {
  return {
    review: txns.filter((t) => !t.reviewed),
    noInvoice: txns.filter((t) => t.cat === 'sale' && !t.doc),
    noDoc: txns.filter((t) => isCost(t.cat) && !t.doc),
  };
}

/** Dự báo tiền: nhịp bán và chi của 60 ngày qua, cộng nợ đến hạn và thuế. */
export function forecast(s: State, days = 60, extra?: { amount: number; day: number; back: number }) {
  const now = today(), since = addDays(now, -59);
  const first = s.txns.reduce((a, t) => (t.date < a ? t.date : a), now);
  const span = Math.max(1, Math.min(60, daysBetween(first, now) + 1));
  let flow = 0;
  for (const t of s.txns)
    if (t.date >= since && t.date <= now && t.acc !== 'debt' && (t.cat === 'sale' || isCost(t.cat) || t.cat === 'personal')) flow += signed(t);
  const perDay = flow / span;
  const events: { day: number; amount: number; label: string }[] = [];
  const clamp = (d: string) => Math.max(1, daysBetween(now, d));
  for (const d of s.debts) if (left(d) > 0)
    events.push({ day: clamp(d.due), amount: d.kind === 'in' ? left(d) : -left(d), label: (d.kind === 'in' ? 'Thu nợ ' : 'Trả nợ ') + nameOf(s, d.contact) });
  const y = +now.slice(0, 4);
  for (const q of [...quarters(s, y - 1), ...quarters(s, y)])
    if (q.state !== 'filed' && q.state !== 'future' && q.owe > 0) events.push({ day: clamp(q.due), amount: -q.owe, label: `Thuế quý ${q.q}` });
  if (extra && extra.amount) {
    events.push({ day: extra.day, amount: -extra.amount, label: 'Nhập thêm hàng' });
    if (extra.back) events.push({ day: extra.day + 30, amount: extra.amount * (1 + extra.back), label: 'Bán hết hàng nhập thêm' });
  }
  let bal = cash(s, now);
  const pts = [{ day: 0, date: now, bal, notes: [] as string[] }];
  for (let i = 1; i <= days; i++) {
    const ev = events.filter((e) => e.day === i);
    bal += perDay + ev.reduce((a, e) => a + e.amount, 0);
    pts.push({ day: i, date: addDays(now, i), bal, notes: ev.map((e) => e.label) });
  }
  const low = pts.reduce((a, p) => (p.bal < a.bal ? p : a));
  return { pts, low, perDay, events: events.filter((e) => e.day <= days).sort((a, b) => a.day - b.day) };
}

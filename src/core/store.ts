import { useSyncExternalStore } from 'react';
import type { Biz, Debt, Method, State, Ticket, Txn } from './types';
import { CATS, left, taxUntil } from './select';
import { today, uid } from './format';
import { classify } from './classify';
import { FREE } from './tax';

const KEY = 'soquyt.v1';
export const blank = (): State => ({
  v: 1, ready: false, demo: false, year: +today().slice(0, 4), theme: 'auto', showTax: false,
  biz: { name: '', model: 'cafe', group: 'food', expected: 2e9, method: 'revenue', taxCode: '' },
  accounts: [], contacts: [], txns: [], debts: [], tickets: [], filed: {},
});
const load = (): State => {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? ''); if (s?.v === 1) return { ...blank(), ...s }; } catch { /* lần đầu */ }
  return blank();
};
let state: State = typeof localStorage === 'undefined' ? blank() : load();
const subs = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
export let saveFailed = false;
const save = () => {
  clearTimeout(timer); timer = undefined;
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; } catch { saveFailed = true; }
};
if (typeof window !== 'undefined') window.addEventListener('pagehide', () => timer && save());

export const get = () => state;
export function set(p: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof p === 'function' ? p(state) : p) };
  subs.forEach((f) => f());
  if (typeof localStorage !== 'undefined') { clearTimeout(timer); timer = setTimeout(save, 250); }
}
export const useStore = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), get);

/** Chạy một thay đổi và trả về hàm hoàn tác. */
export function undoable(fn: () => void) { const prev = state; fn(); return () => set(prev); }

/* ---------- Danh bạ ---------- */
export function contactId(name: string): string | undefined {
  const n = name.trim(); if (!n) return undefined;
  const k = n.toLowerCase();
  const c = state.contacts.find((x) => x.name.toLowerCase() === k || x.nick?.toLowerCase() === k);
  if (c) return c.id;
  const id = uid(); set((s) => ({ contacts: [...s.contacts, { id, name: n }] })); return id;
}
export const setNick = (id: string, nick: string) =>
  set((s) => ({ contacts: s.contacts.map((c) => (c.id === id ? { ...c, nick: nick.trim() || undefined } : c)) }));

/* ---------- Giao dịch ---------- */
export type NewTxn = Pick<Txn, 'cat' | 'amount' | 'desc' | 'acc'> & Partial<Txn> & { due?: string };
export function addTxn({ due, ...n }: NewTxn) {
  const t: Txn = { id: uid(), t: Date.now(), date: today(), doc: false, reviewed: true, source: 'manual', ...n };
  if (t.cat === 'sale') t.group ??= state.biz.group;
  const debts = [...state.debts];
  if (t.acc === 'debt')
    debts.push({ id: uid(), kind: CATS[t.cat].dir > 0 ? 'in' : 'out', contact: t.contact ?? '', amount: t.amount, paid: 0, date: t.date, due: due ?? t.date, note: t.desc, txn: t.id });
  set({ txns: [...state.txns, t], debts });
  return t;
}
export function updateTxn(id: string, p: Partial<Txn>) {
  set((s) => ({
    txns: s.txns.map((t) => {
      if (t.id !== id) return t;
      const n = { ...t, ...p };
      if (n.cat === 'sale') n.group ??= s.biz.group; else delete n.group;
      return n;
    }),
    debts: s.debts.map((d) => (d.txn === id && p.amount ? { ...d, amount: Math.max(p.amount, d.paid) } : d)),
  }));
}
export const removeTxn = (id: string) => undoable(() => set((s) => {
  const t = s.txns.find((x) => x.id === id);
  const own = s.debts.find((d) => d.txn === id);
  return {
    // Xóa đơn bán chịu thì xóa luôn khoản nợ và các lần trả của nó
    txns: s.txns.filter((x) => x.id !== id && !(own && x.debt === own.id)),
    debts: s.debts.filter((d) => d !== own).map((d) => (t?.debt === d.id ? { ...d, paid: Math.max(0, d.paid - t.amount) } : d)),
    filed: t?.cat === 'tax' ? Object.fromEntries(Object.entries(s.filed).filter(([, v]) => v !== t.id)) : s.filed,
  };
}));

/* ---------- Công nợ ---------- */
export const payDebt = (d: Debt, amount: number, acc: string) => undoable(() => {
  const a = Math.min(amount, left(d));
  addTxn({ cat: d.kind === 'in' ? 'debt_in' : 'debt_out', amount: a, desc: `${d.kind === 'in' ? 'Thu nợ' : 'Trả nợ'}: ${d.note}`, acc, contact: d.contact, debt: d.id, doc: true });
  set((s) => ({ debts: s.debts.map((x) => (x.id === d.id ? { ...x, paid: x.paid + a } : x)) }));
});

/* ---------- Thuế ---------- */
export const markFiled = (key: string, owe: number, acc: string) => undoable(() => {
  // Số 0 vẫn đánh dấu đã nộp hồ sơ, nhưng không tạo khoản chi
  const t = owe > 0 ? addTxn({ cat: 'tax', amount: owe, desc: `Nộp thuế ${key.slice(5).replace('Q', 'quý ')}/${key.slice(0, 4)}`, acc, doc: true }) : null;
  set((s) => ({ filed: { ...s.filed, [key]: t?.id ?? 'zero' } }));
});
export const setMethod = (method: Method) => set((s) => ({ biz: { ...s.biz, method } }));
export const setBiz = (p: Partial<Biz>) => set((s) => ({ biz: { ...s.biz, ...p } }));

/* ---------- Ngân hàng (giả lập) ---------- */
const FEED: [string, 1 | -1, number][] = [
  ['MBVCB.4821 TRAN THI HOA thanh toan tien hang', 1, 1.1], ['NGUYEN QUOC BAO CK don hang chieu nay', 1, 0.7],
  ['EVN HCMC thu tien dien ky nay', -1, 1.6], ['TT DON NHAP HANG NCC MINH PHAT', -1, 4.2],
  ['LE HOANG YEN chuyen tien', 1, 0.5], ['GHTK phi giao hang tuan nay', -1, 0.6], ['PHAM GIA HUY coc don cuoi tuan', 1, 1.8],
  ['CTY SAO MAI CK thanh toan', 1, 2.4], ['VIETTEL thu cuoc internet', -1, 0.4], ['VO MINH THU QR 8812', 1, 0.3],
];
let feedAt = Math.floor(Math.random() * FEED.length);
export function syncBank(): Txn[] {
  const acc = state.accounts.find((a) => a.kind === 'bank'); if (!acc) return [];
  const unit = Math.max(120_000, state.biz.expected / 365 / 5), n = 2 + Math.floor(Math.random() * 2), out: Txn[] = [];
  for (let i = 0; i < n; i++) {
    const [desc, dir, k] = FEED[feedAt++ % FEED.length], { cat, sure } = classify(desc, dir);
    out.push(addTxn({ cat, amount: Math.round((unit * k * (0.7 + Math.random() * 0.6)) / 1000) * 1000, desc, acc: acc.id, source: 'bank', reviewed: false, doc: sure && cat === 'utility' }));
  }
  return out;
}

/* ---------- Dịch vụ (giả lập nhân viên trực) ---------- */
export const askInvoice = (t: Txn, title: string) => {
  if (state.tickets.some((k) => k.txn === t.id && k.status !== 'done')) return;
  set((s) => ({ tickets: [{ id: uid(), kind: 'invoice', at: Date.now(), status: 'new', title, amount: t.amount, txn: t.id }, ...s.tickets] }));
};
export const askPayment = (p: Pick<Ticket, 'title' | 'amount' | 'payee' | 'cat' | 'acc'>) =>
  set((s) => ({ tickets: [{ id: uid(), kind: 'payment', at: Date.now(), status: 'new', ...p }, ...s.tickets] }));
export const cancelTicket = (id: string) => undoable(() => set((s) => ({ tickets: s.tickets.filter((t) => t.id !== id) })));
export const approve = (id: string) => undoable(() => {
  const k = state.tickets.find((x) => x.id === id); if (!k || k.status !== 'approve') return;
  addTxn({ cat: k.cat ?? 'cogs', amount: k.amount, desc: k.title, acc: k.acc ?? state.accounts[0].id, contact: contactId(k.payee?.name ?? ''), doc: false });
  set((s) => ({ tickets: s.tickets.map((x) => (x.id === id ? { ...x, status: 'done', at: Date.now() } : x)) }));
});
/** Đẩy các yêu cầu qua từng bước như có nhân viên xử lý. Gọi mỗi giây. */
export function tick(now = Date.now()) {
  const done: Ticket[] = []; let hit = false;
  const tickets = state.tickets.map((k): Ticket => {
    const age = now - k.at;
    if (k.status === 'new' && age > 2500) { hit = true; return { ...k, status: 'doing', at: now, staff: 1 + (k.amount % 10) }; }
    if (k.status === 'doing' && age > 5000) {
      hit = true;
      const n: Ticket = { ...k, at: now, status: k.kind === 'invoice' ? 'done' : 'approve', no: k.kind === 'invoice' ? 'MAU-' + String(1000 + (now % 9000)) : undefined };
      done.push(n); return n;
    }
    return k;
  });
  if (!hit) return done;
  const ok = new Set(done.filter((k) => k.kind === 'invoice').map((k) => k.txn));
  set((s) => ({ tickets, txns: ok.size ? s.txns.map((t) => (ok.has(t.id) ? { ...t, doc: true } : t)) : s.txns }));
  return done;
}

export function startFresh(biz: Biz) {
  set({ ...blank(), theme: state.theme, ready: true, biz: { ...biz, method: biz.expected > 3e9 ? 'income' : 'revenue' }, accounts: [
    { id: 'cash', name: 'Tiền mặt', kind: 'cash', opening: 0 }, { id: 'bank', name: 'Tài khoản ngân hàng', kind: 'bank', opening: 0 }] });
}
export const reset = () => { set({ ...blank(), theme: state.theme }); save(); };
export const isLiable = (s: State) => Math.max(s.biz.expected, taxUntil(s, today()).revenue) > FREE;

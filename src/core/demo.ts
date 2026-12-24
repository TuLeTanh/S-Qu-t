import type { Biz, Contact, Debt, State, Ticket, Txn } from './types';
import { blank } from './store';
import { modelOf } from './models';
import { CATS, quarters } from './select';
import { addDays, daysBetween, parseIso, today } from './format';
import { CHOICE_MAX, FREE } from './tax';

const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const round = (n: number) => Math.max(1000, Math.round(n / 1000) * 1000);
const SEASON = [1.08, 0.86, 0.95, 0.98, 1.0, 1.03, 1.04, 0.97, 0.96, 1.0, 1.04, 1.12];
const PEOPLE: [string, string?][] = [
  ['Trần Thị Hoa', 'Chị Hoa áo hồng'], ['Công ty Sao Mai', 'Sao Mai tầng 6'], ['Nguyễn Quốc Bảo', 'Bảo đầu hẻm'],
  ['Lê Hoàng Yến'], ['Phạm Gia Huy', 'Huy đi con Vespa'], ['Đại lý Minh Phát', 'Anh Phát giao thứ tư'], ['Nhà cung cấp An Khang'],
];

/** Sinh sổ một năm cho một mô hình. Mọi tên và số đều là dữ liệu mẫu. */
export function makeDemo(biz: Biz, theme: State['theme'] = 'auto'): State {
  const now = today(), y = +now.slice(0, 4), year = +now.slice(5, 7) >= 3 ? y : y - 1;
  const m = modelOf(biz.model), r = rng([...biz.model].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) + Math.round(biz.expected / 1e6));
  const liable = biz.expected > FREE, base = biz.expected / 365;
  const contacts: Contact[] = PEOPLE.map(([name, nick], i) => ({ id: 'c' + i, name, nick }));
  const txns: Txn[] = [], debts: Debt[] = [];
  let k = 0, till = 0;
  const add = (p: Partial<Txn> & Pick<Txn, 'date' | 'cat' | 'amount' | 'desc' | 'acc'>) => {
    const t: Txn = { id: 'd' + k, t: k++, doc: true, reviewed: true, source: 'manual', ...p, amount: round(p.amount) };
    if (t.date <= now) { txns.push(t); if (t.acc === 'cash') till += CATS[t.cat].dir * t.amount; }
    return t;
  };
  const cost = 1 - m.margin;
  let week = 0;
  for (let d = `${year}-01-01`; d <= now; d = addDays(d, 1)) {
    const dt = parseIso(d), mon = dt.getMonth(), dom = dt.getDate(), dow = dt.getDay();
    const month = base * 30.4 * SEASON[mon];
    const day = base * SEASON[mon] * (dow === 0 || dow === 6 ? 1.22 : 0.91) * (0.82 + r() * 0.36);
    const a = 0.35 + r() * 0.15, b = 0.25 + r() * 0.1, recent = daysBetween(d, now);
    const inv = (p: number) => !liable || recent > 95 || r() > p;
    add({ date: d, cat: 'sale', amount: day * a, desc: 'Bán tại quầy, tiền mặt', acc: 'cash', group: biz.group, doc: inv(0.03) });
    add({ date: d, cat: 'sale', amount: day * b, desc: m.items[Math.floor(r() * m.items.length)], acc: 'bank', group: biz.group, source: 'bank', doc: inv(0.03) });
    add({ date: d, cat: 'sale', amount: day * (1 - a - b), desc: m.items[Math.floor(r() * m.items.length)], acc: 'bank', group: biz.group, source: 'bank', doc: inv(0.02), contact: r() > 0.7 ? 'c' + Math.floor(r() * 5) : undefined });
    week += day;
    if (dow === 1 && till > base * 5) {
      const move = till - base * (dom < 15 ? 5 : 3);
      add({ date: d, cat: 'move_out', amount: move, desc: 'Nộp tiền mặt vào ngân hàng', acc: 'cash' });
      add({ date: d, cat: 'move_in', amount: move, desc: 'Nộp tiền mặt vào ngân hàng', acc: 'bank', source: 'bank' });
    }
    if (dow === 3) { add({ date: d, cat: 'cogs', amount: week * cost * 0.68, desc: `Nhập hàng: ${m.supply}`, acc: 'bank', contact: r() > 0.5 ? 'c5' : 'c6', source: 'bank', doc: r() > 0.1 }); week = 0; }
    if (dow === 5) add({ date: d, cat: 'transport', amount: base * 7 * cost * 0.035, desc: 'Giao hàng, xăng xe', acc: 'cash', doc: r() > 0.45 });
    if (dom === 1) add({ date: d, cat: 'rent', amount: base * 30.4 * cost * 0.085, desc: 'Tiền mặt bằng', acc: 'bank', source: 'bank' });
    if (dom === 5) add({ date: d, cat: 'wage', amount: base * 30.4 * cost * 0.165, desc: 'Lương nhân viên', acc: 'bank', source: 'bank' });
    if (dom === 10) add({ date: d, cat: 'utility', amount: month * cost * 0.032, desc: 'Tiền điện, nước, mạng', acc: 'bank', source: 'bank' });
    if (dom === 15) add({ date: d, cat: 'personal', amount: month * m.margin * 0.62, desc: 'Rút tiêu gia đình', acc: 'cash' });
    if (dom === 20) add({ date: d, cat: 'other_cost', amount: month * cost * 0.012, desc: 'Vật dụng lặt vặt', acc: 'cash', doc: r() > 0.6 });
  }
  const owe = (i: number, kind: 'in' | 'out', contact: string, days: number, due: number, size: number, paid: number, note: string) => {
    const amount = round(base * size), date = addDays(now, -days), p = paid ? round(amount * paid) : 0, id = 'n' + i;
    const t = add({ date, cat: kind === 'in' ? 'sale' : 'cogs', amount, desc: note, acc: 'debt', contact, group: kind === 'in' ? biz.group : undefined });
    debts.push({ id, kind, contact, amount, paid: p, date, due: addDays(now, due), note, txn: t.id });
    if (p) add({ date: addDays(date, 9), cat: kind === 'in' ? 'debt_in' : 'debt_out', amount: p, desc: `${kind === 'in' ? 'Thu nợ' : 'Trả nợ'}: ${note}`, acc: 'bank', contact, debt: id });
  };
  const it = (i: number) => m.items[i % m.items.length];
  owe(1, 'in', 'c1', 38, -8, 2.6, 0.4, `${it(2)}, đơn tháng trước`);
  owe(2, 'in', 'c0', 12, 3, 0.7, 0, it(0));
  owe(4, 'out', 'c5', 16, 6, 3.1, 0.3, `Nhập hàng gối đầu: ${m.supply}`);
  if (m.credit) { owe(3, 'in', 'c4', 20, 11, 1.4, 0, it(1)); owe(5, 'in', 'c2', 51, -21, 0.5, 0, it(0)); owe(6, 'out', 'c6', 9, 21, 1.8, 0, 'Nhập thêm cuối kỳ'); }

  const tickets: Ticket[] = [
    { id: 'k1', kind: 'payment', at: Date.now(), status: 'approve', title: 'Trả tiền vật tư đợt mới', amount: round(base * 1.3), staff: 4, cat: 'cogs', acc: 'bank', payee: { name: 'Nhà cung cấp An Khang', bank: 'ACB', number: '0000000002' } },
    { id: 'k2', kind: 'invoice', at: Date.now() - 36e5, status: 'done', title: 'Công ty Sao Mai', amount: round(base * 0.8), staff: 7, no: 'MAU-2048' },
  ];
  const s: State = {
    ...blank(), ready: true, demo: true, year, theme,
    biz: { ...biz, method: biz.expected > CHOICE_MAX ? 'income' : biz.method, taxCode: '0000000000' },
    accounts: [
      { id: 'cash', name: 'Tiền mặt', kind: 'cash', opening: round(base * 4) },
      { id: 'bank', name: 'Vietcombank', kind: 'bank', bank: 'Vietcombank', number: '0000000000', opening: round(base * 24) },
    ],
    contacts, txns, debts, tickets,
  };
  // Ba giao dịch bank mới nhất để trong hàng chờ xem lại
  txns.filter((t) => t.source === 'bank' && t.cat === 'sale').slice(-3).forEach((t) => (t.reviewed = false));
  // Các quý đã qua hạn coi như đã nộp đúng số
  for (const q of quarters(s)) if (q.due < now) {
    if (q.owe > 0) { const t = add({ date: addDays(q.due, -4), cat: 'tax', amount: q.owe, desc: `Nộp thuế quý ${q.q}/${year}`, acc: 'bank' }); t.amount = q.owe; s.filed[q.key] = t.id; }
    else s.filed[q.key] = 'zero';
  }
  return s;
}

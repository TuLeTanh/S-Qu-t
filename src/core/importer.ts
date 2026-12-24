import type { Cat } from './types';
import { addTxn, contactId, get, payDebt, undoable } from './store';
import { classify } from './classify';
import { addDays, iso, strip } from './format';

export interface Row { date: string; amount: number; desc: string; contact: string; paid?: number; code?: string; cat: Cat; sure: boolean; dup: boolean }
export interface Parsed { kind: 'KiotViet, app bán hàng' | 'Sao kê ngân hàng'; rows: Row[]; bad: number; map: Record<string, string> }

export function parseCsv(text: string): string[][] {
  text = text.replace(/^\uFEFF/, '');
  const head = text.slice(0, text.indexOf('\n') + 1 || undefined);
  const sep = [';', '\t', ','].reduce((a, b) => (head.split(b).length > head.split(a).length ? b : a));
  const out: string[][] = []; let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); out.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell.replace(/\r$/, '')); out.push(row); }
  return out.filter((r) => r.some((x) => x.trim()));
}
export function toNumber(v: unknown): number {
  if (typeof v === 'number') return v;
  let s = String(v ?? '').replace(/[^\d.,()\-−]/g, ''); if (!s) return NaN;
  const neg = /^[-−(]/.test(s); s = s.replace(/[()\-−]/g, '');
  // Dấu phân cách cuối cùng chỉ là phần lẻ nếu theo sau nó có 1 hoặc 2 chữ số
  const mm = s.match(/^(.*)[.,](\d{1,2})$/);
  const n = mm ? +(mm[1].replace(/[.,]/g, '') + '.' + mm[2]) : +s.replace(/[.,]/g, '');
  return neg ? -n : n;
}
export function toDate(v: unknown): string {
  if (v instanceof Date) return isNaN(+v) ? '' : v.toISOString().slice(0, 10); // ExcelJS trả giờ UTC
  if (typeof v === 'number' && v > 20000 && v < 80000) return iso(new Date(1899, 11, 30 + Math.floor(v)));
  const s = String(v ?? '');
  let y = 0, mo = 0, d = 0, x = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (x) [y, mo, d] = [+x[1], +x[2], +x[3]];
  else if ((x = s.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/))) [d, mo, y] = [+x[1], +x[2], +x[3]];
  const dt = new Date(y, mo - 1, d);
  return y && dt.getMonth() === mo - 1 && dt.getDate() === d ? iso(dt) : '';
}
const COLS: Record<string, RegExp> = {
  date: /^(ngay|thoi gian|date|tg )/, credit: /(ghi co|so tien co|tien vao|phat sinh co|credit)/, debit: /(ghi no|so tien no|tien ra|phat sinh no|debit)/,
  paid: /(khach da tra|da thanh toan|khach tra)/, amount: /(khach can tra|tong tien|so tien|thanh tien|doanh thu|amount)/,
  contact: /(ten khach|khach hang|nguoi mua|doi tac)/, desc: /(noi dung|dien giai|mo ta|ten hang|ghi chu|description)/, code: /(ma hoa don|ma don|so but toan|ma gd|ma giao dich)/,
};
export function parseRows(raw: unknown[][]): Parsed {
  let hi = -1, map: Record<string, number> = {};
  for (let i = 0; i < Math.min(raw.length, 25) && hi < 0; i++) {
    const m: Record<string, number> = {};
    raw[i].forEach((c, j) => { const h = strip(String(c ?? '')).toLowerCase().trim(); for (const k in COLS) if (!(k in m) && COLS[k].test(h)) { m[k] = j; break; } });
    if ('date' in m && ('amount' in m || 'credit' in m || 'debit' in m)) { hi = i; map = m; }
  }
  if (hi < 0) throw new Error('Không tìm thấy cột ngày và cột số tiền. File cần có một dòng tiêu đề, ví dụ "Thời gian", "Tổng tiền hàng".');
  const bank = 'credit' in map || 'debit' in map, rows: Row[] = []; let bad = 0;
  const cell = (r: unknown[], k: string) => (k in map ? r[map[k]] : undefined);
  const have = new Set(get().txns.map((t) => `${t.date}|${t.amount}|${t.desc}`));
  for (const r of raw.slice(hi + 1)) {
    const date = toDate(cell(r, 'date'));
    const n = bank ? (Math.abs(toNumber(cell(r, 'credit'))) || 0) - (Math.abs(toNumber(cell(r, 'debit'))) || 0) : toNumber(cell(r, 'amount'));
    if (!date || !n) { bad++; continue; }
    const code = String(cell(r, 'code') ?? '').trim(), contact = String(cell(r, 'contact') ?? '').trim();
    const text = String(cell(r, 'desc') ?? '').trim();
    const desc = [code, text || (bank ? 'Giao dịch ngân hàng' : 'Đơn bán hàng')].filter(Boolean).join(' · ');
    const { cat, sure } = bank ? classify(text, n > 0 ? 1 : -1) : n > 0 ? { cat: 'sale' as Cat, sure: true } : { cat: 'other_cost' as Cat, sure: false };
    const paid = !bank && n > 0 && 'paid' in map ? toNumber(cell(r, 'paid')) : NaN;
    const amount = Math.abs(Math.round(n)), key = `${date}|${amount}|${desc}`;
    rows.push({ date, amount, desc, code, contact: /^khach le$/.test(strip(contact).toLowerCase()) ? '' : contact, paid: isNaN(paid) ? undefined : Math.max(0, paid), cat, sure, dup: have.has(key) });
    if (code || !bank) have.add(key); // hai lần chuyển giống hệt nhau trong cùng sao kê vẫn là hai giao dịch
  }
  return { kind: bank ? 'Sao kê ngân hàng' : 'KiotViet, app bán hàng', rows, bad, map: Object.fromEntries(Object.entries(map).map(([k, j]) => [k, String(raw[hi][j])])) };
}
export async function readFile(f: File): Promise<Parsed> {
  if (/\.csv$|\.txt$/i.test(f.name)) return parseRows(parseCsv(await f.text()));
  if (!/\.xlsx$/i.test(f.name)) throw new Error('Chỉ đọc được file .xlsx hoặc .csv. Với file .xls cũ, hãy mở bằng Excel rồi lưu lại thành .xlsx.');
  const { default: X } = await import('exceljs');
  const wb = new X.Workbook(); await wb.xlsx.load(await f.arrayBuffer());
  const ws = wb.worksheets[0]; if (!ws) throw new Error('File không có bảng dữ liệu nào.');
  const raw: unknown[][] = [];
  ws.eachRow((r) => { const v: unknown[] = []; for (let i = 1; i <= ws.columnCount; i++) { const c = r.getCell(i); v.push(c.value instanceof Date || typeof c.value === 'number' ? c.value : c.text); } raw.push(v); });
  return parseRows(raw);
}
export const commit = (p: Parsed) => undoable(() => {
  const bank = p.kind === 'Sao kê ngân hàng', s = get();
  const acc = (s.accounts.find((a) => a.kind === (bank ? 'bank' : 'cash')) ?? s.accounts[0]).id;
  p.rows.filter((r) => !r.dup).forEach((r, i) => {
    const contact = contactId(r.contact), owes = r.cat === 'sale' && r.paid !== undefined && r.paid < r.amount && contact;
    const t = addTxn({ date: r.date, t: Date.now() + i, cat: r.cat, amount: r.amount, desc: r.desc, contact, acc: owes ? 'debt' : acc, due: addDays(r.date, 30), source: 'import', reviewed: r.sure });
    if (owes && r.paid) payDebtOn(t.id, r.paid, acc, r.date);
  });
});
function payDebtOn(txn: string, amount: number, acc: string, date: string) {
  const d = get().debts.find((x) => x.txn === txn); if (!d) return;
  payDebt(d, amount, acc);
  const last = get().txns.at(-1)!; last.date = date;
}
export const SAMPLE_KIOT = `\uFEFFMã hóa đơn,Thời gian,Tên khách hàng,Tổng tiền hàng,Khách đã trả,Ghi chú
HD000101,02/12/2026 08:15,Khách lẻ,185.000,185.000,Bán tại quầy
HD000102,02/12/2026 10:40,Trần Thị Hoa,640.000,640.000,Đơn giao hàng
HD000103,03/12/2026 14:05,Công ty Bình Minh,3.200.000,1.200.000,"Đơn văn phòng, trả sau"
HD000104,04/12/2026 19:22,Khách lẻ,275.000,275.000,Bán tại quầy
`;
export const SAMPLE_BANK = `\uFEFFNgày giao dịch;Số bút toán;Nội dung;Ghi nợ;Ghi có
05/12/2026;FT2601;NGUYEN VAN AN thanh toan tien hang;;850.000
05/12/2026;FT2602;EVN HCMC thu tien dien thang 11;1.420.000;
06/12/2026;FT2603;TT DON NHAP HANG NCC AN KHANG;6.300.000;
07/12/2026;FT2604;LE THI BE chuyen tien;;500.000
`;

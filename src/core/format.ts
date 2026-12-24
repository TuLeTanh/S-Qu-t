export const nf = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const vnd = (n: number) => (n < 0 ? '−' : '') + nf(Math.abs(n)) + 'đ';
const dec = (n: number, d: number) => (d ? n.toFixed(d).replace(/\.?0+$/, '') : n.toFixed(0)).replace('.', ',');
/** Rút gọn: 1,25 tỷ · 340 tr · 25k */
export const short = (n: number): string => {
  const s = n < 0 ? '−' : '', a = Math.abs(n);
  if (a >= 999.5e6) return s + dec(a / 1e9, 2) + ' tỷ';
  if (a >= 1e6) return s + dec(a / 1e6, a < 1e8 ? 1 : 0) + ' tr';
  if (a >= 1e3) return s + dec(a / 1e3, 0) + 'k';
  return s + nf(a) + 'đ';
};
export const pct = (x: number) => dec(x * 100, 1) + '%';
export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => iso(new Date());
export const parseIso = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s: string, n: number) => { const d = parseIso(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a: string, b: string) => Math.round((parseIso(b).getTime() - parseIso(a).getTime()) / 864e5);
export const dm = (s: string) => s.slice(8) + '/' + s.slice(5, 7);
export const dmy = (s: string) => dm(s) + '/' + s.slice(0, 4);
export const dayLabel = (s: string) => {
  const n = daysBetween(s, today());
  if (n === 0) return 'Hôm nay';
  if (n === 1) return 'Hôm qua';
  const w = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'][parseIso(s).getDay()];
  return `${w}, ${dm(s)}`;
};
export const strip = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

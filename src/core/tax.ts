/**
 * Luật thuế hộ kinh doanh. ĐÂY LÀ NƠI DUY NHẤT chứa tỷ lệ và mốc.
 * Nguồn và mức chắc chắn của từng con số: docs/02-PRD.md mục 4.
 */
import type { Group, Method } from './types';

export const GROUPS: Record<Group, { label: string; vat: number; pit: number }> = {
  goods: { label: 'Bán hàng hóa', vat: 0.01, pit: 0.005 },
  food: { label: 'Ăn uống, sản xuất, vận tải', vat: 0.03, pit: 0.015 },
  service: { label: 'Dịch vụ', vat: 0.05, pit: 0.02 },
  other: { label: 'Ngành khác', vat: 0.02, pit: 0.01 },
};
export const GROUP_KEYS = Object.keys(GROUPS) as Group[];
export const FREE = 1e9;            // mốc không phải nộp
export const CHOICE_MAX = 3e9;      // trên mốc này phải tính theo lợi nhuận
export const MONTHLY = 50e9;        // trên mốc này khai theo tháng
export const CUT_MAX = 10e9;        // được giảm 30% TNCN khi không vượt
export const CUT = 0.3;
const CUT_YEARS = [2026, 2027];
const KEEP_METHOD_YEARS = [2026];   // năm chuyển tiếp: vượt 3 tỷ vẫn giữ cách tính đã chọn

export type Rev = Record<Group, number>;
export const noRev = (): Rev => ({ goods: 0, food: 0, service: 0, other: 0 });
export const sumRev = (r: Rev) => r.goods + r.food + r.service + r.other;

export interface TaxCfg { year: number; method: Method; expected: number }
export interface TaxResult {
  revenue: number; liable: boolean; method: Method; forced: boolean;
  vat: number; pitBase: number; pitRate: number; pitGross: number; cut: number; pit: number; total: number;
}

export const incomeRate = (scale: number) => (scale <= CHOICE_MAX ? 0.15 : scale <= MONTHLY ? 0.17 : 0.2);

export function methodAllowed(revenue: number, c: TaxCfg) {
  if (c.expected > CHOICE_MAX) return false;
  return revenue <= CHOICE_MAX || KEEP_METHOD_YEARS.includes(c.year);
}

/** Thuế lũy kế từ đầu năm, từ tổng doanh thu theo ngành và tổng chi phí được trừ. */
export function calcTax(rev: Rev, cost: number, c: TaxCfg): TaxResult {
  const revenue = sumRev(rev);
  const scale = Math.max(revenue, c.expected);
  const liable = scale > FREE;
  const forced = c.method === 'revenue' && !methodAllowed(revenue, c);
  const method: Method = forced ? 'income' : c.method;
  const zero = { revenue, liable, method, forced, vat: 0, pitBase: 0, pitRate: 0, pitGross: 0, cut: 0, pit: 0, total: 0 };
  if (!liable) return zero;

  const vat = Math.round(GROUP_KEYS.reduce((s, g) => s + rev[g] * GROUPS[g].vat, 0));
  let pitBase = 0, pitGross = 0;
  if (method === 'revenue') {
    // Trừ 1 tỷ vào ngành có tỷ lệ TNCN cao trước, có lợi nhất cho hộ
    let left = FREE;
    for (const g of [...GROUP_KEYS].sort((a, b) => GROUPS[b].pit - GROUPS[a].pit)) {
      const off = Math.min(left, rev[g]);
      left -= off;
      pitBase += rev[g] - off;
      pitGross += (rev[g] - off) * GROUPS[g].pit;
    }
  } else {
    pitBase = Math.max(0, revenue - cost);
    pitGross = pitBase * incomeRate(scale);
  }
  pitGross = Math.round(pitGross);
  const cut = CUT_YEARS.includes(c.year) && scale <= CUT_MAX ? Math.round(pitGross * CUT) : 0;
  const pit = pitGross - cut;
  return { ...zero, vat, pitBase, pitRate: pitBase ? pitGross / pitBase : 0, pitGross, cut, pit, total: vat + pit };
}

export const nextMark = (revenue: number) => [FREE, CHOICE_MAX, CUT_MAX, MONTHLY].find((m) => revenue < m) ?? 100e9;

/** Hạn nộp hồ sơ quý: ngày cuối của tháng đầu quý sau. */
export const quarterDue = (year: number, q: number) =>
  q === 4 ? `${year + 1}-01-31` : `${year}-${['04-30', '07-31', '10-31'][q - 1]}`;

export function booksFor(liable: boolean, method: Method) {
  if (!liable) return ['S1a'];
  return method === 'revenue' ? ['S2a'] : ['S2b', 'S2c', 'S2d', 'S2e'];
}

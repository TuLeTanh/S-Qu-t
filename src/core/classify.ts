import type { Cat } from './types';
import { strip } from './format';
/** Gợi ý nhóm từ nội dung giao dịch. sure=false thì đưa vào hàng chờ xem lại. */
const RULES: [RegExp, Cat][] = [
  [/nop thue|kho bac|thue gtgt|thue tncn/, 'tax'],
  [/\bluong\b|tien cong|thuong nv/, 'wage'],
  [/mat bang|thue nha|thue cua hang/, 'rent'],
  [/\bevn\b|tien dien|dien luc|tien nuoc|cap nuoc|internet|fpt|viettel/, 'utility'],
  [/van chuyen|\bship\b|giao hang|sua chua|xang|ghtk|ghn/, 'transport'],
  [/nhap hang|nguyen lieu|mua hang|dai ly|nha cung cap|\bncc\b|tt don nhap/, 'cogs'],
  [/tra goc|tat toan/, 'loan_out'],
  [/rut tien|tieu rieng|ca nhan/, 'personal'],
];
const IN: [RegExp, Cat][] = [
  [/tra no|thanh toan cong no|tt cong no/, 'debt_in'],
  [/giai ngan|\bvay\b|gop von/, 'loan_in'],
  [/lai tien gui|hoan tien|chuyen noi bo/, 'other_in'],
  [/mua|don hang|thanh toan|tien hang|\btt\b|\bck\b|coc/, 'sale'],
];
export function classify(desc: string, dir: 1 | -1): { cat: Cat; sure: boolean } {
  const d = strip(desc).toLowerCase();
  for (const [re, cat] of dir > 0 ? IN : RULES) if (re.test(d)) return { cat, sure: true };
  return { cat: dir > 0 ? 'sale' : 'other_cost', sure: false };
}

export type Group = 'goods' | 'food' | 'service' | 'other';
export type Method = 'revenue' | 'income';
export type Cat =
  | 'sale' | 'loan_in' | 'debt_in' | 'move_in' | 'other_in'
  | 'cogs' | 'wage' | 'rent' | 'utility' | 'transport' | 'other_cost'
  | 'debt_out' | 'move_out' | 'tax' | 'personal' | 'loan_out';

export interface Txn {
  id: string;
  t: number;            // thứ tự ghi trong ngày
  date: string;         // YYYY-MM-DD
  cat: Cat;
  amount: number;       // luôn dương, chiều tiền suy ra từ cat
  desc: string;
  acc: string;          // id tài khoản, hoặc 'debt' khi bán/mua chịu
  group?: Group;        // chỉ với doanh thu
  contact?: string;
  doc: boolean;         // có hóa đơn hoặc chứng từ
  reviewed: boolean;    // người dùng đã xem phân loại
  source: 'manual' | 'bank' | 'import';
  files?: string[];
  debt?: string;         // khoản nợ được trả bởi giao dịch này
}
export interface Account { id: string; name: string; kind: 'cash' | 'bank'; bank?: string; number?: string; opening: number }
export interface Contact { id: string; name: string; nick?: string }
export interface Debt { id: string; kind: 'in' | 'out'; contact: string; amount: number; paid: number; date: string; due: string; note: string; txn?: string }
export interface Ticket {
  id: string; kind: 'invoice' | 'payment'; at: number; status: 'new' | 'doing' | 'approve' | 'done';
  title: string; amount: number; txn?: string; staff?: number; no?: string;
  payee?: { name: string; bank: string; number: string }; cat?: Cat; acc?: string;
}
export interface Biz { name: string; model: string; group: Group; expected: number; method: Method; taxCode: string }
export interface State {
  v: 1; ready: boolean; demo: boolean; year: number; theme: 'auto' | 'light' | 'dark'; showTax: boolean;
  biz: Biz; accounts: Account[]; contacts: Contact[]; txns: Txn[]; debts: Debt[]; tickets: Ticket[];
  filed: Record<string, string>;
}

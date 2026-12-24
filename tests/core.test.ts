import { beforeEach, describe, expect, it } from 'vitest';
import { calcTax, noRev, quarterDue } from '../src/core/tax';
import { makeDemo } from '../src/core/demo';
import { MODELS } from '../src/core/models';
import * as S from '../src/core/store';
import { balances, cash, forecast, quarters, runningTax, taxOf, totals, yearTxns } from '../src/core/select';
import { parseCsv, parseRows, commit, SAMPLE_BANK, SAMPLE_KIOT, toDate, toNumber } from '../src/core/importer';
import { crc16, vietQR } from '../src/core/vietqr';
import { quarterPack, yearWorkbook } from '../src/core/excel';
import { short, today } from '../src/core/format';
import { classify } from '../src/core/classify';

const rev = (p: object) => ({ ...noRev(), ...p });
const cfg = (method: 'revenue' | 'income', expected: number, year = 2026) => ({ method, expected, year });
const biz = (id = 'cafe', expected?: number) => { const m = MODELS.find((x) => x.id === id)!; return { name: 'Thử', model: id, group: m.group, expected: expected ?? m.rev, method: 'revenue' as const, taxCode: '' }; };

describe('Thuế, đối chiếu số tính tay', () => {
  it('đúng 1 tỷ thì không nộp', () => expect(calcTax(rev({ goods: 1e9 }), 0, cfg('revenue', 9e8)).total).toBe(0));
  it('bán hàng 2 tỷ: GTGT 20tr, TNCN 5tr giảm còn 3,5tr', () => {
    const t = calcTax(rev({ goods: 2e9 }), 0, cfg('revenue', 2e9));
    expect([t.vat, t.pitGross, t.cut, t.pit]).toEqual([20e6, 5e6, 1.5e6, 3.5e6]);
  });
  it('năm 2028 không còn giảm 30%', () => expect(calcTax(rev({ goods: 2e9 }), 0, cfg('revenue', 2e9, 2028)).pit).toBe(5e6));
  it('theo lợi nhuận 5 tỷ, chi 3,8 tỷ: 17% là 204tr, giảm còn 142,8tr', () => {
    const t = calcTax(rev({ goods: 5e9 }), 3.8e9, cfg('income', 5e9));
    expect([t.pitGross, t.pit]).toEqual([204e6, 142.8e6]);
  });
  it('trên 10 tỷ không giảm, trên 50 tỷ thuế suất 20%', () => {
    expect(calcTax(rev({ goods: 12e9 }), 11e9, cfg('income', 12e9)).cut).toBe(0);
    expect(calcTax(rev({ goods: 60e9 }), 59e9, cfg('income', 60e9)).pitGross).toBe(200e6);
  });
  it('lỗ thì TNCN bằng 0, vẫn có GTGT', () => { const t = calcTax(rev({ food: 2e9 }), 3e9, cfg('income', 2e9)); expect([t.pit, t.vat]).toEqual([0, 60e6]); });
  it('nhiều ngành: trừ 1 tỷ vào ngành tỷ lệ cao trước', () => expect(calcTax(rev({ goods: 1e9, service: 1.5e9 }), 0, cfg('revenue', 2.5e9)).pitGross).toBe(0.5e9 * 0.02 + 1e9 * 0.005));
  it('dự kiến trên 3 tỷ buộc theo lợi nhuận; 2026 vượt giữa năm được giữ; 2027 thì không', () => {
    expect(calcTax(rev({ goods: 1e9 }), 0, cfg('revenue', 4e9)).method).toBe('income');
    expect(calcTax(rev({ goods: 3.5e9 }), 0, cfg('revenue', 2e9)).method).toBe('revenue');
    expect(calcTax(rev({ goods: 3.5e9 }), 0, cfg('revenue', 2e9, 2027)).method).toBe('income');
  });
  it('hạn nộp', () => { expect(quarterDue(2026, 4)).toBe('2027-01-31'); expect(quarterDue(2026, 1)).toBe('2026-04-30'); });
});

describe('Dữ liệu mẫu, đủ 20 mô hình', () => {
  it.each(MODELS.map((m) => m.id))('%s: quý cộng lại bằng cả năm, tiền không âm, thuế chạy khớp', (id) => {
    const s = makeDemo(biz(id)), tx = yearTxns(s), t = taxOf(s, tx);
    expect(quarters(s).reduce((a, q) => a + q.owe, 0)).toBe(t.total);
    const run = [...runningTax(s).values()];
    expect(run.at(-1)!.after).toBe(t.total);
    for (const [k, v] of Object.entries(balances(s))) expect(v, `${id} ${k}`).toBeGreaterThan(0);
    expect(new Set(s.txns.map((x) => x.id)).size).toBe(s.txns.length);
    for (const d of s.debts) expect(s.txns.filter((x) => x.debt === d.id).reduce((a, x) => a + x.amount, 0)).toBe(d.paid);
    expect(forecast(s).pts).toHaveLength(61);
  });
});

describe('Ghi sổ', () => {
  beforeEach(() => S.set(makeDemo(biz())));
  const revenue = () => totals(yearTxns(S.get(), +today().slice(0, 4))).revenue;
  it('bán chịu ghi doanh thu, thu nợ chỉ thêm tiền', () => {
    const r0 = revenue(), c0 = cash(S.get());
    const t = S.addTxn({ cat: 'sale', amount: 1e6, desc: 'x', acc: 'debt', contact: 'c0' });
    expect([revenue() - r0, cash(S.get()) - c0]).toEqual([1e6, 0]);
    S.payDebt(S.get().debts.find((x) => x.txn === t.id)!, 4e5, 'cash');
    expect([revenue() - r0, cash(S.get()) - c0]).toEqual([1e6, 4e5]);
    expect(S.get().debts.find((x) => x.txn === t.id)!.paid).toBe(4e5);
    const undo = S.removeTxn(t.id);
    expect([revenue() - r0, cash(S.get()) - c0, S.get().debts.some((d) => d.txn === t.id)]).toEqual([0, 0, false]);
    undo(); expect(cash(S.get()) - c0).toBe(4e5);
  });
  it('xóa khoản nộp thuế thì quý mở lại', () => {
    const [k, id] = Object.entries(S.get().filed)[0]; S.removeTxn(id); expect(S.get().filed[k]).toBeUndefined();
  });
  it('yêu cầu hóa đơn đi hết các bước và đánh dấu đơn', () => {
    const t = S.addTxn({ cat: 'sale', amount: 1e6, desc: 'x', acc: 'cash' }); S.askInvoice(t, 'A'); S.askInvoice(t, 'A');
    expect(S.get().tickets.filter((k) => k.txn === t.id)).toHaveLength(1);
    const n = Date.now(); S.tick(n + 3000); S.tick(n + 9000);
    expect(S.get().txns.find((x) => x.id === t.id)!.doc).toBe(true);
  });
  it('lệnh tiền chỉ trừ tiền khi được duyệt, bấm hai lần không trừ đôi', () => {
    const c0 = cash(S.get()), k = S.get().tickets.find((x) => x.status === 'approve')!; S.approve(k.id); S.approve(k.id);
    expect(c0 - cash(S.get())).toBe(k.amount);
  });
});

describe('Sổ mới', () => {
  it('chưa ghi gì thì không báo trễ hạn, không ra số lỗi', () => {
    S.startFresh(biz()); const s = S.get();
    expect(quarters(s).filter((q) => q.state === 'late' || q.state === 'due')).toEqual([]);
    expect(forecast(s).pts.every((p) => p.bal === 0)).toBe(true);
  });
  it('sổ bắt đầu từ quý trước mà chưa nộp thì vẫn nhắc', () => {
    S.startFresh(biz()); S.set({ year: +today().slice(0, 4) - 1 });
    S.addTxn({ cat: 'sale', amount: 5e6, desc: 'x', acc: 'cash', date: `${+today().slice(0, 4) - 1}-05-05` });
    expect(quarters(S.get()).map((q) => q.state).slice(0, 2)).toEqual(['none', 'late']);
  });
});

describe('Nhập file', () => {
  beforeEach(() => S.startFresh(biz()));
  it('số và ngày kiểu Việt Nam', () => {
    expect(['1.250.000', '1,250,000.50', '-85.000đ', '(500)', '', '12,5'].map(toNumber)).toEqual([1250000, 1250000.5, -85000, -500, NaN, 12.5]);
    expect(['31/12/2026 08:00', '2026-02-03', '31/02/2026', ''].map(toDate)).toEqual(['2026-12-31', '2026-02-03', '', '']);
  });
  it('KiotViet: khách trả thiếu thành công nợ, nhập lại không trùng', () => {
    const p = parseRows(parseCsv(SAMPLE_KIOT)); expect(p.rows).toHaveLength(4); commit(p);
    expect(S.get().debts.map((d) => d.amount - d.paid)).toEqual([2e6]);
    expect(totals(S.get().txns).revenue).toBe(4.3e6); expect(cash(S.get())).toBe(2.3e6);
    expect(parseRows(parseCsv(SAMPLE_KIOT)).rows.every((r) => r.dup)).toBe(true);
  });
  it('sao kê: nhận chiều tiền và nhóm', () => {
    const p = parseRows(parseCsv(SAMPLE_BANK)); expect(p.rows.map((r) => r.cat)).toEqual(['sale', 'utility', 'cogs', 'sale']);
    commit(p); expect(cash(S.get())).toBe(850000 - 1420000 - 6300000 + 500000);
  });
  it('file lạ báo lỗi dễ hiểu', () => expect(() => parseRows([['a', 'b'], [1, 2]])).toThrow(/cột ngày/));
});

describe('Khác', () => {
  it('CRC và mã QR', () => { expect(crc16('123456789')).toBe('29B1'); const q = vietQR('Vietcombank', '0000000000', 150000, 'Đơn 12'); expect(q).toContain('5406150000'); expect(crc16(q.slice(0, -4))).toBe(q.slice(-4)); });
  it('phân loại', () => { expect(classify('EVN HCMC thu tien dien', -1).cat).toBe('utility'); expect(classify('LUONG THANG 12', -1).cat).toBe('wage'); expect(classify('abc', 1).sure).toBe(false); });
  it('rút gọn số', () => expect([short(1.25e9), short(3.4e8), short(25000), short(100e9), short(999.9e6)]).toEqual(['1,25 tỷ', '340 tr', '25k', '100 tỷ', '1 tỷ']));
  it('Excel và zip mở lại được, công thức khớp', async () => {
    const s = makeDemo(biz()), X = (await import('exceljs')).default, wb = new X.Workbook();
    await wb.xlsx.load((await yearWorkbook(s)).buffer as ArrayBuffer);
    expect(wb.worksheets.map((w) => w.name)).toEqual(['Tổng quan', 'Thu chi', 'Công nợ', 'Nháp tờ khai', 'S2a']);
    const { unzipSync } = await import('fflate'); const z = unzipSync(await quarterPack(s, quarters(s)[2], async () => undefined));
    expect(Object.keys(z).sort()).toEqual(['0-Muc-luc.txt', '1-So-ke-toan.xlsx', '2-Nhap-to-khai.xlsx', '3-Bang-ke-chung-tu.xlsx']);
  }, 30000);
});

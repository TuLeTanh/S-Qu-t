import type { Workbook, Worksheet } from 'exceljs';
import type { State, Txn } from './types';
import { CATS, gaps, inOrder, isCost, left, monthly, nameOf, quarters, signed, totals, yearTxns, type Quarter } from './select';
import { booksFor, GROUPS, GROUP_KEYS } from './tax';
import { dmy, nf, pct, strip, today } from './format';
import { BRAND } from './brand';

const M = '#,##0;[Red]-#,##0';
type Col = [header: string, width: number, fmt?: 'money' | 'date' | 'pct'];
const date = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const colName = (n: number) => String.fromCharCode(64 + n);

function sheet(wb: Workbook, name: string, title: string, sub: string, cols: Col[], rows: unknown[][], sums: number[] = []): Worksheet {
  const ws = wb.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 4 }], pageSetup: { orientation: cols.length > 5 ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  ws.getCell('A1').value = title; ws.getCell('A1').font = { bold: true, size: 15, color: { argb: 'FF0D3B2A' } };
  ws.getCell('A2').value = sub; ws.getCell('A2').font = { italic: true, color: { argb: 'FF66736B' } };
  cols.forEach(([h, w, f], i) => {
    const c = ws.getColumn(i + 1); c.width = w;
    if (f === 'money') c.numFmt = M; if (f === 'date') c.numFmt = 'dd/mm/yyyy'; if (f === 'pct') c.numFmt = '0.0%';
    const x = ws.getCell(4, i + 1); x.value = h; x.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0D3B2A' } }; x.alignment = { vertical: 'middle', wrapText: true };
  });
  ws.getRow(4).height = 30;
  rows.forEach((r) => ws.addRow(r));
  if (rows.length) ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4 + rows.length, column: cols.length } };
  if (sums.length && rows.length) {
    const r = ws.getRow(5 + rows.length); r.getCell(1).value = 'Tổng'; r.font = { bold: true };
    for (const i of sums) r.getCell(i).value = { formula: `SUM(${colName(i)}5:${colName(i)}${4 + rows.length})`, result: rows.reduce((a, x) => a + (Number(x[i - 1]) || 0), 0) };
    r.eachCell((c) => (c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFE3CC' } }));
  }
  return ws;
}
const accName = (s: State, id: string) => (id === 'debt' ? 'Ghi nợ' : s.accounts.find((a) => a.id === id)?.name ?? '');
const head = (s: State, extra = '') => [s.biz.name, s.biz.taxCode && `MST ${s.biz.taxCode}`, extra, s.demo && 'DỮ LIỆU MẪU'].filter(Boolean).join(' · ');

function txnSheet(wb: Workbook, s: State, txns: Txn[], name: string, label: string) {
  return sheet(wb, name, 'Sổ thu chi', head(s, label),
    [['Ngày', 12, 'date'], ['Nội dung', 42], ['Nhóm', 24], ['Khách, nhà cung cấp', 24], ['Tài khoản', 18], ['Thu', 16, 'money'], ['Chi', 16, 'money'], ['Chứng từ', 11]],
    txns.map((t) => [date(t.date), t.desc, CATS[t.cat].label, nameOf(s, t.contact), accName(s, t.acc), signed(t) > 0 ? t.amount : null, signed(t) < 0 ? t.amount : null, t.doc ? 'Có' : 'Thiếu']), [6, 7]);
}
function draftSheet(wb: Workbook, s: State, qs: Quarter[]) {
  const ws = sheet(wb, 'Nháp tờ khai', 'Bản nháp số liệu tờ khai 01/CNKD', head(s, 'Chỉ để chép số sang eTax, không phải mẫu tờ khai chính thức'),
    [['Kỳ', 14], ['Doanh thu', 18, 'money'], ['Chi phí có chứng từ', 18, 'money'], ['Thuế GTGT', 16, 'money'], ['Thuế TNCN sau giảm', 18, 'money'], ['Tổng phải nộp', 18, 'money'], ['Hạn nộp', 13, 'date'], ['Trạng thái', 14]],
    qs.map((q) => [`Quý ${q.q}/${q.key.slice(0, 4)}`, q.revenue, totals(q.txns).costDoc, q.vat, q.pit, null, date(q.due), q.state === 'filed' ? 'Đã nộp' : 'Chưa nộp']), [2, 3, 4, 5, 6]);
  qs.forEach((q, i) => (ws.getCell(5 + i, 6).value = { formula: `D${5 + i}+E${5 + i}`, result: q.owe }));
  if (qs.length) ws.getCell(5 + qs.length, 6).value = { formula: `SUM(F5:F${4 + qs.length})`, result: qs.reduce((a, q) => a + q.owe, 0) };
  const at = 7 + qs.length;
  ws.getCell(at, 1).value = 'Doanh thu theo ngành'; ws.getCell(at, 1).font = { bold: true };
  const rev = totals(qs.flatMap((q) => q.txns)).rev;
  GROUP_KEYS.filter((g) => rev[g]).forEach((g, i) => { ws.getCell(at + 1 + i, 1).value = `${GROUPS[g].label} (GTGT ${pct(GROUPS[g].vat)}, TNCN ${pct(GROUPS[g].pit)})`; ws.getCell(at + 1 + i, 2).value = rev[g]; });
}
function books(wb: Workbook, s: State, txns: Txn[], qs: Quarter[], label: string) {
  const last = qs.at(-1)!.tax, need = booksFor(last.liable, last.method), sub = (n: string) => head(s, `Mẫu số ${n}-HKD, ${label}. Dựng theo mô tả TT 152/2025`);
  const sales = txns.filter((t) => t.cat === 'sale'), no = (t: Txn) => 'CT' + t.id.slice(-5).toUpperCase();
  for (const b of need) {
    if (b === 'S1a') sheet(wb, b, 'Sổ doanh thu bán hàng hóa, dịch vụ', sub(b), [['Ngày ghi sổ', 13, 'date'], ['Diễn giải', 50], ['Số tiền', 18, 'money']], sales.map((t) => [date(t.date), t.desc, t.amount]), [3]);
    if (b === 'S2a' || b === 'S2b') sheet(wb, b, 'Sổ doanh thu bán hàng hóa, dịch vụ', sub(b),
      [['Số hiệu', 12], ['Ngày', 12, 'date'], ['Diễn giải', 44], ['Ngành nghề', 28], ['Doanh thu', 18, 'money'], ['Thuế GTGT', 16, 'money']],
      [...sales].sort((x, y) => (x.group! < y.group! ? -1 : x.group! > y.group! ? 1 : inOrder(x, y))).map((t) => [no(t), date(t.date), t.desc, GROUPS[t.group!].label, t.amount, last.liable ? t.amount * GROUPS[t.group!].vat : 0]), [5, 6]);
    if (b === 'S2c') sheet(wb, b, 'Sổ chi tiết doanh thu, chi phí', sub(b), [['Số hiệu', 12], ['Ngày', 12, 'date'], ['Diễn giải', 44], ['Khoản mục', 26], ['Doanh thu', 18, 'money'], ['Chi phí hợp lý', 18, 'money']],
      txns.filter((t) => t.cat === 'sale' || (isCost(t.cat) && t.doc)).map((t) => [no(t), date(t.date), t.desc, CATS[t.cat].label, t.cat === 'sale' ? t.amount : null, t.cat === 'sale' ? null : t.amount]), [5, 6]);
    if (b === 'S2d') sheet(wb, b, 'Sổ chi tiết vật liệu, dụng cụ, sản phẩm, hàng hóa', head(s, 'Bản demo chưa quản lý tồn kho, cần điền tay'), [['Số hiệu', 12], ['Ngày', 12], ['Diễn giải', 36], ['ĐVT', 8], ['Đơn giá', 14], ['SL nhập', 10], ['Tiền nhập', 14], ['SL xuất', 10], ['Tiền xuất', 14], ['SL tồn', 10], ['Tiền tồn', 14]], []);
    if (b === 'S2e') sheet(wb, b, 'Sổ chi tiết tiền', sub(b), [['Số hiệu', 12], ['Ngày', 12, 'date'], ['Diễn giải', 44], ['Tài khoản', 20], ['Thu, gửi vào', 18, 'money'], ['Chi, rút ra', 18, 'money']],
      txns.filter((t) => t.acc !== 'debt').map((t) => [no(t), date(t.date), t.desc, accName(s, t.acc), signed(t) > 0 ? t.amount : null, signed(t) < 0 ? t.amount : null]), [5, 6]);
  }
}
const newBook = async () => { const { default: X } = await import('exceljs'); const wb = new X.Workbook(); wb.creator = BRAND; wb.created = new Date(); return wb; };
const bytes = async (wb: Workbook) => new Uint8Array((await wb.xlsx.writeBuffer()) as ArrayBuffer);

/** Toàn bộ sổ trong năm, một file nhiều sheet. */
export async function yearWorkbook(s: State) {
  const wb = await newBook(), txns = yearTxns(s).sort(inOrder), qs = quarters(s).filter((q) => q.state !== 'future'), label = `Năm ${s.year}`;
  sheet(wb, 'Tổng quan', 'Tổng quan theo tháng', head(s, label), [['Tháng', 10], ['Doanh thu', 18, 'money'], ['Chi phí', 18, 'money'], ['Lãi trước thuế', 18, 'money'], ['Thuế lũy kế', 18, 'money']],
    monthly(s).map((m) => [`T${m.m}`, m.revenue, m.cost, null, m.tax]), [2, 3]);
  const o = wb.getWorksheet('Tổng quan')!; monthly(s).forEach((m, i) => (o.getCell(5 + i, 4).value = { formula: `B${5 + i}-C${5 + i}`, result: m.revenue - m.cost }));
  txnSheet(wb, s, txns, 'Thu chi', label);
  sheet(wb, 'Công nợ', 'Công nợ', head(s, `Đến ${dmy(today())}`), [['Loại', 12], ['Tên', 28], ['Biệt danh', 24], ['Nội dung', 36], ['Ngày ghi', 12, 'date'], ['Hạn', 12, 'date'], ['Số nợ', 16, 'money'], ['Đã trả', 16, 'money'], ['Còn lại', 16, 'money']],
    s.debts.map((d, i) => { const c = s.contacts.find((x) => x.id === d.contact); return [d.kind === 'in' ? 'Phải thu' : 'Phải trả', c?.name, c?.nick, d.note, date(d.date), date(d.due), d.amount, d.paid, { formula: `G${5 + i}-H${5 + i}`, result: left(d) }]; }), [7, 8]);
  draftSheet(wb, s, qs); books(wb, s, txns, qs, label);
  return bytes(wb);
}
/** Gói hồ sơ một quý: mục lục, sổ, bản nháp, bảng kê, ảnh. */
export async function quarterPack(s: State, q: Quarter, getFile: (id: string) => Promise<Blob | undefined>) {
  const { zipSync, strToU8 } = await import('fflate');
  const txns = [...q.txns].sort(inOrder), label = `Quý ${q.q}/${q.key.slice(0, 4)}`, g = gaps(s, txns);
  const a = await newBook(); books(a, s, txns, [q], label);
  const b = await newBook(); draftSheet(b, s, [q]);
  const c = await newBook(); txnSheet(c, s, txns, 'Bảng kê', label); txnSheet(c, s, [...g.noInvoice, ...g.noDoc], 'Còn thiếu chứng từ', label);
  const out: Record<string, Uint8Array> = { '1-So-ke-toan.xlsx': await bytes(a), '2-Nhap-to-khai.xlsx': await bytes(b), '3-Bang-ke-chung-tu.xlsx': await bytes(c) };
  let n = 0;
  for (const t of txns) for (const f of t.files ?? []) {
    const blob = await getFile(f); if (!blob) continue;
    out[`4-Anh-chung-tu/${t.date}-${strip(t.desc).replace(/[^a-z0-9]+/gi, '-').slice(0, 40)}-${++n}.jpg`] = new Uint8Array(await blob.arrayBuffer());
  }
  out['0-Muc-luc.txt'] = strToU8(`\uFEFFHỒ SƠ THUẾ ${label.toUpperCase()}\r\n${s.biz.name}${s.biz.taxCode ? ' · MST ' + s.biz.taxCode : ''}${s.demo ? '\r\nDỮ LIỆU MẪU, không dùng để nộp' : ''}\r\nLập ngày ${dmy(today())} bằng ${BRAND}\r\n\r\nDoanh thu: ${nf(q.revenue)}đ\r\nThuế GTGT: ${nf(q.vat)}đ\r\nThuế TNCN: ${nf(q.pit)}đ\r\nTổng phải nộp: ${nf(q.owe)}đ\r\n\r\n1. Sổ kế toán: ${booksFor(q.tax.liable, q.tax.method).map((x) => x + '-HKD').join(', ')}\r\n2. Bản nháp số liệu tờ khai 01/CNKD\r\n3. Bảng kê ${txns.length} giao dịch\r\n4. Ảnh chứng từ: ${n} ảnh\r\n\r\nCÒN THIẾU\r\n- ${g.noInvoice.length} đơn bán chưa có hóa đơn\r\n- ${g.noDoc.length} khoản chi chưa có chứng từ\r\n- ${g.review.length} giao dịch chưa xem lại phân loại\r\n`);
  return zipSync(out, { level: 6 });
}

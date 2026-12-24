import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Download, FileSpreadsheet, FileText, Images, ListChecks, ReceiptText } from 'lucide-react';
import * as S from '../core/store';
import { gaps, nameOf, quarters } from '../core/select';
import { booksFor } from '../core/tax';
import { quarterPack } from '../core/excel';
import { download, getFile } from '../core/files';
import { short, strip } from '../core/format';
import { Btn, Page, Seg, Slice } from '../ui/kit';
import { TxnRow } from '../ui/rows';
import { openSheet, toast } from '../ui/ui';
export function Pack() {
  const s = S.useStore(), qs = useMemo(() => quarters(s), [s]), can = qs.filter((q) => q.state !== 'future'), [sel, setSel] = useState(String(can.at(-1)?.q ?? 1)), q = qs[+sel - 1], g = gaps(s, q.txns), [st, setSt] = useState<'idle' | 'busy' | 'done'>('idle'), [show, setShow] = useState('');
  const liable = q.tax.liable, need = q.txns.filter((t) => t.cat === 'sale').length;
  const checks = [
    { k: 'review', t: 'Đã xem lại phân loại', bad: g.review, fix: 'giao dịch cần xem' },
    { k: 'inv', t: liable ? 'Đơn bán có hóa đơn' : 'Đơn bán có hóa đơn (chưa bắt buộc)', bad: liable ? g.noInvoice : [], fix: 'đơn chưa có hóa đơn' },
    { k: 'doc', t: 'Khoản chi có chứng từ', bad: g.noDoc, fix: 'khoản chi thiếu chứng từ' },
    { k: 'file', t: 'Đã nộp tờ khai', bad: q.state === 'filed' ? [] : null, fix: '' },
  ];
  const total = Math.max(1, q.txns.length), bad = new Set([...g.review, ...(liable ? g.noInvoice : []), ...g.noDoc]).size, ready = Math.round((1 - bad / total) * 100), open = checks.find((c) => c.k === show);
  const make = async () => {
    setSt('busy');
    try { const [z] = await Promise.all([quarterPack(s, q, (id) => getFile(id).catch(() => undefined)), new Promise((r) => setTimeout(r, 900))]); download(z as BlobPart, `Ho-so-thue-Q${q.q}-${s.year}-${strip(s.biz.name).replace(/[^a-z0-9]+/gi, '-')}.zip`, 'application/zip'); setSt('done'); toast(`Đã tải hồ sơ quý ${q.q}`); setTimeout(() => setSt('idle'), 2500); }
    catch { setSt('idle'); toast('Chưa tạo được hồ sơ, hãy thử lại'); }
  };
  const inside = [[FileText, 'Mục lục và phần còn thiếu'], [FileSpreadsheet, `Sổ kế toán ${booksFor(liable, q.tax.method).join(', ')}`], [ListChecks, 'Bản nháp số liệu 01/CNKD'], [ReceiptText, `Bảng kê ${q.txns.length} giao dịch`], [Images, `${q.txns.reduce((a, t) => a + (t.files?.length ?? 0), 0)} ảnh chứng từ`]] as const;
  return (
    <Page title="Hồ sơ thuế" sub="Gom sẵn một gói, phòng khi cơ quan thuế kiểm tra" actions={<Seg label="Quý" value={sel} set={(v) => { setSel(v); setShow(''); }} items={can.map((v) => [String(v.q), `Quý ${v.q}`])} />}>
      <div className="pack">
        <section className="box-scene" data-st={st}>
          <div className="papers" aria-hidden="true">{inside.map(([I], i) => <motion.div key={i} className="paper" animate={st === 'idle' ? { y: 0, rotate: (i - 2) * 7, x: (i - 2) * 54, scale: 1 } : { y: 150, rotate: 0, x: 0, scale: 0.7 }} transition={{ type: 'spring', stiffness: 220, damping: 22, delay: st === 'busy' ? i * 0.07 : 0 }}><I /><span>{['Mục lục', 'Sổ', 'Tờ khai', 'Kê', 'Ảnh'][i]}</span></motion.div>)}</div>
          <div className="carton" aria-hidden="true"><Slice size={64} fill={Array(12).fill(0).map((_, i) => (i < Math.round((ready / 100) * 12) ? 1 : 0))} /></div>
          <div className="box-t"><strong>{ready}% giao dịch đủ hồ sơ</strong><Btn kind="main" onClick={make} disabled={st !== 'idle'}>{st === 'done' ? <><Check />Đã tải</> : <><Download />{st === 'busy' ? 'Đang đóng gói' : `Tải hồ sơ quý ${q.q}`}</>}</Btn></div>
        </section>
        <section className="checks"><h2>Soát trước khi đóng gói</h2><ul>{checks.map((c) => { const ok = c.bad?.length === 0; return <li key={c.k} className={ok ? 'ok' : ''}><span className="tick-i">{ok && <Check />}</span><span><b>{c.t}</b><small>{c.bad === null ? 'Ghi đã nộp ở trang Thuế' : ok ? 'Đủ' : `${c.bad.length} ${c.fix}, ${short(c.bad.reduce((a, t) => a + t.amount, 0))}`}</small></span>{c.bad === null ? <a className="btn soft" href="#/app/thue">Mở</a> : !ok && <Btn aria-expanded={show === c.k} onClick={() => setShow(show === c.k ? '' : c.k)}>{show === c.k ? 'Đóng' : 'Xử lý'}</Btn>}</li>; })}</ul></section>
      </div>
      {open?.bad && open.bad.length > 0 && <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}><div className="h-row"><h2>{open.bad.length} {open.fix}</h2>{open.k === 'inv' && <Btn kind="ink" onClick={() => { open.bad!.forEach((t) => S.askInvoice(t, nameOf(s, t.contact) || t.desc)); toast(`Đã gửi ${open.bad!.length} yêu cầu xuất hóa đơn`); }}><ReceiptText />Nhờ xuất hết</Btn>}</div><ul className="txns">{open.bad.slice(0, 40).map((t) => <TxnRow key={t.id} s={s} t={t} />)}</ul></motion.section>}
      <section><h2>Trong gói có gì</h2><ul className="inside">{inside.map(([I, t]) => <li key={t}><I aria-hidden="true" />{t}</li>)}</ul><p className="fine">Sổ dựng theo mô tả các mẫu trong Thông tư 152/2025. {need > 0 && booksFor(liable, q.tax.method).includes('S2d') && 'Sổ hàng tồn S2d mới có khung, cần điền tay. '}Chứng từ gốc nên giữ ít nhất 5 năm. <button type="button" className="link" onClick={() => openSheet({ k: 'import' })}>Thêm dữ liệu từ file</button></p></section>
    </Page>
  );
}

import { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Banknote, Check, ReceiptText, X } from 'lucide-react';
import * as S from '../core/store';
import { gaps, inOrder, nameOf, yearTxns } from '../core/select';
import { dm, vnd } from '../core/format';
import type { Ticket } from '../core/types';
import { Btn, Empty, Page, Swipe } from '../ui/kit';
import { openSheet, toast } from '../ui/ui';
const NV = ['Lan', 'Minh', 'Thảo', 'Khoa', 'Vy', 'Dũng', 'Hạnh', 'Phúc', 'Trâm', 'Nam'];
const STEPS: Record<Ticket['kind'], [Ticket['status'], string][]> = { invoice: [['new', 'Đã gửi'], ['doing', 'Đang xuất'], ['done', 'Đã xuất']], payment: [['new', 'Đã gửi'], ['doing', 'Đang soạn'], ['approve', 'Chờ duyệt'], ['done', 'Đã chi']] };
export function Seats({ mine = [], busy = 0.62 }: { mine?: number[]; busy?: number }) {
  return <div className="seats" role="img" aria-label="10 nhân viên, mỗi người phục vụ cùng lúc 10 khách">{NV.map((n, r) => { const m = mine.filter((x) => x === r + 1).length; return <div key={n}><span>{n}</span>{Array.from({ length: 10 }, (_, c) => { const on = ((r * 7 + c * 13 + r * c * 3) % 100) / 100 < busy; return <i key={c} className={c < m ? 'me' : on ? 'on' : ''} />; })}</div>; })}</div>;
}
export function Service() {
  const s = S.useStore(), need = useMemo(() => gaps(s, yearTxns(s)).noInvoice.sort((a, b) => inOrder(b, a)), [s]), act = s.tickets.filter((k) => k.status !== 'done'), done = s.tickets.filter((k) => k.status === 'done'), asked = new Set(act.map((k) => k.txn));
  const free = need.filter((t) => !asked.has(t.id));
  return (
    <Page title="Dịch vụ" sub="Nhờ nhân viên trực ca xuất hóa đơn và soạn lệnh tiền">
      <section className="duty"><div><h2>10 người trực, mỗi người 10 khách</h2><p>Việc của bạn là ô màu quýt.</p><div className="row-btns"><Btn kind="main" disabled={!free.length} onClick={() => { const t = free.slice(0, 5); t.forEach((x) => S.askInvoice(x, nameOf(s, x.contact) || x.desc)); toast(`Đã gửi ${t.length} đơn cần xuất hóa đơn`); }}><ReceiptText />{free.length ? `Xuất ${Math.min(5, free.length)} hóa đơn còn thiếu` : 'Đơn nào cũng có hóa đơn'}</Btn><Btn onClick={() => openSheet({ k: 'order' })}><Banknote />Soạn lệnh chuyển tiền</Btn></div><p className="fine">Ca trực và hóa đơn trong bản demo là giả lập, không có giá trị pháp lý.</p></div><Seats mine={act.filter((k) => k.staff).map((k) => k.staff!)} /></section>
      <section><h2>Đang xử lý</h2>{act.length ? <ul className="tickets"><AnimatePresence initial={false}>{act.map((k) => { const st = STEPS[k.kind], at = st.findIndex((x) => x[0] === k.status); return (
        <motion.li layout key={k.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.22 }}>
          <div className="tk-h">{k.kind === 'invoice' ? <ReceiptText aria-hidden="true" /> : <Banknote aria-hidden="true" />}<span><b>{k.kind === 'invoice' ? `Hóa đơn, ${k.title}` : k.title}</b><small>{vnd(k.amount)}{k.payee && ` tới ${k.payee.name}, ${k.payee.bank} ${k.payee.number}`}{k.staff && `. ${NV[k.staff - 1]} đang lo`}</small></span><button type="button" className="icon-btn" aria-label="Hủy yêu cầu" onClick={() => toast('Đã hủy yêu cầu', S.cancelTicket(k.id))}><X /></button></div>
          <ol className="steps">{st.map(([x, l], i) => <li key={x} className={i < at ? 'past' : i === at ? 'cur' : ''}>{l}</li>)}</ol>
          {k.status === 'approve' && <Swipe label={`Gạt để duyệt ${vnd(k.amount)}`} onDone={() => { const u = S.approve(k.id); toast('Đã duyệt và ghi vào sổ', u); }} />}
        </motion.li>); })}</AnimatePresence></ul> : <Empty title="Không có việc nào đang chạy"><p>Gửi yêu cầu ở trên, nhân viên sẽ nhận trong vài giây.</p></Empty>}</section>
      {done.length > 0 && <section><h2>Đã xong</h2><ul className="tk-done">{done.slice(0, 12).map((k) => <li key={k.id}><Check aria-hidden="true" /><span>{k.title}{k.no && <small>Số {k.no}</small>}</span><b>{vnd(k.amount)}</b><time>{dm(new Date(k.at).toLocaleDateString('sv'))}</time></li>)}</ul></section>}
    </Page>
  );
}

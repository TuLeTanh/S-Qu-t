import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, BellRing, CalendarClock, CircleCheck, FileWarning, Landmark, ScanSearch, Wallet } from 'lucide-react';
import { useMemo } from 'react';
import * as S from '../core/store';
import { balances, gaps, inOrder, left, monthly, nameOf, quarters, runningTax, taxOf, yearTxns } from '../core/select';
import { nextMark } from '../core/tax';
import { daysBetween, dm, short, today, vnd } from '../core/format';
import { Page, Roll, Slice, Toggle } from '../ui/kit';
import { MonthBars } from '../ui/charts';
import { TxnRow } from '../ui/rows';
import { go, openSheet } from '../ui/ui';

export function Hero() {
  const s = S.useStore(), tx = useMemo(() => yearTxns(s), [s]), tax = taxOf(s, tx), months = useMemo(() => monthly(s), [s]), on = s.showTax;
  const paid = tx.filter((t) => t.cat === 'tax').reduce((a, t) => a + t.amount, 0), rest = Math.max(0, tax.total - paid), mark = nextMark(tax.revenue), p = tax.revenue / mark, max = Math.max(1, ...months.map((m) => m.revenue));
  const now = +today().slice(0, 4) === s.year ? +today().slice(5, 7) - 1 : -1;
  return (
    <section className="hero-card">
      <AnimatePresence initial={false}>{on && <motion.div className="hero-tax" initial={{ clipPath: 'circle(0% at calc(100% - 50px) 40px)' }} animate={{ clipPath: 'circle(150% at calc(100% - 50px) 40px)' }} exit={{ clipPath: 'circle(0% at calc(100% - 50px) 40px)' }} transition={{ duration: 0.55, ease: [0.4, 0, 0.2, 1] }} />}</AnimatePresence>
      <div className={'hero-in' + (on ? ' on' : '')}>
        <div className="hero-top"><p>{on ? `Thuế lũy kế ${s.year}` : `Đã bán năm ${s.year}`}</p><Toggle on={on} set={(v) => S.set({ showTax: v })}>Hiện thuế</Toggle></div>
        <strong className="huge"><Roll value={on ? tax.total : tax.revenue} /></strong>
        <p className="hero-sub">{on ? (tax.liable ? <>Đã nộp {short(paid)}, <b>còn {vnd(rest)}</b></> : 'Doanh thu chưa quá 1 tỷ nên chưa phải nộp') : <>Trung bình mỗi ngày {short(tax.revenue / Math.max(1, new Set(tx.filter((t) => t.cat === 'sale').map((t) => t.date)).size))}</>}</p>
        <div className="mark-bar"><span><i style={{ width: `${Math.min(100, p * 100)}%` }} /></span><p>Còn {short(mark - tax.revenue)} nữa tới mốc {short(mark)}{mark === 1e9 ? ', qua mốc là bắt đầu nộp thuế' : mark === 3e9 ? ', qua mốc thì năm sau tính theo lợi nhuận' : mark === 10e9 ? ', qua mốc thì mất mức giảm 30%' : ''}</p></div>
        <div className="hero-slice"><Slice onDark size={260} now={now} fill={months.map((m) => m.revenue / max)} label="Mỗi múi là doanh thu một tháng" /></div>
      </div>
    </section>
  );
}
export function Home() {
  const s = S.useStore(), tx = useMemo(() => yearTxns(s), [s]), bal = balances(s), qs = useMemo(() => quarters(s), [s]), g = gaps(s, tx), run = useMemo(() => (s.showTax ? runningTax(s) : null), [s]), months = useMemo(() => monthly(s), [s]);
  const open = s.debts.filter((d) => left(d) > 0), late = open.filter((d) => d.kind === 'in' && d.due < today()), next = qs.find((q) => q.state === 'late' || q.state === 'due' || q.state === 'open'), wait = s.tickets.filter((k) => k.status === 'approve');
  const todo = [
    next && next.owe > 0 && { I: CalendarClock, t: `${next.state === 'late' ? 'Quá hạn thuế' : 'Thuế'} quý ${next.q}: ${short(next.owe)}`, d: next.state === 'late' ? `Hạn ${dm(next.due)}` : `Còn ${daysBetween(today(), next.due)} ngày, hạn ${dm(next.due)}`, go: () => go('/app/thue'), hot: next.state === 'late' },
    wait.length && { I: Wallet, t: `${wait.length} lệnh tiền chờ duyệt`, d: wait[0].title, go: () => go('/app/dich-vu') },
    late.length && { I: BellRing, t: `${late.length} khách quá hẹn trả`, d: late.map((d) => nameOf(s, d.contact)).slice(0, 2).join(', '), go: () => go('/app/cong-no') },
    g.review.length && { I: ScanSearch, t: `${g.review.length} giao dịch cần xem`, d: 'App đã đoán nhóm, bạn xác nhận', go: () => go('/app/giao-dich') },
    S.isLiable(s) && g.noInvoice.length && { I: FileWarning, t: `${g.noInvoice.length} đơn chưa có hóa đơn`, d: 'Nhờ nhân viên xuất giúp', go: () => go('/app/ho-so') },
  ].filter((x) => !!x);
  const hour = new Date().getHours();
  return (
    <Page title={hour < 11 ? 'Chào buổi sáng' : hour < 14 ? 'Chào buổi trưa' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'} sub={s.biz.name}>
      <div className="home">
        <Hero />
        <section className="todo"><h2>Việc cần làm</h2>{todo.length ? <ul>{todo.map((x) => <li key={x.t}><button type="button" onClick={x.go} className={'hot' in x && x.hot ? 'hot' : ''}><x.I aria-hidden="true" /><span><b>{x.t}</b><small>{x.d}</small></span><ArrowRight aria-hidden="true" /></button></li>)}</ul> : <p className="calm"><CircleCheck />Không có gì phải lo hôm nay.</p>}</section>
        <section className="money-now"><h2>Tiền đang có</h2><strong className="big"><Roll value={Object.values(bal).reduce((a, b) => a + b, 0)} /></strong><ul>{s.accounts.map((a) => <li key={a.id}>{a.kind === 'bank' ? <Landmark aria-hidden="true" /> : <Wallet aria-hidden="true" />}<span>{a.name}</span><b>{vnd(bal[a.id])}</b></li>)}
          <li className="sep-l"><span>Khách đang nợ</span><b className="in">{vnd(open.filter((d) => d.kind === 'in').reduce((a, d) => a + left(d), 0))}</b></li><li><span>Bạn đang nợ</span><b>{vnd(open.filter((d) => d.kind === 'out').reduce((a, d) => a + left(d), 0))}</b></li></ul></section>
        {tx.length > 0 && <section className="flow"><h2>Thu và chi năm {s.year}</h2><MonthBars data={months} /></section>}
        <section className="recent"><div className="h-row"><h2>Vừa ghi</h2><a href="#/app/giao-dich">Xem tất cả</a></div>{tx.length ? <ul className="txns">{[...tx].sort((a, b) => inOrder(b, a)).slice(0, 6).map((t) => <TxnRow key={t.id} s={s} t={t} tax={run?.get(t.id)} />)}</ul> : <div className="first"><p>Sổ còn trống. Ghi đơn đầu tiên, hoặc lấy dữ liệu từ KiotViet, sao kê ngân hàng.</p><div className="row-btns"><button type="button" className="btn main" onClick={() => openSheet({ k: 'add' })}>Ghi đơn đầu tiên</button><button type="button" className="btn soft" onClick={() => openSheet({ k: 'import' })}>Lấy từ file</button></div></div>}</section>
      </div>
    </Page>
  );
}

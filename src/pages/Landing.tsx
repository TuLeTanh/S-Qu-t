import { useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, FileSpreadsheet, FolderArchive } from 'lucide-react';
import { calcTax, FREE, GROUPS, GROUP_KEYS, incomeRate, noRev } from '../core/tax';
import { MODELS } from '../core/models';
import { set, useStore } from '../core/store';
import { makeDemo } from '../core/demo';
import { BRAND } from '../core/brand';
import { pct, short, vnd } from '../core/format';
import type { Group } from '../core/types';
import { Btn, Chip, Roll, Slice, Swipe } from '../ui/kit';
import { CashLine } from '../ui/charts';
import { addDays, today } from '../core/format';
import { go } from '../ui/ui';
import { ModelIcon } from './Onboard';
import { Seats } from './Service';

const year = () => +today().slice(0, 4);
const tax = (g: Group, r: number, method: 'revenue' | 'income' = 'revenue', cost = 0) => calcTax({ ...noRev(), [g]: r }, cost, { year: year(), method, expected: r });
const ORDERS = [['Bàn 4, 2 bạc xỉu và bánh', 145_000], ['Khay tiệc trà, Sao Mai tầng 6', 2_400_000], ['Đơn giao Huy đi con Vespa', 268_000], ['Combo sáng văn phòng', 960_000]] as const;

function Try() {
  const [i, setI] = useState(0), [rev, setRev] = useState(1_864_200_000), [flash, setFlash] = useState(0), o = ORDERS[i % ORDERS.length], t = tax('food', rev).total;
  return (
    <div className="try"><div className="try-tax"><p>Thuế lũy kế năm nay</p><strong><Roll value={t} /></strong><motion.span key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: flash ? 1 : 0, y: 0 }}>+{vnd(flash)} từ đơn vừa rồi</motion.span></div>
      <motion.div key={'o' + i} className="try-order" initial={i ? { opacity: 0, y: 20 } : false} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}><span>{o[0]}</span><b>{vnd(o[1])}</b></motion.div>
      <Swipe label="Gạt thử đi" onDone={() => { const n = rev + o[1]; setFlash(tax('food', n).total - t); setRev(n); setI(i + 1); }} />
      <p className="try-note">Ví dụ quán cà phê đã bán {short(rev)}</p></div>
  );
}
function Sim() {
  const [g, setG] = useState<Group>('goods'), [k, setK] = useState(46), [m, setM] = useState(20);
  // Thang lũy tiến: nửa đầu tới 3 tỷ, nửa sau tới 100 tỷ
  const r = Math.round((k <= 60 ? 2e8 + (k / 60) * 2.8e9 : 3e9 * (100 / 3) ** ((k - 60) / 40)) / 5e7) * 5e7, a = tax(g, r), b = tax(g, r, 'income', r * (1 - m / 100)), only = r > 3e9, best = only ? b : a.total <= b.total ? a : b, max = Math.max(only ? 0 : a.total, b.total, 1);
  const bar = (t: typeof a, l: string) => <div className={'sim-bar' + (t === best && r > FREE ? ' best' : '')}><span>{l}</span><b>{short(t.total)}</b><i><i style={{ width: `${(t.total / max) * 100}%` }} /></i></div>;
  return (
    <section className="sim"><div className="wrap"><h2>Kéo thử, xem một năm phải nộp bao nhiêu</h2>
      <div className="sim-g"><div className="sim-in"><div className="chips" role="group" aria-label="Ngành">{GROUP_KEYS.map((x) => <Chip key={x} on={x === g} onClick={() => setG(x)}>{GROUPS[x].label}</Chip>)}</div>
        <label><span>Bán một năm <b>{short(r)}</b></span><input type="range" min={0} max={100} value={k} aria-valuetext={short(r)} onChange={(e) => setK(+e.target.value)} /></label>
        <label><span>Lời trên doanh thu <b>{m}%</b></span><input type="range" min={2} max={60} value={m} onChange={(e) => setM(+e.target.value)} /></label></div>
        <div className="sim-out" data-free={r <= FREE || undefined}>{r <= FREE ? <><p>Dưới mốc 1 tỷ</p><strong>Chưa phải nộp</strong><p>Vẫn cần ghi sổ và thông báo doanh thu mỗi năm.</p></> : <><p>{only ? 'Trên 3 tỷ, tính theo lợi nhuận' : best === a ? 'Nên tính theo doanh thu' : 'Nên tính theo lợi nhuận'}</p><strong><Roll value={best.total} /></strong>{!only && bar(a, 'Theo doanh thu')}{bar(b, `Theo lợi nhuận, ${pct(incomeRate(r))}`)}</>}</div></div>
      <p className="fine">Gồm thuế GTGT và TNCN theo quy định đang áp dụng cho {year()}, đã trừ mức giảm 30% nếu đủ điều kiện. Số tham khảo.</p></div></section>
  );
}
function Nick() {
  const N = [['Trần Thị Hoa', 'Chị Hoa áo hồng'], ['Phạm Gia Huy', 'Huy đi con Vespa'], ['Công ty Sao Mai', 'Sao Mai tầng 6']], [on, setOn] = useState(true);
  return <div className="nicks">{N.map(([a, b], i) => <div key={a}><span className={`avatar a${i}`}>{(on ? b : a)[0]}</span><motion.b key={String(on)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>{on ? b : a}</motion.b><span>{['700k', '1,2 tr', '9,6 tr'][i]}</span></div>)}<button type="button" className="btn soft" onClick={() => setOn(!on)}>{on ? 'Xem tên thật' : 'Xem tên dễ nhớ'}</button></div>;
}
export function Landing() {
  const s = useStore(), top = useRef<HTMLElement>(null), still = useReducedMotion(), { scrollYProgress } = useScroll({ target: top, offset: ['start start', 'end start'] }), rot = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : 110]);
  const pts = useMemo(() => { let b = 84e6; return Array.from({ length: 46 }, (_, d) => { b += 9e5 + (d === 9 ? -46e6 : d === 14 ? -52e6 : d === 23 ? 38e6 : d === 31 ? 30e6 : 0); return { day: d, date: addDays(today(), d), bal: b, notes: d === 9 ? ['Trả tiền hàng'] : d === 14 ? ['Thuế quý'] : d === 23 ? ['Thu nợ Sao Mai'] : [] }; }); }, []);
  const demo = () => { if (!s.ready) set(makeDemo({ name: 'Quán cà phê Quýt', model: 'cafe', group: 'food', expected: 2.35e9, method: 'revenue', taxCode: '' }, s.theme)); go('/app'); };
  return (
    <div className="land">
      <header className="land-hero" ref={top}>
        <nav className="wrap"><a className="brand" href="#/"><Slice size={38} />{BRAND}</a><Btn kind="ink" onClick={() => (s.ready ? go('/app') : go('/bat-dau'))}>{s.ready ? 'Mở sổ của tôi' : 'Tạo sổ'}</Btn></nav>
        <motion.div className="land-slice" style={{ rotate: rot }} aria-hidden="true"><Slice size={900} /></motion.div>
        <div className="wrap land-g"><div><h1>Bán xong, gạt một cái, biết ngay tiền thuế</h1><p>Sổ thu chi, công nợ và thuế cho hộ kinh doanh. Trên điện thoại, trên máy tính, cả khi mất mạng.</p><div className="row-btns"><Btn kind="ink" onClick={demo}>{s.ready ? 'Mở sổ của tôi' : 'Xem sổ mẫu'}<ArrowRight /></Btn>{!s.ready && <Btn className="ghost" onClick={() => go('/bat-dau')}>Tạo sổ cho ngành của tôi</Btn>}</div></div><Try /></div>
      </header>
      <Sim />
      <section className="feats"><div className="wrap">
        <article className="f-debt"><div><h2>Nhớ người nợ bằng tên bạn hay gọi</h2><p>Đặt biệt danh, xem ai quá hẹn, chép sẵn tin nhắn nhắc nợ kèm mã QR.</p></div><Nick /></article>
        <article className="f-cash"><div><h2>Biết trước ngày nào kẹt tiền</h2><p>Sổ cộng sẵn nợ tới hẹn, tiền hàng và thuế, rồi chỉ ra ngày trũng nhất.</p></div><CashLine pts={pts} h={310} /></article>
        <article className="f-pack"><div><h2>Thuế hỏi, có sẵn một gói</h2><p>Sổ kế toán, bảng kê, ảnh chứng từ của từng quý nằm trong một file. Cả năm cũng ra Excel được.</p></div><div className="stack" aria-hidden="true">{['So-ke-toan.xlsx', 'Nhap-to-khai.xlsx', 'Bang-ke-chung-tu.xlsx'].map((x) => <span key={x}><FileSpreadsheet />{x}</span>)}<b><FolderArchive />Ho-so-thue-Q3.zip</b></div></article>
        <article className="f-duty"><div><h2>Bận bán thì có người xuất hóa đơn hộ</h2><p>10 nhân viên trực, mỗi người lo 10 khách cùng lúc. Lệnh tiền soạn sẵn, bạn gạt mới chi.</p></div><Seats mine={[2, 5, 5, 8]} /></article>
      </div></section>
      <section className="kinds"><div className="wrap"><h2>Có sẵn sổ mẫu cho 20 kiểu làm ăn</h2><ul>{MODELS.map((m) => <li key={m.id}><button type="button" onClick={() => { if (s.ready && !s.demo) return go('/bat-dau'); set(makeDemo({ name: `${m.name} Quýt`, model: m.id, group: m.group, expected: m.rev, method: 'revenue', taxCode: '' }, s.theme)); go('/app'); }}><ModelIcon name={m.icon} />{m.name}</button></li>)}</ul></div></section>
      <section className="road"><div className="wrap"><h2>Đi từ quầy hàng tới ví của bạn</h2><ol><li><b>Hộ kinh doanh</b><p>Thu chi, thuế, công nợ, hồ sơ. Đang chạy thử.</p></li><li><b>Tài chính cá nhân cho chủ doanh nghiệp</b><p>Tách tiền nhà và tiền công ty. Sẽ làm tiếp theo.</p></li><li><b>Tài chính cá nhân cho mọi người</b><p>Làm sau cùng.</p></li></ol></div></section>
      <footer className="land-foot"><div className="wrap"><h2>Đơn tiếp theo, thử gạt một cái</h2><Btn kind="ink" onClick={demo}>{s.ready ? 'Mở sổ của tôi' : 'Xem sổ mẫu'}<ArrowRight /></Btn><p>{BRAND} là bản chạy thử. Dữ liệu nằm trên máy bạn. Số thuế để tham khảo, không thay cho tư vấn của kế toán hay cơ quan thuế.</p></div></footer>
    </div>
  );
}

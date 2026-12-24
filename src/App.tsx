import { useEffect } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { ArrowLeftRight, ChartNoAxesColumn, FolderArchive, Headset, House, Menu, Percent, Plus, Users } from 'lucide-react';
import { useStore, tick } from './core/store';
import { gaps, quarters, yearTxns } from './core/select';
import { BRAND } from './core/brand';
import { go, hideToast, openSheet, toast, useRoute, useUi } from './ui/ui';
import { Slice } from './ui/kit';
import { Sheets } from './ui/sheets';
import { Landing } from './pages/Landing';
import { Onboard } from './pages/Onboard';
import { Home } from './pages/Home';
import { Txns } from './pages/Txns';
import { Debts } from './pages/Debts';
import { Tax } from './pages/Tax';
import { Pack } from './pages/Pack';
import { Reports } from './pages/Reports';
import { Service } from './pages/Service';
import { More } from './pages/More';

const NAV = [
  ['', 'Trang chủ', House, Home], ['/giao-dich', 'Giao dịch', ArrowLeftRight, Txns], ['/cong-no', 'Công nợ', Users, Debts], ['/thue', 'Thuế', Percent, Tax],
  ['/ho-so', 'Hồ sơ', FolderArchive, Pack], ['/bao-cao', 'Báo cáo', ChartNoAxesColumn, Reports], ['/dich-vu', 'Dịch vụ', Headset, Service], ['/them', 'Thêm', Menu, More],
] as const;
const TABS = [0, 1, 3, 7];

function Shell({ path }: { path: string }) {
  const s = useStore(), sub = path.replace(/^\/app/, ''), cur = NAV.find((n) => n[0] === sub) ?? NAV[0], View = cur[3];
  const badge: Record<string, number> = {
    '/giao-dich': gaps(s, yearTxns(s)).review.length, '/dich-vu': s.tickets.filter((t) => t.status === 'approve').length,
    '/thue': quarters(s).filter((q) => q.state === 'due' || q.state === 'late').length,
  };
  useEffect(() => { const t = setInterval(() => { for (const k of tick()) toast(k.kind === 'invoice' ? `Đã xuất hóa đơn mẫu cho ${k.title}` : `Lệnh "${k.title}" đang chờ bạn duyệt`); }, 1000); return () => clearInterval(t); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('dialog[open]') && !/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) { e.preventDefault(); openSheet({ k: 'add' }); } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, []);
  const link = (i: number) => { const [p, label, Icon] = NAV[i], on = cur === NAV[i] || (i === 7 && !TABS.includes(NAV.indexOf(cur)) ? 'sub' : false); return (
    <a key={p} href={'#/app' + p} aria-current={cur === NAV[i] ? 'page' : undefined} data-on={!!on || undefined}><Icon aria-hidden="true" /><span>{label}</span>{badge[p] > 0 && <em aria-label={`${badge[p]} việc`}>{badge[p]}</em>}</a>); };
  return (
    <div className="shell">
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Tới nội dung</a>
      <aside className="side">
        <a className="brand" href="#/"><Slice size={36} />{BRAND}</a>
        <button type="button" className="btn main add" onClick={() => openSheet({ k: 'add' })}><Plus />Ghi giao dịch<kbd>N</kbd></button>
        <nav aria-label="Menu chính">{NAV.map((_, i) => link(i))}</nav>
        <p className="shop"><b>{s.biz.name}</b>{s.demo ? 'Dữ liệu mẫu' : `Năm ${s.year}`}</p>
      </aside>
      <main id="main" tabIndex={-1}><View key={sub} /></main>
      <nav className="tabs" aria-label="Menu dưới">{link(TABS[0])}{link(TABS[1])}<button type="button" className="fab" aria-label="Ghi giao dịch" onClick={() => openSheet({ k: 'add' })}><Plus /></button>{link(TABS[2])}{link(TABS[3])}</nav>
    </div>
  );
}
export function App() {
  const path = useRoute(), s = useStore(), ui = useUi();
  useEffect(() => { if (s.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = s.theme; }, [s.theme]);
  useEffect(() => { scrollTo(0, 0); openSheet(null); }, [path]);
  const app = path.startsWith('/app');
  useEffect(() => { if (app && !s.ready) go('/bat-dau'); }, [app, s.ready]);
  return (
    <MotionConfig reducedMotion="user">
      {app ? s.ready && <Shell path={path} /> : path === '/bat-dau' ? <Onboard /> : <Landing />}
      {app && s.ready && <Sheets />}
      <div className="toast-at" role="status"><AnimatePresence mode="popLayout">{ui.toast && (
        <motion.div key={ui.toast.id} className="toast" initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }} transition={{ type: 'spring', stiffness: 480, damping: 34 }}>
          <Slice size={24} fill={Array(6).fill(1)} /><span>{ui.toast.msg}</span>{ui.toast.undo && <button type="button" onClick={() => { ui.toast!.undo!(); hideToast(); }}>Hoàn tác</button>}
        </motion.div>)}</AnimatePresence></div>
    </MotionConfig>
  );
}

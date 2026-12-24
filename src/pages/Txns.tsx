import { useDeferredValue, useMemo, useState } from 'react';
import { FileUp, RefreshCw, Search } from 'lucide-react';
import * as S from '../core/store';
import { CATS, gaps, inOrder, nameOf, runningTax, signed, yearTxns } from '../core/select';
import { dayLabel, short, strip } from '../core/format';
import type { Txn } from '../core/types';
import { Btn, Chip, Empty, Page, Toggle } from '../ui/kit';
import { TxnRow } from '../ui/rows';
import { openSheet, toast } from '../ui/ui';
type F = 'all' | 'in' | 'out' | 'review' | 'doc';
export function Txns() {
  const s = S.useStore(), [f, setF] = useState<F>('all'), [q, setQ] = useState(''), [mon, setMon] = useState(''), [n, setN] = useState(50), [busy, setBusy] = useState(false), dq = useDeferredValue(q);
  const all = useMemo(() => yearTxns(s).sort((a, b) => inOrder(b, a)), [s]), run = useMemo(() => (s.showTax ? runningTax(s) : null), [s]), g = useMemo(() => gaps(s, all), [all]), miss = [...g.noDoc, ...g.noInvoice];
  const list = useMemo(() => {
    const k = strip(dq).toLowerCase().trim(), num = k.replace(/\D/g, ''), ms = new Set(miss);
    return all.filter((t) => (f === 'all' || (f === 'in' && signed(t) > 0) || (f === 'out' && signed(t) < 0) || (f === 'review' && !t.reviewed) || (f === 'doc' && ms.has(t))) && (!mon || t.date.slice(5, 7) === mon)
      && (!k || strip(`${t.desc} ${nameOf(s, t.contact)} ${CATS[t.cat].label}`).toLowerCase().includes(k) || (num.length > 2 && /^[\d.,\s]+$/.test(k) && String(t.amount).includes(num))));
  }, [all, f, dq, mon, g]);
  const days = useMemo(() => { const m = new Map<string, Txn[]>(); list.slice(0, n).forEach((t) => m.set(t.date, [...(m.get(t.date) ?? []), t])); return [...m]; }, [list, n]);
  const sync = () => { setBusy(true); setTimeout(() => { const r = S.syncBank(); setBusy(false); if (r.length) { setF('review'); toast(`${r.length} giao dịch mới từ ngân hàng (giả lập)`); } }, 900); };
  const pick = (v: F) => { setF(v); setN(50); };
  return (
    <Page title="Giao dịch" actions={<><Btn onClick={() => openSheet({ k: 'import' })}><FileUp />Lấy từ file</Btn><Btn kind="ink" onClick={sync} disabled={busy}><RefreshCw className={busy ? 'spin' : ''} />{busy ? 'Đang lấy' : 'Đồng bộ bank'}</Btn></>}>
      <div className="tools">
        <label className="search"><Search aria-hidden="true" /><input type="search" value={q} onChange={(e) => { setQ(e.target.value); setN(50); }} placeholder="Tìm tên, nội dung, số tiền" aria-label="Tìm giao dịch" /></label>
        <select aria-label="Tháng" value={mon} onChange={(e) => { setMon(e.target.value); setN(50); }}><option value="">Cả năm {s.year}</option>{Array.from({ length: 12 }, (_, i) => <option key={i} value={String(i + 1).padStart(2, '0')}>Tháng {i + 1}</option>)}</select>
        <Toggle on={s.showTax} set={(v) => S.set({ showTax: v })}>Hiện thuế lũy kế</Toggle>
      </div>
      <div className="chips" role="group" aria-label="Lọc"><Chip on={f === 'all'} onClick={() => pick('all')}>Tất cả</Chip><Chip on={f === 'in'} onClick={() => pick('in')}>Tiền vào</Chip><Chip on={f === 'out'} onClick={() => pick('out')}>Tiền ra</Chip><Chip on={f === 'review'} onClick={() => pick('review')}>Cần xem {g.review.length || ''}</Chip><Chip on={f === 'doc'} onClick={() => pick('doc')}>Thiếu chứng từ {miss.length || ''}</Chip></div>
      {f === 'review' && list.length > 0 && <div className="ask-box"><p>App đã đoán nhóm cho {list.length} giao dịch. Bấm từng dòng để sửa, hoặc xác nhận hết nếu đúng.</p><Btn kind="main" onClick={() => { const ids = new Set(list.map((t) => t.id)), u = S.undoable(() => S.set((x) => ({ txns: x.txns.map((t) => (ids.has(t.id) ? { ...t, reviewed: true } : t)) }))); toast(`Đã xác nhận ${ids.size} giao dịch`, u); pick('all'); }}>Đúng hết</Btn></div>}
      {days.map(([d, ts]) => { const sum = ts.filter((t) => t.acc !== 'debt').reduce((a, t) => a + signed(t), 0); return <section key={d} className="day"><h2>{dayLabel(d)}<span>{sum >= 0 ? '+' : '−'}{short(Math.abs(sum))}</span></h2><ul className="txns">{ts.map((t) => <TxnRow key={t.id} s={s} t={t} tax={run?.get(t.id)} />)}</ul></section>; })}
      {!list.length && <Empty title={all.length ? 'Không có giao dịch nào khớp' : 'Chưa có giao dịch nào'}><p>{all.length ? 'Thử bỏ bớt điều kiện lọc.' : 'Bấm nút cộng để ghi đơn đầu tiên.'}</p></Empty>}
      {list.length > n && <Btn className="full" onClick={() => setN(n + 100)}>Xem thêm {list.length - n} giao dịch</Btn>}
    </Page>
  );
}

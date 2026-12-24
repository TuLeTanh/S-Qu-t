import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Pencil } from 'lucide-react';
import * as S from '../core/store';
import { left, nameOf } from '../core/select';
import { daysBetween, dm, today, vnd } from '../core/format';
import { Avatar, Btn, Empty, Page, Roll, Seg } from '../ui/kit';
import { openSheet, toast } from '../ui/ui';
import type { Contact } from '../core/types';
function Name({ c }: { c?: Contact }) {
  const [edit, setEdit] = useState(false), [v, setV] = useState(c?.nick ?? '');
  if (!c) return <b>Không rõ tên</b>;
  const save = () => { if (edit) { S.setNick(c.id, v); setEdit(false); if (v.trim() && v.trim() !== c.nick) toast(`Từ giờ gọi là "${v.trim()}"`); } };
  return edit
    ? <form className="nick" onSubmit={(e) => { e.preventDefault(); save(); }}><input autoFocus aria-label={`Biệt danh cho ${c.name}`} value={v} onChange={(e) => setV(e.target.value)} onBlur={save} onKeyDown={(e) => { if (e.key === 'Escape') { setV(c.nick ?? ''); setEdit(false); } }} placeholder="Ví dụ: Chị Hoa áo hồng" maxLength={40} /><button className="icon-btn" aria-label="Lưu biệt danh"><Check /></button></form>
    : <button type="button" className="name-btn" onClick={() => { setV(c.nick ?? ''); setEdit(true); }} title="Đặt tên dễ nhớ"><b>{c.nick || c.name}</b><Pencil aria-hidden="true" /><small>{c.nick ? c.name : 'Đặt tên dễ nhớ'}</small></button>;
}
export function Debts() {
  const s = S.useStore(), [k, setK] = useState<'in' | 'out'>('in'), all = s.debts.filter((d) => d.kind === k), open = all.filter((d) => left(d) > 0).sort((a, b) => (a.due < b.due ? -1 : 1)), done = all.filter((d) => left(d) <= 0);
  const sum = open.reduce((a, d) => a + left(d), 0), late = open.filter((d) => d.due < today()).reduce((a, d) => a + left(d), 0);
  return (
    <Page title="Công nợ" actions={<Seg label="Loại nợ" value={k} set={setK} items={[['in', 'Khách nợ mình'], ['out', 'Mình nợ người ta']]} />}>
      <section className="debt-sum"><div><p>{k === 'in' ? 'Tiền còn ngoài' : 'Tiền phải trả'}</p><strong className="huge"><Roll value={sum} /></strong></div>
        {sum > 0 && <div className="split"><span className="split-bar"><i className="late" style={{ flexGrow: late }} /><i style={{ flexGrow: sum - late }} /></span><p><span>Quá hẹn {vnd(late)}</span><span>Chưa tới hẹn {vnd(sum - late)}</span></p></div>}</section>
      {open.length ? <ul className="debts"><AnimatePresence initial={false}>{open.map((d) => { const n = daysBetween(today(), d.due); return (
        <motion.li layout key={d.id} exit={{ opacity: 0, x: 60 }} transition={{ duration: 0.25 }}>
          <Avatar name={nameOf(s, d.contact)} /><div className="debt-t"><Name c={s.contacts.find((c) => c.id === d.contact)} /><p>{d.note}</p></div>
          <div className="debt-a"><b>{vnd(left(d))}</b><small className={n < 0 ? 'late' : ''}>{n < 0 ? `Quá hẹn ${-n} ngày` : n === 0 ? 'Hẹn hôm nay' : `Hẹn ${dm(d.due)}, còn ${n} ngày`}</small></div>
          <div className="debt-b">{d.paid > 0 && <span className="paid" title={`Đã trả ${vnd(d.paid)}`}><i style={{ width: `${(d.paid / d.amount) * 100}%` }} /></span>}{k === 'in' && <Btn onClick={() => openSheet({ k: 'remind', id: d.id })}>Nhắc</Btn>}<Btn kind="ink" onClick={() => openSheet({ k: 'pay', id: d.id })}>{k === 'in' ? 'Thu tiền' : 'Trả tiền'}</Btn></div>
        </motion.li>); })}</AnimatePresence></ul>
        : <Empty title={k === 'in' ? 'Không ai nợ bạn' : 'Bạn không nợ ai'}><p>Khi ghi giao dịch, chọn "{k === 'in' ? 'Khách nợ' : 'Mua nợ'}" để theo dõi ở đây.</p></Empty>}
      {done.length > 0 && <details className="done"><summary>Đã xong {done.length} khoản</summary><ul>{done.map((d) => <li key={d.id}><span>{nameOf(s, d.contact)}, {d.note}</span><b>{vnd(d.amount)}</b></li>)}</ul></details>}
    </Page>
  );
}

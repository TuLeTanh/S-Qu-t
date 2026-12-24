import { ArrowDownLeft, ArrowUpRight, CircleAlert, Clock3 } from 'lucide-react';
import type { State, Txn } from '../core/types';
import { CATS, isCost, nameOf, signed } from '../core/select';
import { vnd } from '../core/format';
import { openSheet } from './ui';
export function TxnRow({ s, t, tax }: { s: State; t: Txn; tax?: { after: number; delta: number } }) {
  const plus = signed(t) > 0, who = nameOf(s, t.contact), acc = t.acc === 'debt' ? 'Ghi nợ' : s.accounts.find((a) => a.id === t.acc)?.name;
  const miss = !t.doc && (t.cat === 'sale' || isCost(t.cat));
  return (
    <li><button type="button" className="txn" onClick={() => openSheet({ k: 'txn', id: t.id })}>
      <span className={'txn-i ' + (t.acc === 'debt' ? 'debt' : plus ? 'in' : 'out')}>{t.acc === 'debt' ? <Clock3 /> : plus ? <ArrowDownLeft /> : <ArrowUpRight />}</span>
      <span className="txn-t"><b>{t.desc}</b><small>{[CATS[t.cat].label, who, acc].filter(Boolean).join(' · ')}</small>
        {(!t.reviewed || miss) && <span className="flags">{!t.reviewed && <em className="flag ask">Cần xem</em>}{miss && <em className="flag"><CircleAlert />{t.cat === 'sale' ? 'Chưa có hóa đơn' : 'Thiếu chứng từ'}</em>}</span>}</span>
      <span className="txn-a"><b className={plus ? 'in' : ''}>{plus ? '+' : '−'}{vnd(t.amount)}</b>{tax && <small className="lk" key={tax.after}>Thuế {vnd(tax.after)}{tax.delta !== 0 && <i>{tax.delta > 0 ? '+' : '−'}{vnd(Math.abs(tax.delta))}</i>}</small>}</span>
    </button></li>
  );
}

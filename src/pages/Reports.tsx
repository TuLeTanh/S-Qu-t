import { useMemo, useState } from 'react';
import { CATS, forecast, isCost, taxUntil, totals, between } from '../core/select';
import * as S from '../core/store';
import { addDays, dm, dmy, parseIso, iso, pct, short, today, vnd } from '../core/format';
import { modelOf } from '../core/models';
import type { Cat } from '../core/types';
import { Page, Roll, Seg } from '../ui/kit';
import { CashLine, HBars } from '../ui/charts';
type P = 'month' | 'quarter' | 'year';
const range = (p: P): [string, string, string, string] => {
  const n = parseIso(today()), y = n.getFullYear(), m = n.getMonth(), from = p === 'month' ? new Date(y, m, 1) : p === 'quarter' ? new Date(y, m - (m % 3), 1) : new Date(y, 0, 1);
  const pf = p === 'month' ? new Date(y, m - 1, 1) : p === 'quarter' ? new Date(y, from.getMonth() - 3, 1) : new Date(y - 1, 0, 1), days = Math.round((+n - +from) / 864e5), pt = new Date(Math.min(+new Date(pf.getFullYear(), pf.getMonth(), pf.getDate() + days), +from - 864e5));
  return [iso(from), today(), iso(pf), iso(pt)];
};
export function Reports() {
  const s = S.useStore(), [p, setP] = useState<P>('month'), [buy, setBuy] = useState(0), [back, setBack] = useState(25), [a, b, pa, pb] = range(p);
  const cur = useMemo(() => totals(between(s, a, b)), [s, a, b]), old = useMemo(() => totals(between(s, pa, pb)), [s, pa, pb]);
  const taxNow = taxUntil(s, b).total - (a.endsWith('01-01') ? 0 : taxUntil(s, addDays(a, -1)).total), profit = cur.revenue - cur.cost, net = profit - taxNow, margin = cur.revenue ? profit / cur.revenue : 0, om = old.revenue ? (old.revenue - old.cost) / old.revenue : 0;
  const unit = Math.max(1e6, Math.round(s.biz.expected / 365 / 1e6) * 1e6), f0 = useMemo(() => forecast(s), [s]), f = useMemo(() => forecast(s, 60, buy ? { amount: buy, day: 3, back: back / 100 } : undefined), [s, buy, back]);
  const costs = (Object.entries(cur.byCat) as [Cat, number][]).filter(([c]) => isCost(c)).sort((x, y) => y[1] - x[1]), ch = (n: number, o: number) => (o ? (n - o) / o : 0), dr = ch(cur.revenue, old.revenue);
  const up = costs.map(([c, v]) => ({ c, d: v - (old.byCat[c] ?? 0), r: ch(v, old.byCat[c] ?? 0) })).filter((x) => old.byCat[x.c] && x.r > 0.08).sort((x, y) => y.d - x.d)[0], label = { month: 'tháng trước', quarter: 'quý trước', year: 'năm trước' }[p];
  const insights = [
    cur.revenue > 0 && `Cứ bán 100.000đ bạn còn lại ${vnd(Math.round(margin * 100) * 1000)} trước thuế${old.revenue ? `, ${Math.abs(margin - om) < 0.005 ? 'như' : margin > om ? 'cao hơn' : 'thấp hơn'} cùng kỳ ${label}` : ''}.`,
    old.revenue > 0 && `Bán ${dr >= 0 ? 'tăng' : 'giảm'} ${pct(Math.abs(dr))} so với cùng kỳ ${label}.`,
    up && `${CATS[up.c].label} tăng ${short(up.d)}, nhanh hơn các khoản khác.`,
    f.low.bal < 0 ? `Ngày ${dm(f.low.date)} có thể thiếu ${short(-f.low.bal)}. Nên thu nợ sớm hoặc dời ngày nhập hàng.` : `Trong 60 ngày tới, lúc ít tiền nhất vẫn còn ${short(f.low.bal)} (${dm(f.low.date)}).`,
  ].filter((x): x is string => !!x);
  return (
    <Page title="Báo cáo" sub={`${dmy(a)} đến ${dmy(b)}`} actions={<Seg label="Kỳ" value={p} set={setP} items={[['month', 'Tháng này'], ['quarter', 'Quý này'], ['year', 'Năm nay']]} />}>
      <div className="rep">
        <section className="pl"><h2>{net >= 0 ? 'Đang lãi' : 'Đang lỗ'}</h2><strong className="huge"><Roll value={net} /></strong><ul className="lines"><li><span>Doanh thu</span><b className="in">{vnd(cur.revenue)}</b></li><li><span>Chi phí</span><b>−{vnd(cur.cost)}</b></li><li><span>Thuế trong kỳ</span><b>−{vnd(taxNow)}</b></li><li className="total"><span>Còn lại sau thuế</span><b>{vnd(net)}</b></li></ul></section>
        <section className="ins"><h2>Đọc nhanh</h2><ul>{insights.map((t) => <li key={t}>{t}</li>)}</ul></section>
        <section className="fc"><div className="h-row"><h2>{f.low.bal < 0 ? `Có thể thiếu tiền quanh ngày ${dm(f.low.date)}` : 'Tiền đủ xoay trong 60 ngày tới'}</h2></div>
          <CashLine pts={f.pts} base={buy ? f0.pts : undefined} />
          <div className="whatif"><label><span>Nếu nhập thêm hàng <b>{buy ? vnd(buy) : 'chưa nhập'}</b></span><input type="range" min={0} max={unit * 40} step={unit} value={buy} onChange={(e) => setBuy(+e.target.value)} /></label>
            <label><span>Bán hết sau 30 ngày, lời <b>{back}%</b></span><input type="range" min={0} max={80} step={5} value={back} disabled={!buy} onChange={(e) => setBack(+e.target.value)} /></label></div>
          {f.events.length > 0 && <ul className="events">{f.events.slice(0, 6).map((e, i) => <li key={i}><time>{dm(addDays(today(), e.day))}</time><span>{e.label}</span><b className={e.amount > 0 ? 'in' : ''}>{e.amount > 0 ? '+' : '−'}{short(Math.abs(e.amount))}</b></li>)}</ul>}
          <p className="fine">Dự báo lấy nhịp bán và chi của 60 ngày qua, cộng nợ tới hẹn và thuế. Coi như khách trả đúng hẹn.</p></section>
        <section className="cost"><h2>Tiền đi đâu</h2>{costs.length ? <HBars rows={costs.map(([c, v]) => ({ label: CATS[c].label, v, note: pct(v / cur.cost) }))} /> : <p className="muted">Chưa có chi phí trong kỳ này.</p>}<p className="fine">Mô hình {modelOf(s.biz.model).name.toLowerCase()}. Tiền rút tiêu riêng không nằm trong chi phí.</p></section>
      </div>
    </Page>
  );
}

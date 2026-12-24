import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, FolderArchive } from 'lucide-react';
import * as S from '../core/store';
import { cfgOf, monthly, quarters, taxOf, totals, yearTxns, type Quarter } from '../core/select';
import { calcTax, FREE, GROUPS, GROUP_KEYS, incomeRate, methodAllowed, MONTHLY, sumRev, type Rev } from '../core/tax';
import { addDays, daysBetween, dm, dmy, nf, pct, short, today, vnd } from '../core/format';
import type { Method } from '../core/types';
import { Btn, Page, Roll, Sheet, Slice, Swipe, Chip } from '../ui/kit';
import { copy } from '../ui/sheets';
import { go, toast } from '../ui/ui';

export const METHOD: Record<Method, string> = { revenue: 'Theo doanh thu', income: 'Theo lợi nhuận' };
const STATE: Record<Quarter['state'], string> = { filed: 'Đã nộp', open: 'Đang tính', due: 'Tới kỳ nộp', late: 'Quá hạn', future: 'Chưa tới', none: 'Không ghi sổ' };

function FileSheet({ q, onClose }: { q: Quarter; onClose: () => void }) {
  const s = S.useStore(), [acc, setAcc] = useState(s.accounts.at(-1)!.id);
  return (
    <Sheet title={`Đã nộp thuế quý ${q.q}?`} onClose={onClose}>
      <p className="muted">App chưa nối eTax. Bạn nộp trên eTax Mobile, xong thì gạt để sổ ghi lại khoản này.</p>
      <strong className="huge center">{vnd(q.owe)}</strong>
      {q.owe > 0 && <div className="chips" role="group" aria-label="Trả từ">{s.accounts.map((a) => <Chip key={a.id} on={acc === a.id} onClick={() => setAcc(a.id)}>{a.name}</Chip>)}</div>}
      <Swipe label="Gạt để ghi đã nộp" onDone={() => { const u = S.markFiled(q.key, q.owe, acc); toast(`Xong thuế quý ${q.q}`, u); onClose(); }} />
    </Sheet>
  );
}
function Compare() {
  const s = S.useStore(), x = totals(yearTxns(s)), n = Math.max(1, Math.min(365, daysBetween(`${s.year}-01-01`, today()) + 1)), k = 365 / n;
  const rev = Object.fromEntries(GROUP_KEYS.map((g) => [g, x.rev[g] * k])) as Rev, R = sumRev(rev), base = cfgOf(s), exp = Math.max(s.biz.expected, 0);
  const a = calcTax(rev, 0, { ...base, method: 'revenue', expected: exp }), b = calcTax(rev, x.costDoc * k, { ...base, method: 'income', expected: exp }), full = calcTax(rev, x.cost * k, { ...base, method: 'income', expected: exp });
  const ok = methodAllowed(R, { ...base, expected: exp }), cur = taxOf(s, yearTxns(s)).method, best: Method = ok && a.total <= b.total ? 'revenue' : 'income', max = Math.max(a.total, b.total, 1), gain = b.total - full.total;
  if (!a.liable || !R) return null;
  const card = (m: Method, t: typeof a, off = false) => (
    <button type="button" className="method" aria-pressed={cur === m} disabled={off} onClick={() => { if (cur !== m) { const prev = s.biz.method; S.setMethod(m); toast(`Đã đổi sang tính ${METHOD[m].toLowerCase()}`, () => S.setMethod(prev)); } }}>
      <span className="method-h"><b>{METHOD[m]}</b>{!off && best === m && <em>Lợi hơn</em>}</span><strong>{off ? 'Không áp dụng' : short(t.total)}</strong>
      {!off && <span className="mbar"><i className="vat" style={{ flexGrow: t.vat / max }} /><i className="pit" style={{ flexGrow: t.pit / max }} /><i style={{ flexGrow: 1 - t.total / max }} /></span>}
      <small>{off ? 'Doanh thu dự kiến trên 3 tỷ' : `GTGT ${short(t.vat)}, TNCN ${short(t.pit)}`}</small></button>);
  return (
    <section className="cmp"><h2>{ok ? `Tính ${METHOD[best].toLowerCase()} lợi hơn ${short(Math.abs(a.total - b.total))}` : 'Hộ trên 3 tỷ tính theo lợi nhuận'}</h2><p className="muted">Ước cả năm, nếu bán và chi như từ đầu năm tới nay.</p>
      <div className="methods">{card('revenue', a, !ok)}{card('income', b)}</div>
      {gain > 0 && <p className="note">Có {short(x.cost - x.costDoc)} chi phí thiếu chứng từ. Gom đủ thì cách tính theo lợi nhuận giảm thêm {short(gain)}. <a href="#/app/giao-dich">Xem các khoản này</a></p>}
      <p className="fine">Đổi cách tính ở đây là để thử. Ngoài đời phải đăng ký với cơ quan thuế và giữ ổn định, thường là 2 năm.</p></section>
  );
}
export function Tax() {
  const s = S.useStore(), qs = useMemo(() => quarters(s), [s]), tax = taxOf(s, yearTxns(s)), months = useMemo(() => monthly(s), [s]);
  const init = (qs.find((q) => q.state === 'late' || q.state === 'due') ?? qs.find((q) => q.state === 'open') ?? qs[3]).q, [sel, setSel] = useState(init), [file, setFile] = useState(false), q = qs[sel - 1], x = totals(q.txns);
  const paid = yearTxns(s).filter((t) => t.cat === 'tax').reduce((a, t) => a + t.amount, 0), rest = tax.total - paid;
  const share = months.map((m, i) => Math.max(0, m.tax - (i ? months[i - 1].tax : 0))), top = Math.max(1, ...share), prev = sel > 1 ? qs[sel - 2].tax : null, dPit = q.tax.pitGross - (prev?.pitGross ?? 0), dCut = q.tax.cut - (prev?.cut ?? 0);
  const lines: [string, number][] = [['Doanh thu', q.revenue], ...GROUP_KEYS.filter((g) => x.rev[g] && q.tax.liable).map((g): [string, number] => [`GTGT ${pct(GROUPS[g].vat)}, ${GROUPS[g].label.toLowerCase()}`, x.rev[g] * GROUPS[g].vat]), ...(q.tax.liable ? [[q.tax.method === 'revenue' ? 'TNCN trên phần vượt 1 tỷ' : `TNCN ${pct(incomeRate(Math.max(q.tax.revenue, s.biz.expected)))} trên lợi nhuận`, dPit] as [string, number]] : []), ...(dCut ? [['Giảm 30% TNCN', -dCut] as [string, number]] : [])];
  const years = [...new Set([...s.txns.map((t) => +t.date.slice(0, 4)), +today().slice(0, 4)])].sort();
  return (
    <Page title="Thuế" sub={tax.liable ? `Đang tính ${METHOD[tax.method].toLowerCase()}` : 'Chưa quá 1 tỷ, chưa phải nộp'} actions={years.length > 1 && <select aria-label="Năm thuế" value={s.year} onChange={(e) => S.set({ year: +e.target.value })}>{years.map((y) => <option key={y} value={y}>Năm {y}</option>)}</select>}>
      <section className="tax-top"><Slice size={300} fill={share.map((v) => v / top)} now={+today().slice(0, 4) === s.year ? +today().slice(5, 7) - 1 : -1} label="Mỗi múi là số thuế phát sinh trong một tháng" />
        <div><p>Thuế lũy kế năm {s.year}</p><strong className="huge"><Roll value={tax.total} /></strong><dl><div><dt>Đã nộp</dt><dd>{vnd(paid)}</dd></div><div><dt>{rest < 0 ? 'Nộp dư' : 'Còn phải nộp'}</dt><dd>{vnd(Math.abs(rest))}</dd></div><div><dt>Trên mỗi 100.000đ bán ra</dt><dd>{vnd(tax.revenue ? (tax.total / tax.revenue) * 1e5 : 0)}</dd></div></dl>
          {!tax.liable && <p className="on-note">Còn {short(FREE - tax.revenue)} nữa là tới mốc 1 tỷ. Qua mốc, thuế GTGT tính trên toàn bộ doanh thu, ước {short(FREE * GROUPS[s.biz.group].vat)}. Dù chưa phải nộp, vẫn cần thông báo doanh thu trước 31/01/{s.year + 1}.</p>}
          {tax.forced && <p className="on-note">Doanh thu trên 3 tỷ nên app tự tính theo lợi nhuận.</p>}</div></section>
      <section><h2>Từng quý</h2>
        <div className="qs" role="group" aria-label="Chọn quý">{qs.map((v) => <button type="button" key={v.key} aria-pressed={v.q === sel} className={v.state} onClick={() => setSel(v.q)}><span>Quý {v.q}</span><b>{v.state === 'future' || v.state === 'none' ? '…' : short(v.owe)}</b><small>{v.state === 'filed' && <Check />}{STATE[v.state]}</small></button>)}</div>
        <AnimatePresence mode="wait"><motion.div key={sel} className="draft" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
          <div className="draft-h"><h3>Số liệu để điền tờ khai 01/CNKD, quý {q.q}/{s.year}</h3><p>Hạn {dmy(q.due)}{['open', 'due'].includes(q.state) && `, còn ${daysBetween(today(), q.due)} ngày`}</p></div>
          <ul className="lines">{lines.map(([l, v]) => <li key={l}><span>{l}</span><b>{v < 0 ? '−' : ''}{vnd(Math.abs(v))}</b><button type="button" className="icon-btn" aria-label={`Chép ${l}`} onClick={() => copy(nf(Math.abs(v)).replace(/\./g, ''), `Đã chép ${l}`)}><Copy /></button></li>)}
            <li className="total"><span>{q.owe < 0 ? 'Được bù trừ kỳ sau' : 'Phải nộp'}</span><b>{vnd(Math.abs(q.owe))}</b><button type="button" className="icon-btn" aria-label="Chép số phải nộp" onClick={() => copy(String(Math.abs(q.owe)), 'Đã chép số phải nộp')}><Copy /></button></li></ul>
          <div className="row-btns"><Btn onClick={() => go('/app/ho-so')}><FolderArchive />Đóng gói hồ sơ</Btn>{q.state === 'filed' ? <span className="ok"><Check />Đã ghi nộp</span> : <Btn kind="main" disabled={q.state === 'future' || q.state === 'open' || q.state === 'none'} onClick={() => setFile(true)}>{q.state === 'open' ? `Nộp được từ ${dm(addDays(q.to, 1))}` : 'Ghi đã nộp'}</Btn>}</div>
        </motion.div></AnimatePresence></section>
      <Compare />
      <p className="fine">{Math.max(tax.revenue, s.biz.expected) > MONTHLY && 'Hộ trên 50 tỷ khai theo tháng, hạn ngày 20 tháng sau; bản demo gộp theo quý. '}{tax.method === 'income' && tax.liable && `Tính theo lợi nhuận thì quyết toán năm trước 31/3/${s.year + 1}. `}Số trong app để tham khảo. Hãy đối chiếu với kế toán hoặc cơ quan thuế trước khi nộp.</p>
      {file && <FileSheet q={q} onClose={() => setFile(false)} />}
    </Page>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import QR from 'qrcode';
import { motion } from 'motion/react';
import { Camera, Check, Copy, FileUp, ReceiptText, Trash2 } from 'lucide-react';
import type { Cat, Group, Txn } from '../core/types';
import * as S from '../core/store';
import { CATS, CAT_KEYS, frequent, isCost, left, nameOf, runningTax, taxUntil, yearTxns } from '../core/select';
import { GROUPS, GROUP_KEYS } from '../core/tax';
import { addDays, daysBetween, dmy, today, uid, vnd } from '../core/format';
import { BANKS, vietQR } from '../core/vietqr';
import { getFile, putFile, shrink, download } from '../core/files';
import { commit, readFile, SAMPLE_BANK, SAMPLE_KIOT, type Parsed } from '../core/importer';
import { Btn, Chip, Field, Money, Roll, Seg, Sheet, Slice, Swipe, Toggle } from './kit';
import { openSheet, toast, useUi } from './ui';

export const copy = async (t: string, msg = 'Đã chép') => { try { await navigator.clipboard.writeText(t); toast(msg); } catch { toast('Trình duyệt không cho chép, hãy bôi đen để chép tay'); } };
const close = () => openSheet(null);

export function Sheets() {
  const { sheet } = useUi(); if (!sheet) return null;
  switch (sheet.k) {
    case 'add': return <Add cat={sheet.cat} />;
    case 'txn': return <Detail id={sheet.id} key={sheet.id} />;
    case 'pay': return <Pay id={sheet.id} />;
    case 'remind': return <Remind id={sheet.id} />;
    case 'order': return <Order />;
    case 'import': return <Import />;
  }
}
const Names = () => <datalist id="names">{S.get().contacts.map((c) => <option key={c.id} value={c.nick || c.name} />)}</datalist>;

/* ---------- Ghi giao dịch: điểm nhấn của app ---------- */
const COSTS: Cat[] = ['cogs', 'wage', 'rent', 'utility', 'transport', 'other_cost', 'personal'];
function Add({ cat: first }: { cat?: Cat }) {
  const s = S.useStore();
  const [side, setSide] = useState<'in' | 'out'>(first && CATS[first].dir < 0 ? 'out' : 'in'), [cat, setCat] = useState<Cat>(first && CATS[first].dir < 0 ? first : 'cogs');
  const [amount, setAmount] = useState(0), [desc, setDesc] = useState(''), [who, setWho] = useState(''), [acc, setAcc] = useState(s.accounts[0].id), [group, setGroup] = useState<Group>(s.biz.group);
  const [doc, setDoc] = useState(false), [date, setDate] = useState(today()), [due, setDue] = useState(addDays(today(), 14)), [res, setRes] = useState<null | { t: Txn; before: number; after: number }>(null), [shown, setShown] = useState(0);
  const real: Cat = side === 'in' ? 'sale' : cat, credit = acc === 'debt', canCredit = side === 'in' || cat === 'cogs';
  const why = !amount ? 'Nhập số tiền để gạt' : credit && !who.trim() ? 'Ghi nợ thì cần tên' : !date || date > today() ? 'Kiểm tra lại ngày' : '';
  const often = useMemo(() => frequent(S.get(), side === 'in' ? ['sale'] : [cat]), [side, cat]);
  const save = () => {
    const before = taxUntil(S.get(), today()).total;
    const t = S.addTxn({ cat: real, amount, desc: desc.trim() || (side === 'in' ? 'Bán hàng' : CATS[cat].label), acc, group: side === 'in' ? group : undefined, contact: S.contactId(who), doc, date, due });
    const after = taxUntil(S.get(), today()).total;
    setShown(before); setRes({ t, before, after }); setTimeout(() => setShown(after), 260);
  };
  const again = () => { setRes(null); setAmount(0); setDesc(''); setWho(''); setDoc(false); if (credit) setAcc(s.accounts[0].id); };
  if (res) {
    const d = res.after - res.before, y = taxUntil(S.get(), today());
    return (
      <Sheet title="Đã ghi sổ" onClose={close}>
        <motion.div className="result" initial={{ clipPath: 'circle(0% at 90% 100%)' }} animate={{ clipPath: 'circle(150% at 90% 100%)' }} transition={{ duration: 0.5, ease: [0.3, 0.7, 0.2, 1] }}>
          <Slice size={190} fill={Array(12).fill(1)} /><p>Thuế lũy kế năm nay</p><strong className="huge"><Roll value={shown} /></strong>
          <p className="delta">{d ? <><b>{d > 0 ? '+' : '−'}{vnd(Math.abs(d))}</b> từ giao dịch này</> : !y.liable ? 'Chưa tới mốc 1 tỷ nên chưa phải nộp' : 'Giao dịch này không làm đổi số thuế'}</p>
        </motion.div>
        <p className="done-line"><Check />{CATS[res.t.cat].label} {vnd(res.t.amount)}{res.t.acc === 'debt' && `, ghi nợ ${nameOf(s, res.t.contact)}`}</p>
        <div className="row-btns">
          {res.t.cat === 'sale' && !res.t.doc && y.liable && <Btn onClick={() => { S.askInvoice(res.t, nameOf(s, res.t.contact) || res.t.desc); toast('Đã gửi yêu cầu xuất hóa đơn'); close(); }}><ReceiptText />Nhờ xuất hóa đơn</Btn>}
          <Btn onClick={again}>Ghi tiếp</Btn><Btn kind="main" onClick={close}>Xong</Btn>
        </div>
      </Sheet>
    );
  }
  return (
    <Sheet title="Ghi giao dịch" onClose={close}>
      <Names />
      <Seg label="Loại" value={side} set={(v) => { setSide(v); if (v === 'out' && cat !== 'cogs' && credit) setAcc(s.accounts[0].id); }} items={[['in', 'Bán hàng'], ['out', 'Chi tiền']]} />
      <Money big autoFocus label="Số tiền" value={amount} set={setAmount} />
      {side === 'out' && <div className="chips" role="group" aria-label="Nhóm chi">{COSTS.map((c) => <Chip key={c} on={cat === c} onClick={() => { setCat(c); if (c !== 'cogs' && credit) setAcc(s.accounts[0].id); }}>{CATS[c].label}</Chip>)}</div>}
      <div className="chips" role="group" aria-label="Tài khoản">{s.accounts.map((a) => <Chip key={a.id} on={acc === a.id} onClick={() => setAcc(a.id)}>{a.name}</Chip>)}{canCredit && <Chip on={credit} onClick={() => setAcc('debt')}>{side === 'in' ? 'Khách nợ' : 'Mua nợ'}</Chip>}</div>
      {often.length > 0 && <div className="quick"><span>Hay ghi, bấm để điền</span><div className="chips" role="group" aria-label="Hay ghi">{often.map((o) => <Chip key={o.desc} on={desc === o.desc} onClick={() => { setDesc(o.desc); if (!amount) setAmount(o.last.amount); }}>{o.desc}</Chip>)}</div></div>}
      <div className="two">
        <Field label="Nội dung"><input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={side === 'in' ? 'Bán hàng' : CATS[cat].label} /></Field>
        <Field label={side === 'in' ? 'Khách' : 'Người nhận'}><input list="names" value={who} onChange={(e) => setWho(e.target.value)} placeholder={credit ? 'Bắt buộc khi ghi nợ' : 'Không bắt buộc'} /></Field>
        <Field label="Ngày"><input type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        {credit ? <Field label="Hẹn trả"><input type="date" min={date} value={due} onChange={(e) => setDue(e.target.value)} /></Field>
          : side === 'in' ? <Field label="Ngành"><select value={group} onChange={(e) => setGroup(e.target.value as Group)}>{GROUP_KEYS.map((g) => <option key={g} value={g}>{GROUPS[g].label}</option>)}</select></Field> : <span />}
      </div>
      {(side === 'in' || isCost(cat)) && <Toggle on={doc} set={setDoc}>{side === 'in' ? 'Đã xuất hóa đơn' : 'Có hóa đơn, chứng từ'}</Toggle>}
      <div className="stick"><Swipe label={why || 'Gạt để lưu và xem thuế'} disabled={!!why} onDone={save} /></div>
    </Sheet>
  );
}

/* ---------- Chi tiết giao dịch ---------- */
function Photo({ id }: { id: string }) {
  const [u, setU] = useState('');
  useEffect(() => { let url = ''; getFile(id).then((b) => { if (b) setU((url = URL.createObjectURL(b))); }).catch(() => {}); return () => URL.revokeObjectURL(url); }, [id]);
  return u ? <a href={u} target="_blank" rel="noreferrer"><img src={u} alt="Ảnh chứng từ" /></a> : <span className="ph" />;
}
function Detail({ id }: { id: string }) {
  const s = S.useStore(), t = s.txns.find((x) => x.id === id), inp = useRef<HTMLInputElement>(null), [amount, setAmount] = useState(t?.amount ?? 0);
  const tax = useMemo(() => t && runningTax(s, +t.date.slice(0, 4)).get(id), [s, id]);
  useEffect(() => { if (!t) close(); }, [!t]);
  if (!t) return null;
  const up = (p: Partial<Txn>) => S.updateTxn(id, p), dir = CATS[t.cat].dir, locked = !!t.debt || t.cat === 'tax' || t.acc === 'debt';
  const pending = s.tickets.some((k) => k.txn === id && k.status !== 'done');
  const photo = async (f?: File) => {
    if (!f) return;
    try { const k = uid(); await putFile(k, await shrink(f)); up({ files: [...(t.files ?? []), k], doc: true }); toast('Đã lưu ảnh chứng từ'); } catch { toast('Không đọc được ảnh này, hãy thử ảnh JPG hoặc PNG'); }
  };
  return (
    <Sheet title={CATS[t.cat].label} onClose={close}>
      <div className="d-top"><Money big label="Số tiền" value={amount} set={(n) => { setAmount(n); if (n) up({ amount: n }); }} />
        {tax && <p className="lk-line"><Slice size={22} fill={Array(6).fill(1)} />Thuế lũy kế sau giao dịch này <b><Roll value={tax.after} /></b></p>}</div>
      {!t.reviewed && <div className="ask-box"><p>App đoán đây là <b>{CATS[t.cat].label}</b>. Đúng không?</p><Btn kind="main" onClick={() => { up({ reviewed: true }); toast('Đã xác nhận'); close(); }}><Check />Đúng rồi</Btn></div>}
      <div className="two">
        <Field label="Nhóm" hint={locked ? 'Gắn với công nợ hoặc thuế nên không đổi nhóm được' : undefined}><select value={t.cat} disabled={locked} onChange={(e) => up({ cat: e.target.value as Cat, reviewed: true })}>{CAT_KEYS.filter((c) => CATS[c].dir === dir && (c === t.cat || !['debt_in', 'debt_out', 'tax', 'move_in', 'move_out'].includes(c) || t.source !== 'manual')).map((c) => <option key={c} value={c}>{CATS[c].label}</option>)}</select></Field>
        {t.cat === 'sale' ? <Field label="Ngành"><select value={t.group} onChange={(e) => up({ group: e.target.value as Group })}>{GROUP_KEYS.map((g) => <option key={g} value={g}>{GROUPS[g].label}</option>)}</select></Field> : <span />}
        <Field label="Nội dung"><input value={t.desc} onChange={(e) => up({ desc: e.target.value })} /></Field>
        <Field label="Ngày"><input type="date" max={today()} value={t.date} onChange={(e) => e.target.value && e.target.value <= today() && up({ date: e.target.value })} /></Field>
      </div>
      {(t.cat === 'sale' || isCost(t.cat)) && <Toggle on={t.doc} set={(doc) => up({ doc })}>{t.cat === 'sale' ? 'Đã có hóa đơn' : 'Có hóa đơn, chứng từ'}</Toggle>}
      <div className="photos">{t.files?.map((f) => <Photo key={f} id={f} />)}<button type="button" onClick={() => inp.current?.click()}><Camera />Thêm ảnh chứng từ</button><input ref={inp} hidden type="file" accept="image/*" onChange={(e) => { photo(e.target.files?.[0]); e.target.value = ''; }} /></div>
      <div className="row-btns">
        <Btn kind="danger" onClick={() => { const u = S.removeTxn(id); toast('Đã xóa giao dịch', u); close(); }}><Trash2 />Xóa</Btn>
        {t.cat === 'sale' && !t.doc && <Btn disabled={pending} onClick={() => { S.askInvoice(t, nameOf(s, t.contact) || t.desc); toast('Đã gửi yêu cầu xuất hóa đơn'); }}><ReceiptText />{pending ? 'Đang xử lý hóa đơn' : 'Nhờ xuất hóa đơn'}</Btn>}
        <Btn kind="ink" onClick={close}>Xong</Btn>
      </div>
    </Sheet>
  );
}

/* ---------- Công nợ ---------- */
function Pay({ id }: { id: string }) {
  const s = S.useStore(), d = s.debts.find((x) => x.id === id)!, [a, setA] = useState(left(d)), [acc, setAcc] = useState(s.accounts.at(-1)!.id), rest = left(d) - a, who = nameOf(s, d.contact);
  return (
    <Sheet title={`${d.kind === 'in' ? 'Thu nợ' : 'Trả nợ'} ${who}`} onClose={close}>
      <p className="muted">{d.note}. Còn {vnd(left(d))}.</p><Money big autoFocus label="Số tiền" value={a} set={setA} />
      <div className="chips"><Chip on={a === left(d)} onClick={() => setA(left(d))}>Trả hết</Chip><Chip on={a === Math.round(left(d) / 2)} onClick={() => setA(Math.round(left(d) / 2))}>Một nửa</Chip></div>
      <div className="chips" role="group" aria-label="Tài khoản">{s.accounts.map((x) => <Chip key={x.id} on={acc === x.id} onClick={() => setAcc(x.id)}>{x.name}</Chip>)}</div>
      <p className="note">{rest < 0 ? `Nhiều hơn số còn nợ ${vnd(-rest)}.` : rest ? `Sau lần này còn ${vnd(rest)}.` : 'Sau lần này là hết nợ.'} {d.kind === 'in' && 'Doanh thu đã ghi lúc bán, nên thu nợ không làm tăng thuế.'}</p>
      <div className="stick"><Swipe label={!a || rest < 0 ? 'Kiểm tra lại số tiền' : d.kind === 'in' ? 'Gạt để ghi đã thu' : 'Gạt để ghi đã trả'} disabled={!a || rest < 0} onDone={() => { const u = S.payDebt(d, a, acc); toast(`${d.kind === 'in' ? 'Đã thu' : 'Đã trả'} ${vnd(a)}`, u); close(); }} /></div>
    </Sheet>
  );
}
function Remind({ id }: { id: string }) {
  const s = S.useStore(), d = s.debts.find((x) => x.id === id)!, c = s.contacts.find((x) => x.id === d.contact), bank = s.accounts.find((a) => a.kind === 'bank' && a.number && a.bank), late = daysBetween(d.due, today());
  const [tone, setTone] = useState<'soft' | 'firm'>('soft'), [qr, setQr] = useState('');
  const text = tone === 'soft'
    ? `Chào ${c?.name ?? 'anh/chị'}, ${s.biz.name} nhắc nhẹ khoản ${vnd(left(d))} của đơn "${d.note}"${late > 0 ? ` đã tới hẹn ngày ${dmy(d.due)}` : ` hẹn ngày ${dmy(d.due)}`}. Khi nào tiện thì chuyển giúp nhé. Cảm ơn nhiều ạ!`
    : `Kính gửi ${c?.name ?? 'quý khách'}, khoản ${vnd(left(d))} của đơn "${d.note}" ${late > 0 ? `đã quá hạn ${late} ngày (hạn ${dmy(d.due)})` : `đến hạn ngày ${dmy(d.due)}`}. Mong quý khách thanh toán sớm. Trân trọng, ${s.biz.name}.`;
  useEffect(() => { if (bank) QR.toString(vietQR(bank.bank!, bank.number!, left(d), `Tra no ${d.id}`), { type: 'svg', margin: 1, color: { dark: '#14211b', light: '#ffffff' } }).then((x) => setQr('data:image/svg+xml;utf8,' + encodeURIComponent(x))); }, [id]);
  return (
    <Sheet title={`Nhắc nợ ${nameOf(s, d.contact)}`} onClose={close}>
      <Seg label="Giọng" value={tone} set={setTone} items={[['soft', 'Nhẹ nhàng'], ['firm', 'Trang trọng']]} />
      <blockquote className="msg">{text}</blockquote>
      {qr && <div className="qr"><img src={qr} alt={`Mã QR chuyển ${vnd(left(d))}`} /><p><b>{bank!.bank}</b><br />{bank!.number}<br />{vnd(left(d))}{s.demo && <em>Mã mẫu, số tài khoản không có thật</em>}</p></div>}
      <div className="row-btns">{'share' in navigator && <Btn onClick={() => navigator.share({ text }).catch(() => {})}>Chia sẻ</Btn>}<Btn kind="main" onClick={() => copy(text, 'Đã chép tin nhắn')}><Copy />Chép tin nhắn</Btn></div>
    </Sheet>
  );
}

/* ---------- Lệnh thanh toán ---------- */
function Order() {
  const s = S.useStore(), [name, setName] = useState(''), [bank, setBank] = useState('Vietcombank'), [no, setNo] = useState(''), [a, setA] = useState(0), [note, setNote] = useState(''), [cat, setCat] = useState<Cat>('cogs');
  const accs = s.accounts.filter((x) => x.kind === 'bank'), why = !a ? 'Nhập số tiền' : !name.trim() ? 'Nhập người nhận' : !/^\d{6,19}$/.test(no) ? 'Số tài khoản từ 6 đến 19 chữ số' : '';
  return (
    <Sheet title="Nhờ soạn lệnh chuyển tiền" onClose={close}>
      <Names /><Money big autoFocus label="Số tiền" value={a} set={setA} />
      <div className="two">
        <Field label="Người nhận"><input list="names" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Ngân hàng"><select value={bank} onChange={(e) => setBank(e.target.value)}>{Object.keys(BANKS).map((b) => <option key={b}>{b}</option>)}</select></Field>
        <Field label="Số tài khoản"><input inputMode="numeric" value={no} onChange={(e) => setNo(e.target.value.replace(/\D/g, ''))} /></Field>
        <Field label="Khoản chi"><select value={cat} onChange={(e) => setCat(e.target.value as Cat)}>{COSTS.map((c) => <option key={c} value={c}>{CATS[c].label}</option>)}</select></Field>
      </div>
      <Field label="Nội dung"><input value={note} onChange={(e) => setNote(e.target.value)} placeholder={`Trả ${name || 'tiền hàng'}`} /></Field>
      <p className="note">Nhân viên chỉ soạn lệnh. Tiền chỉ đi khi bạn tự gạt duyệt. Bản demo không chuyển tiền thật.</p>
      <Btn kind="main" className="full" disabled={!!why} onClick={() => { S.askPayment({ title: note.trim() || `Trả ${name.trim()}`, amount: a, payee: { name: name.trim(), bank, number: no }, cat, acc: accs[0]?.id }); toast('Đã gửi, nhân viên đang soạn lệnh'); close(); }}>{why || 'Gửi yêu cầu'}</Btn>
    </Sheet>
  );
}

/* ---------- Nhập file ---------- */
const FIELD: Record<string, string> = { date: 'Ngày', amount: 'Số tiền', credit: 'Tiền vào', debit: 'Tiền ra', paid: 'Khách đã trả', contact: 'Khách', desc: 'Nội dung', code: 'Mã' };
function Import() {
  const [p, setP] = useState<Parsed | null>(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [over, setOver] = useState(false), inp = useRef<HTMLInputElement>(null);
  const take = async (f?: File) => { if (!f) return; setErr(''); setBusy(true); try { setP(await readFile(f)); } catch (e) { setP(null); setErr(e instanceof Error && /[à-ỹ]/i.test(e.message) ? e.message : 'File này hỏng hoặc không phải Excel, CSV.'); } setBusy(false); };
  const fresh = p?.rows.filter((r) => !r.dup) ?? [];
  return (
    <Sheet title="Lấy dữ liệu từ file" onClose={close} wide>
      {!p && <>
        <button type="button" className={'drop' + (over ? ' over' : '')} onClick={() => inp.current?.click()} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}>
          <FileUp /><b>{busy ? 'Đang đọc file' : 'Chọn hoặc thả file Excel, CSV'}</b><span>File đơn hàng từ app bán hàng như KiotViet, hoặc sao kê ngân hàng</span></button>
        <input ref={inp} hidden type="file" accept=".xlsx,.csv,.txt" onChange={(e) => { take(e.target.files?.[0]); e.target.value = ''; }} />
        {err && <p className="err" role="alert">{err}</p>}
        <p className="muted">Chưa có file? Thử với file mẫu: <button type="button" className="link" onClick={() => take(new File([SAMPLE_KIOT], 'a.csv'))}>đơn bán hàng</button> hoặc <button type="button" className="link" onClick={() => take(new File([SAMPLE_BANK], 'b.csv'))}>sao kê ngân hàng</button>. <button type="button" className="link" onClick={() => download(SAMPLE_KIOT, 'mau-don-ban-hang.csv', 'text/csv')}>Tải mẫu về xem</button></p>
      </>}
      {p && <>
        <p className="imp-sum"><b>{fresh.length}</b> dòng mới từ <b>{p.kind}</b>{p.rows.length > fresh.length && `, bỏ ${p.rows.length - fresh.length} dòng đã có`}{p.bad > 0 && `, bỏ ${p.bad} dòng thiếu ngày hoặc số tiền`}</p>
        <p className="muted">Cột đã nhận: {Object.entries(p.map).map(([k, v]) => `${FIELD[k]} ← "${v}"`).join(', ')}</p>
        <div className="scroll"><table><thead><tr><th>Ngày</th><th>Nội dung</th><th>Nhóm</th><th className="n">Số tiền</th></tr></thead><tbody>
          {p.rows.slice(0, 40).map((r, i) => <tr key={i} className={r.dup ? 'dup' : ''}><td>{dmy(r.date)}</td><td>{r.desc}{r.contact && <small>{r.contact}</small>}{r.dup && <small>Đã có trong sổ</small>}{r.paid !== undefined && r.paid < r.amount && r.contact && <small>Còn nợ {vnd(r.amount - r.paid)}</small>}</td><td>{CATS[r.cat].label}{!r.sure && <small>Cần xem</small>}</td><td className="n">{CATS[r.cat].dir > 0 ? '+' : '−'}{vnd(r.amount)}</td></tr>)}
        </tbody></table></div>
        <div className="row-btns stick"><Btn onClick={() => setP(null)}>Chọn file khác</Btn><Btn kind="main" disabled={!fresh.length} onClick={() => { const u = commit(p); toast(`Đã thêm ${fresh.length} giao dịch`, u); close(); }}>Thêm {fresh.length} dòng vào sổ</Btn></div>
      </>}
    </Sheet>
  );
}
export const unInvoiced = () => yearTxns(S.get()).filter((t) => t.cat === 'sale' && !t.doc);

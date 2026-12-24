import { useState } from 'react';
import { ArrowRight, FileDown, FileUp, RotateCcw } from 'lucide-react';
import * as S from '../core/store';
import { makeDemo } from '../core/demo';
import { yearWorkbook } from '../core/excel';
import { download } from '../core/files';
import { MODELS, SCALES, modelOf, scaleIndex } from '../core/models';
import { GROUPS, GROUP_KEYS } from '../core/tax';
import { strip } from '../core/format';
import type { Group, State } from '../core/types';
import { BANKS } from '../core/vietqr';
import { Btn, Field, Money, Page, Seg } from '../ui/kit';
import { go, openSheet, toast } from '../ui/ui';
export function More() {
  const s = S.useStore(), [busy, setBusy] = useState(false), bank = s.accounts.find((a) => a.kind === 'bank'), acc = (id: string, p: object) => S.set((x) => ({ accounts: x.accounts.map((a) => (a.id === id ? { ...a, ...p } : a)) }));
  const excel = async () => { setBusy(true); try { download((await yearWorkbook(s)) as BlobPart, `So-${s.year}-${strip(s.biz.name).replace(/[^a-z0-9]+/gi, '-')}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); toast('Đã tải file Excel'); } catch { toast('Chưa tạo được file, hãy thử lại'); } setBusy(false); };
  return (
    <Page title="Thêm">
      <nav className="more-nav" aria-label="Trang khác">{[['/app/cong-no', 'Công nợ'], ['/app/ho-so', 'Hồ sơ thuế'], ['/app/bao-cao', 'Báo cáo'], ['/app/dich-vu', 'Dịch vụ']].map(([h, t]) => <a key={h} href={'#' + h}>{t}<ArrowRight aria-hidden="true" /></a>)}</nav>
      <section className="set"><h2>Dữ liệu</h2><div className="data-row"><div><b>Cả năm ra một file Excel</b><p>Thu chi, công nợ, thuế từng quý và sổ kế toán, có sẵn công thức.</p><Btn kind="main" disabled={busy} onClick={excel}><FileDown />{busy ? 'Đang tạo' : `Tải Excel ${s.year}`}</Btn></div><div><b>Lấy dữ liệu đang có</b><p>File đơn hàng từ app bán hàng như KiotViet, hoặc sao kê ngân hàng.</p><Btn onClick={() => openSheet({ k: 'import' })}><FileUp />Chọn file</Btn></div></div></section>
      <section className="set"><h2>Cửa hàng</h2><div className="two">
        <Field label="Tên"><input value={s.biz.name} maxLength={60} onChange={(e) => S.setBiz({ name: e.target.value })} /></Field>
        <Field label="Mã số thuế"><input inputMode="numeric" value={s.biz.taxCode} onChange={(e) => S.setBiz({ taxCode: e.target.value.replace(/[^\d-]/g, '').slice(0, 14) })} /></Field>
        <Field label="Ngành chính" hint="Áp dụng cho đơn mới"><select value={s.biz.group} onChange={(e) => S.setBiz({ group: e.target.value as Group })}>{GROUP_KEYS.map((g) => <option key={g} value={g}>{GROUPS[g].label}</option>)}</select></Field>
        <Field label="Doanh thu dự kiến" hint="Quyết định cách tính thuế"><select value={scaleIndex(s.biz.expected)} onChange={(e) => { const v = SCALES[+e.target.value].v; S.setBiz({ expected: v, ...(v > 3e9 ? { method: 'income' as const } : {}) }); }}>{SCALES.map((x, i) => <option key={x.v} value={i}>{x.label}</option>)}</select></Field></div></section>
      <section className="set"><h2>Tiền lúc bắt đầu ghi sổ</h2><div className="two">{s.accounts.map((a) => <div className="field" key={a.id}><span className="field-l">{a.name}</span><Money label={`Số dư đầu ${a.name}`} value={a.opening} set={(n) => acc(a.id, { opening: n })} /></div>)}
        {bank && <><Field label="Ngân hàng nhận tiền"><select value={bank.bank ?? ''} onChange={(e) => acc(bank.id, { bank: e.target.value, name: e.target.value || bank.name })}><option value="">Chưa chọn</option>{Object.keys(BANKS).map((b) => <option key={b}>{b}</option>)}</select></Field><Field label="Số tài khoản" hint="Dùng để tạo mã QR khi nhắc nợ"><input inputMode="numeric" value={bank.number ?? ''} onChange={(e) => acc(bank.id, { number: e.target.value.replace(/\D/g, '').slice(0, 19) })} /></Field></>}</div></section>
      <section className="set"><h2>Giao diện</h2><Seg label="Màu nền" value={s.theme} set={(theme: State['theme']) => S.set({ theme })} items={[['auto', 'Theo máy'], ['light', 'Sáng'], ['dark', 'Tối']]} /></section>
      <section className="set"><h2>Đổi mô hình mẫu</h2><p className="muted">Thay toàn bộ sổ bằng dữ liệu mẫu của ngành khác.</p><div className="row-btns"><select aria-label="Mô hình" value={s.biz.model} onChange={(e) => { const m = modelOf(e.target.value); const u = S.undoable(() => S.set(makeDemo({ name: `${m.name} Quýt`, model: m.id, group: m.group, expected: m.rev, method: 'revenue', taxCode: '' }, s.theme))); toast(`Đang xem sổ mẫu ${m.name.toLowerCase()}`, u); }}>{MODELS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select><Btn onClick={() => go('/bat-dau')}><RotateCcw />Tạo sổ mới</Btn></div></section>
      <p className="fine">Dữ liệu chỉ nằm trong trình duyệt trên máy này, chưa mã hóa và chưa sao lưu. Đây là bản chạy thử, đừng ghi dữ liệu thật quan trọng.</p>
    </Page>
  );
}

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Check, Coffee, Soup, CupSoda, Croissant, Store, Shirt, Sparkles, Smartphone, BrickWall, Apple, Pill, NotebookPen, Scissors, Flower2, Wrench, WashingMachine, BedDouble, Hammer, Spool, Truck } from 'lucide-react';
import { MODELS, SCALES, scaleIndex, modelOf } from '../core/models';
import { set, startFresh, useStore } from '../core/store';
import { makeDemo } from '../core/demo';
import { GROUPS } from '../core/tax';
import { pct, short } from '../core/format';
import { Btn, Field, Slice } from '../ui/kit';
import { go } from '../ui/ui';
import { BRAND } from '../core/brand';
const ICONS: Record<string, typeof Check> = { Coffee, Soup, CupSoda, Croissant, Store, Shirt, Sparkles, Smartphone, BrickWall, Apple, Pill, NotebookPen, Scissors, Flower2, Wrench, WashingMachine, BedDouble, Hammer, Spool, Truck };
export const ModelIcon = ({ name }: { name: string }) => { const I = ICONS[name] ?? Store; return <I aria-hidden="true" />; };
export function Onboard() {
  const s = useStore(), [step, setStep] = useState(0), [id, setId] = useState(''), [scale, setScale] = useState(1), [name, setName] = useState('');
  const m = modelOf(id), g = GROUPS[m.group];
  const pick = (x: string) => { setId(x); setScale(scaleIndex(modelOf(x).rev)); setTimeout(() => { setStep(1); scrollTo(0, 0); }, 180); };
  const biz = () => ({ name: name.trim() || `${m.name} Quýt`, model: m.id, group: m.group, expected: scaleIndex(m.rev) === scale ? m.rev : SCALES[scale].v, method: 'revenue' as const, taxCode: '' });
  const start = (demo: boolean) => { if (demo) set(makeDemo(biz(), s.theme)); else startFresh(biz()); go('/app'); };
  const back = () => (step ? setStep(step - 1) : go('/'));
  return (
    <main className="onb">
      <header><button type="button" className="icon-btn" aria-label="Quay lại" onClick={back}><ArrowLeft /></button><Slice size={44} fill={[0, 1, 2].map((i) => (i < step + 1 ? 1 : 0))} label={`Bước ${step + 1} trên 3`} /><span className="brand-t">{BRAND}</span></header>
      <AnimatePresence mode="wait">
        <motion.section key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.18 }}>
          {step === 0 && <><h1>Bạn đang bán gì?</h1><p>Mỗi ngành có tỷ lệ thuế riêng. Chọn cái gần nhất, sau này đổi được.</p>
            <div className="models">{MODELS.map((x) => <button type="button" key={x.id} aria-pressed={x.id === id} onClick={() => pick(x.id)}><ModelIcon name={x.icon} /><b>{x.name}</b></button>)}</div></>}
          {step === 1 && <><h1>Một năm bán khoảng bao nhiêu?</h1><p>Áng chừng là được. Con số này quyết định cách tính thuế và kỳ khai.</p>
            <div className="scales">{SCALES.map((x, i) => <button type="button" key={x.v} aria-pressed={i === scale} onClick={() => setScale(i)}><b>{x.label}</b><span>{x.hint}</span><Check /></button>)}</div>
            <Btn kind="main" className="full" onClick={() => setStep(2)}>Tiếp tục</Btn></>}
          {step === 2 && <><h1>Đặt tên cho sổ</h1><p>{m.name}, {SCALES[scale].label.toLowerCase()} mỗi năm. {scale ? `Thuế GTGT ${pct(g.vat)} doanh thu, thuế TNCN ${scale === 1 ? `${pct(g.pit)} phần vượt 1 tỷ` : 'tính trên lợi nhuận'}.` : 'Chưa phải nộp thuế, app sẽ báo khi bạn sắp chạm mốc.'}</p>
            <Field label="Tên cửa hàng"><input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={`${m.name} Quýt`} maxLength={60} /></Field>
            <div className="starts"><Btn kind="main" onClick={() => start(true)}>Xem thử với dữ liệu mẫu</Btn><Btn onClick={() => start(false)}>Bắt đầu sổ trống</Btn></div>
            <p className="note">Dữ liệu mẫu là một năm bán hàng dựng sẵn, khoảng {short(biz().expected)}. {s.ready && 'Sổ đang có trên máy này sẽ bị thay.'}</p></>}
        </motion.section>
      </AnimatePresence>
    </main>
  );
}

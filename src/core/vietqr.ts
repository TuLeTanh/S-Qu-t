import { strip } from './format';
export const BANKS: Record<string, string> = {
  Vietcombank: '970436', BIDV: '970418', VietinBank: '970415', Agribank: '970405', Techcombank: '970407',
  'MB Bank': '970422', ACB: '970416', VPBank: '970432', TPBank: '970423', Sacombank: '970403',
};
const tlv = (id: string, v: string) => id + String(v.length).padStart(2, '0') + v;
export function crc16(s: string) {
  let c = 0xffff;
  for (const ch of s) { c ^= ch.charCodeAt(0) << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; }
  return c.toString(16).toUpperCase().padStart(4, '0');
}
export function vietQR(bank: string, number: string, amount: number, note: string) {
  const memo = strip(note).replace(/[^A-Za-z0-9 ]/g, '').slice(0, 25).trim();
  const p = tlv('00', '01') + tlv('01', '12')
    + tlv('38', tlv('00', 'A000000727') + tlv('01', tlv('00', BANKS[bank] ?? '970436') + tlv('01', number)) + tlv('02', 'QRIBFTTA'))
    + tlv('53', '704') + tlv('54', String(Math.round(amount))) + tlv('58', 'VN') + (memo ? tlv('62', tlv('08', memo)) : '') + '6304';
  return p + crc16(p);
}

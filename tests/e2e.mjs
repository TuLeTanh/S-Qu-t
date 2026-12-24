// Chạy thật trên trình duyệt: npm run build, npm run preview -- --port 4173, rồi node tests/e2e.mjs
import { chromium } from 'playwright-core'; import { readFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { unzipSync, strFromU8 } from 'fflate';
const U = process.env.URL ?? 'http://localhost:4173/', b = await chromium.launch({ channel: 'msedge' }); let fail = 0;
const ok = (c, m, x = '') => { if (!c) fail++; console.log(c ? '  ok  ' : ' FAIL ', m, c ? '' : x); };
const num = (t) => +(t.match(/−?[\d.]+(?=đ)/)?.[0] ?? 'NaN').replace(/\./g, '').replace('−', '-');
const st = (p) => p.evaluate(() => new Promise((r) => setTimeout(() => r(JSON.parse(localStorage.getItem('soquyt.v1'))), 350)));
async function page(w = 1280, h = 860, o = {}) { const c = await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'], ...o }), p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && p.errs.push(m.text())); return p; }
const drag = async (p, sw, k = 1) => { await sw.scrollIntoViewIfNeeded(); await p.waitForTimeout(350); const t = await sw.boundingBox(), y = t.y + 32; await p.mouse.move(t.x + 32, y); await p.mouse.down(); await p.mouse.move(t.x + 32 + (t.width - 64) * k, y, { steps: 12 }); await p.mouse.up(); };
const demo = async (p) => { await p.goto(U); await p.getByRole('button', { name: 'Xem sổ mẫu' }).first().click(); await p.waitForSelector('.hero-card'); };
const only = process.argv[2]; // node tests/e2e.mjs "công nợ" để chạy riêng một phần
const job = (name, fn) => (only && !name.includes(only) ? Promise.resolve() : fn()).then(() => console.log('xong:', name)).catch((e) => { fail++; console.log(' FAIL ', name, e.message.split('\n').slice(0, 4).join(' ')); });

await Promise.all([
  job('gạt nút, ghi sổ', async () => {
    const p = await page(390, 844, { hasTouch: true }); await p.goto(U);
    const t0 = num(await p.locator('.try strong .sr').innerText()); await drag(p, p.locator('.try .swipe'), 0.3); await p.waitForTimeout(500);
    ok(num(await p.locator('.try strong .sr').innerText()) === t0, 'kéo nửa chừng thì không tính');
    await drag(p, p.locator('.try .swipe')); await p.waitForTimeout(700); const t1 = num(await p.locator('.try strong .sr').innerText()); ok(Math.abs(t1 - t0 - 5872.5) <= 1, 'trang đầu: đơn 145k góp 5.873đ', `${t0} → ${t1}`);
    await demo(p); await p.getByRole('switch', { name: 'Hiện thuế' }).click(); await p.waitForTimeout(700); const h0 = num(await p.locator('.hero-in > .huge .sr').innerText());
    await p.getByRole('button', { name: 'Ghi giao dịch' }).click(); await p.keyboard.type('500'); await p.locator('dialog .k000').click();
    ok((await p.getByRole('textbox', { name: 'Số tiền' }).inputValue()) === '500.000', 'gõ 500 rồi bấm .000'); await drag(p, p.locator('dialog .swipe')); await p.waitForSelector('.result'); await p.waitForTimeout(500);
    const after = num(await p.locator('.result .huge .sr').innerText()); ok(after - h0 === 20250, 'đơn 500k góp 20.250đ (15.000 GTGT + 5.250 TNCN)', `${h0} → ${after}`);
    await p.getByRole('button', { name: 'Xong' }).click(); await p.waitForTimeout(900); ok(num(await p.locator('.hero-in > .huge .sr').innerText()) === after, 'trang chủ khớp số vừa gạt');
    await p.goto(U + '#/app/giao-dich'); await p.locator('.txn').first().click(); await p.getByRole('button', { name: 'Xóa' }).click(); await p.waitForTimeout(500); let s = await st(p); const n = s.txns.length;
    await p.getByRole('button', { name: 'Hoàn tác' }).click(); s = await st(p); ok(s.txns.length === n + 1, 'xóa rồi hoàn tác'); ok(!p.errs.length, 'không lỗi console', p.errs.join('|'));
  }),
  job('công nợ', async () => {
    const p = await page(); await demo(p); await p.keyboard.press('n'); await p.waitForSelector('dialog[open]'); await p.getByRole('textbox', { name: 'Số tiền' }).fill('2000000'); await p.getByRole('button', { name: 'Khách nợ' }).click();
    ok(await p.locator('dialog .knob').isDisabled(), 'ghi nợ mà thiếu tên thì chưa cho gạt'); await p.getByLabel('Khách', { exact: true }).fill('Cô Ba chợ'); await p.locator('dialog .knob').focus(); await p.keyboard.press('Enter'); await p.waitForSelector('.result'); await p.getByRole('button', { name: 'Xong' }).click();
    await p.goto(U + '#/app/cong-no'); const li = p.locator('.debts li', { hasText: 'Cô Ba chợ' }); await li.locator('.name-btn').click(); await p.locator('.nick input').fill('Cô Ba bán cá'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    const l2 = p.locator('.debts li', { hasText: 'Cô Ba bán cá' }); ok(await l2.count() === 1, 'đổi biệt danh'); await l2.getByRole('button', { name: 'Thu tiền' }).click(); await p.getByRole('button', { name: 'Một nửa' }).click(); await drag(p, p.locator('dialog .swipe')); await p.waitForTimeout(900);
    const s = await st(p), d = s.debts.at(-1); ok(d.paid === 1e6, 'thu một nửa', d.paid); ok(s.txns.at(-1).cat === 'debt_in', 'thu nợ không ghi thành doanh thu');
    await l2.getByRole('button', { name: 'Nhắc' }).click(); await p.waitForSelector('.qr img'); await p.getByRole('button', { name: 'Chép tin nhắn' }).click(); ok((await p.evaluate(() => navigator.clipboard.readText())).includes('1.000.000đ'), 'tin nhắn có đúng số còn nợ'); ok(!p.errs.length, 'không lỗi console', p.errs.join('|'));
  }),
  job('nhập file, ngân hàng', async () => {
    const p = await page(); await p.goto(U + '#/bat-dau'); await p.getByRole('button', { name: 'Tạp hóa' }).click(); await p.getByRole('button', { name: 'Tiếp tục' }).click(); await p.getByLabel('Tên cửa hàng').fill('Tạp hóa Bà Năm'); await p.getByRole('button', { name: 'Bắt đầu sổ trống' }).click();
    await p.getByRole('button', { name: 'Lấy từ file' }).click(); await p.getByRole('button', { name: 'đơn bán hàng' }).click(); await p.getByRole('button', { name: /Thêm 4 dòng/ }).click(); await p.waitForTimeout(400);
    let s = await st(p); ok(s.txns.length === 5 && s.debts.length === 1, 'file kiểu KiotViet: 4 đơn, 1 khoản nợ', s.txns.length);
    const xl = (await import('exceljs')).default, wb = new xl.Workbook(), ws = wb.addWorksheet('a'); ws.addRow(['CÔNG TY ABC']); ws.addRow(['Mã hóa đơn', 'Thời gian', 'Khách hàng', 'Khách cần trả']); ws.addRow(['HD9', new Date(Date.UTC(2026, 10, 3)), 'Bà Tư', 450000]); const f = tmpdir() + '/soquyt-test.xlsx'; await wb.xlsx.writeFile(f);
    await p.goto(U + '#/app/giao-dich'); await p.getByRole('button', { name: 'Lấy từ file' }).click(); await p.locator('dialog input[type=file]').setInputFiles(f); await p.getByRole('button', { name: /Thêm 1 dòng/ }).click(); s = await st(p); ok(s.txns.at(-1).date === '2026-11-03' && s.txns.at(-1).amount === 450000, 'đọc .xlsx thật, đúng ngày');
    await p.getByRole('button', { name: 'Lấy từ file' }).click(); await p.locator('dialog input[type=file]').setInputFiles({ name: 'x.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b\n1,2') }); ok(/cột ngày/.test(await p.getByRole('alert').innerText({ timeout: 4000 })), 'file sai báo lỗi dễ hiểu'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    await p.getByRole('button', { name: 'Đồng bộ bank' }).click(); await p.waitForTimeout(1300); s = await st(p); ok(s.txns.some((t) => t.source === 'bank' && !t.reviewed), 'giao dịch bank vào hàng chờ'); await p.getByRole('button', { name: 'Đúng hết' }).click(); s = await st(p); ok(s.txns.every((t) => t.reviewed), 'xác nhận hết');
    await p.reload(); await p.waitForSelector('.txn'); ok(true, 'tải lại trang vẫn còn sổ'); ok(!p.errs.length, 'không lỗi console', p.errs.join('|'));
  }),
  job('hồ sơ, Excel, dịch vụ', async () => {
    const p = await page(); await demo(p); await p.locator('.recent .txn').first().click(); const px = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'); await p.locator('dialog input[type=file]').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: px }); await p.waitForSelector('.photos img'); await p.keyboard.press('Escape');
    await p.goto(U + '#/app/ho-so'); const [z] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /Tải hồ sơ/ }).click()]), f = unzipSync(readFileSync(await z.path())), k = Object.keys(f); ok(k.length === 5 && k.some((x) => x.endsWith('.jpg')), 'zip có 4 file và 1 ảnh', k.join()); ok(strFromU8(f['0-Muc-luc.txt']).includes('DỮ LIỆU MẪU'), 'mục lục ghi rõ dữ liệu mẫu');
    await p.goto(U + '#/app/them'); const [x] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: /Tải Excel/ }).click()]); writeFileSync(tmpdir() + '/soquyt-nam.xlsx', readFileSync(await x.path())); ok(/^So-\d{4}-Quan-ca-phe-Quyt\.xlsx$/.test(x.suggestedFilename()), 'tên file Excel', x.suggestedFilename());
    await p.goto(U + '#/app/dich-vu'); const c0 = (await st(p)).txns.length; await drag(p, p.locator('.tickets .swipe').first()); await p.waitForTimeout(700); ok((await st(p)).txns.length === c0 + 1, 'gạt duyệt lệnh tiền');
    await p.getByRole('button', { name: /Xuất 5 hóa đơn/ }).click(); await p.waitForTimeout(10500); const s = await st(p); ok(s.tickets.filter((t) => t.kind === 'invoice' && t.status === 'done').length === 6, '5 hóa đơn đi hết các bước'); ok(!p.errs.length, 'không lỗi console', p.errs.join('|'));
  }),
  job('thuế, mô hình lớn, mất mạng', async () => {
    const p = await page(); await demo(p); await p.goto(U + '#/app/thue'); await p.getByRole('button', { name: /Quý 3/ }).click(); await p.getByText('Đã ghi nộp').waitFor({ timeout: 3000 }); ok(true, 'quý 3 đã nộp'); const a = num(await p.locator('.tax-top .huge .sr').innerText()); await p.locator('.method').nth(1).click(); await p.waitForTimeout(300); ok(num(await p.locator('.tax-top .huge .sr').innerText()) > a, 'đổi cách tính thì số đổi'); await p.getByRole('button', { name: 'Hoàn tác' }).click(); await p.waitForTimeout(300); ok(num(await p.locator('.tax-top .huge .sr').innerText()) === a, 'hoàn tác cách tính');
    await p.goto(U + '#/app/them'); await p.getByLabel('Mô hình').selectOption('vlxd'); await p.goto(U + '#/app/thue'); await p.waitForTimeout(400); ok(await p.locator('.method').first().isDisabled(), 'hộ 14 tỷ không chọn được cách theo doanh thu'); await p.goto(U + '#/app/bao-cao'); await p.locator('.whatif input').first().fill('900000000'); await p.waitForTimeout(200); ok(await p.locator('.line.ghost').count() === 1, 'thử nhập thêm hàng có đường so sánh');
    await p.waitForFunction(() => navigator.serviceWorker.controller || navigator.serviceWorker.ready); await p.waitForTimeout(1500); await p.context().setOffline(true); await p.reload(); await p.waitForSelector('.page', { timeout: 8000 }); ok(true, 'mất mạng vẫn mở được'); await p.context().setOffline(false); ok(!p.errs.filter((e) => !/ERR_INTERNET/.test(e)).length, 'không lỗi console', p.errs.join('|'));
  }),
]);
await b.close(); console.log(fail ? `\n${fail} LỖI` : '\nTẤT CẢ ĐẠT'); process.exit(fail ? 1 : 0);

# Sổ Quýt (bản chạy thử)

Sổ thu chi, công nợ và thuế cho hộ kinh doanh. Điểm chính: ghi xong một đơn, gạt nút là thấy ngay thuế lũy kế.

## Chạy

Cần Node.js 22 trở lên.

```
npm install
npm run dev
```

Mở địa chỉ hiện ra trong cửa sổ lệnh. Điện thoại cùng Wi-Fi mở địa chỉ ở dòng "Network".

Muốn cài như app và dùng khi mất mạng: `npm run build`, rồi đưa thư mục `dist` lên một nơi có HTTPS. Trên máy tính có thể thử ngay bằng `npm run preview`.

## Kiểm tra

```
npm test                                      # nghiệp vụ thuế, kế toán, nhập xuất
npm run build && npm run preview -- --port 4173
node tests/e2e.mjs                            # bấm thật trên trình duyệt Edge, ở cửa sổ lệnh khác
```

## Tài liệu

1. [Bản thảo chép lại](docs/01-BAN-THAO.md)
2. [PRD](docs/02-PRD.md)
3. [Pipeline](docs/03-PIPELINE.md)
4. [Framework thiết kế và kỹ thuật](docs/04-FRAMEWORK.md)
5. [Tự đánh giá và cải tiến](docs/05-DANH-GIA.md)

Tỷ lệ và mốc thuế nằm hết trong `src/core/tax.ts`. **Cần kế toán đối chiếu trước khi dùng thật.** Dữ liệu lưu trong trình duyệt, chưa mã hóa.

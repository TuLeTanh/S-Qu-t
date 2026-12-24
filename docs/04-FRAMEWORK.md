# Framework thiết kế và kỹ thuật

## 1. Học gì từ các trang thành công

Đo trực tiếp bằng trình duyệt ngày 24/12/2026.

| Trang | Nền và màu nhấn | Tiêu đề hero | Nút | Chuyển động hay gặp nhất |
|---|---|---|---|---|
| Mercury | Tím đêm, nhấn `#5266eb` | 108px, đậm 500 | Bo tròn hẳn | 0,3s, giảm tốc |
| Ramp | Trắng, nhấn vàng chanh | 64px, đậm 400 | Bo 6px | 0,3s |
| Wise | Trắng, nhấn `#9fe870`, chữ `#163300` | 86px, đậm 800 | Bo tròn hẳn | 0,35s, vào nhanh ra êm |
| Linear | Đen, nút trắng | 44px, đậm 590 | Bo tròn hẳn | 0,15s |
| KiotViet | Xám nhạt, nhấn `#006fff` | 40px, đậm 700 | Bo 16px | 0,15s |

Revolut và Cash App chặn truy cập tự động nên không đo được.

**Rút ra và áp dụng**

1. Mỗi hãng giữ một màu riêng. KiotViet đã chiếm xanh dương, nên Sổ Quýt lấy **cam quýt**, chữ xanh lá đậm gần đen.
2. Hero cho dùng sản phẩm thật (Wise đặt máy tính tiền ngay đầu trang). Hero của ta là **chính cái nút gạt thuế**.
3. Chuyển động ngắn, chỉ để giải thích điều vừa xảy ra.
4. Khối tính thử, mô phỏng thuyết phục hơn lời quảng cáo.

## 2. Hệ thiết kế

**Hình chủ đạo:** lát quýt 12 múi, mỗi múi là một tháng. Vừa là logo, vừa là đồng hồ năm thuế.

| Vai trò | Sáng | Tối | Dùng cho |
|---|---|---|---|
| Nền | `#ffffff` | `#0e1512` | |
| Chữ | `#14211b` | `#eef3ef` | |
| Quýt | `#ff7a1a` | `#ff7a1a` | Chỉ dùng cho **thuế** và hành động chính |
| Lá | `#0d3b2a` | `#0d3b2a` | Mảng nền đậm |
| Thu | `#0f8a5f` | `#1fa574` | Tiền vào |
| Chi | `#6a55e0` | `#8b7bf0` | Tiền ra |

Ba màu thu, chi, thuế đã chạy qua bộ kiểm tra phân biệt màu cho người mù màu ở cả hai nền. Màu luôn đi kèm dấu +/− hoặc nhãn.

**Chữ:** Unbounded cho tiêu đề và số lớn, Be Vietnam Pro cho phần còn lại. Cả hai đủ dấu tiếng Việt, đóng gói sẵn nên chạy được khi mất mạng.

**Chuyển động**

| Tên | Khi nào | Cách |
|---|---|---|
| Gạt | Lưu giao dịch, duyệt lệnh tiền | Kéo núm quýt, buông giữa chừng thì bật lại |
| Lăn số | Thuế, số dư đổi | Từng chữ số lăn |
| Loang | Bật "Hiện thuế" | Màu quýt loang ra từ công tắc |
| Nở múi | Thuế tích lũy theo tháng | Múi quýt đầy dần |

Máy bật "giảm chuyển động" thì tắt hết. Mọi thao tác kéo đều có thể bấm hoặc dùng bàn phím.

## 3. Kiến trúc

React 19, TypeScript, Vite, Motion. Là PWA: cài được lên điện thoại và máy tính, chạy offline. Không máy chủ, dữ liệu nằm trên máy người dùng.

```
src/
  core/    nghiệp vụ thuần, không đụng giao diện
    tax.ts       luật thuế, chỗ duy nhất chứa tỷ lệ và mốc
    select.ts    số liệu suy ra từ sổ: thuế lũy kế, quý, số dư, dự báo
    store.ts     trạng thái và các hành động ghi sổ
    models.ts    20 mô hình kinh doanh
    demo.ts      sinh dữ liệu mẫu
    classify.ts  tự phân loại giao dịch
    importer.ts  đọc Excel/CSV
    excel.ts     xuất Excel, đóng gói zip
    vietqr.ts    mã chuyển khoản
  ui/      thành phần dùng chung
  pages/   mỗi trang một file
tests/     test nghiệp vụ và test chạy thật trên trình duyệt
```

**Nguyên tắc:** không lưu số thuế. Thuế luôn tính lại từ giao dịch, nên sửa hay xóa một dòng là mọi trang khớp ngay.

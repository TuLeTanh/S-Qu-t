# PRD: Sổ Quýt (tên tạm)

Bản demo chạy thử, 12/2026. Nguồn yêu cầu: [bản thảo viết tay](01-BAN-THAO.md).

"Sổ Quýt" là tên tạm. Đổi tên tại `src/core/brand.ts`.

## 1. Vấn đề

Từ 01/01/2026 hộ kinh doanh bỏ thuế khoán, tự kê khai. Chủ hộ biết hôm nay bán được bao nhiêu nhưng không biết trong số đó bao nhiêu là tiền thuế, tới lúc khai mới giật mình. Chứng từ thì nằm rải rác.

**Một câu định vị:** bán xong, gạt một cái, biết ngay tiền thuế.

## 2. Người dùng

| Nhóm | Doanh thu năm | Cần gì nhất |
|---|---|---|
| Hộ nhỏ | đến 1 tỷ | Biết mình có phải nộp thuế không, khi nào sắp chạm mốc |
| Hộ vừa (trọng tâm) | 1 đến 3 tỷ | Chọn cách tính thuế TNCN có lợi, khai quý |
| Hộ lớn | 3 đến 50 tỷ | Chi phí có chứng từ, sổ sách, dòng tiền |
| Hộ rất lớn | 50 đến 100 tỷ | Như trên, khai theo tháng |

Bản demo có sẵn 20 mô hình kinh doanh, khớp với kế hoạch "20 HKD, 20 mô hình" trong bản thảo.

## 3. Tính năng và nguồn gốc

| # | Trong bản thảo | Trong app | Tiêu chí đạt |
|---|---|---|---|
| F1 | Gạt nút thấy ngay thuế lũy kế | Nút gạt khi lưu giao dịch; công tắc "Hiện thuế" ở Trang chủ và Giao dịch | Từ lúc gạt tới lúc thấy số dưới 1 giây, hiện cả phần thuế do đơn vừa rồi góp vào |
| F2 | Quản lý thu chi bank | Sổ giao dịch, đồng bộ ngân hàng (giả lập), tự phân loại, hàng chờ "cần xem" | Giao dịch bank mới tự có nhóm gợi ý, sửa bằng một chạm |
| F3 | Tự động tính thuế, tờ khai | Trang Thuế: theo quý, so sánh 2 cách tính, bản nháp số liệu 01/CNKD | Tổng 4 quý bằng thuế cả năm |
| F4 | Đóng gói hồ sơ | Trang Hồ sơ: soát lỗi từng quý, tải một file .zip | Zip mở được, có mục lục, sổ kế toán, bảng kê, ảnh chứng từ |
| F5 | Báo cáo đơn giản, xoay vốn | Trang Báo cáo: lời lỗ, chi phí, dự báo tiền 60 ngày, thử "nếu nhập thêm hàng" | Nói rõ ngày nào tiền thấp nhất |
| F6 | Lấy dữ liệu từ app đã có | Nhập Excel/CSV từ KiotViet hoặc sao kê ngân hàng, tự nhận cột, bỏ dòng trùng | Nhập lại cùng file không tạo bản ghi trùng |
| F7 | Outsource hóa đơn, lệnh thanh toán, 10 NV × 10 KH | Trang Dịch vụ: gửi yêu cầu, theo dõi trạng thái, bảng ca trực 100 chỗ | Yêu cầu đi qua đủ các trạng thái, hóa đơn xong thì giao dịch gốc được đánh dấu |
| F8 | Nắm công nợ, đổi tên KH dễ nhớ | Trang Công nợ: biệt danh, thu một phần, tin nhắn nhắc nợ, QR | Thu nợ không bị tính doanh thu hai lần |
| F9 | Tự động link thành Excel | Xuất Excel nhiều sheet, có công thức | Mở bằng Excel không báo lỗi |
| F10 | Phân tích theo loại hình, quy mô | Màn khởi tạo chọn mô hình và doanh thu dự kiến | Tỷ lệ thuế, cách tính, kỳ khai đổi theo lựa chọn |

## 4. Quy tắc nghiệp vụ

### 4.1 Thuế (đang áp dụng cho kỳ 2026)

| Quy tắc | Giá trị trong app | Mức chắc chắn |
|---|---|---|
| Mốc không phải nộp | Doanh thu năm từ 1 tỷ trở xuống (NĐ 141/2026 sửa NĐ 68/2026) | Nhiều nguồn khớp |
| GTGT | Toàn bộ doanh thu × tỷ lệ ngành | Có ví dụ từ nguồn thứ cấp |
| TNCN theo doanh thu | (Doanh thu − 1 tỷ) × tỷ lệ ngành | Nguồn thứ cấp |
| TNCN theo lợi nhuận | (Doanh thu − chi phí có chứng từ) × 15% / 17% / 20% | Nhiều nguồn khớp |
| Bậc theo lợi nhuận | đến 3 tỷ / 3–50 tỷ / trên 50 tỷ | Nhiều nguồn khớp |
| Được chọn cách tính | Đến 3 tỷ. Riêng 2026, hộ đã chọn theo doanh thu mà vượt 3 tỷ vẫn giữ hết năm | Thông báo Cục Thuế 12/2026 qua báo chí |
| Giảm 30% TNCN | Doanh thu không quá 10 tỷ, kỳ 2026 và 2027 (NQ 43/2026/QH16, NĐ 398/2026) | Nhiều nguồn khớp |
| Nhiều ngành | Trừ 1 tỷ vào ngành có tỷ lệ TNCN cao trước | Suy từ hướng dẫn "chọn ngành có lợi nhất" |

Tỷ lệ theo nhóm ngành (GTGT / TNCN): bán hàng 1% / 0,5%; ăn uống, sản xuất, vận tải 3% / 1,5%; dịch vụ 5% / 2%; khác 2% / 1%.

**Lưu ý:** chưa đọc được toàn văn nghị định (trang luật chặn truy cập tự động), số liệu trên lấy từ bài hướng dẫn và báo. **Người làm kế toán cần đối chiếu trước khi dùng thật.** Toàn bộ số nằm gọn trong `src/core/tax.ts`.

### 4.2 Hạn nộp

- Đến 1 tỷ: thông báo doanh thu trước 31/01 năm sau.
- 1 đến 50 tỷ: theo quý, hạn là ngày cuối của tháng đầu quý sau.
- Trên 50 tỷ: theo tháng, hạn ngày 20 tháng sau. _Demo vẫn hiển thị gộp theo quý và ghi chú điều này._
- Quyết toán khi tính theo lợi nhuận: 31/3 năm sau.

### 4.3 Kế toán

- Bán chịu: ghi doanh thu ngay, chưa có tiền, phát sinh nợ phải thu.
- Thu nợ: tiền tăng, nợ giảm, **không** ghi doanh thu lần nữa.
- Vay, góp vốn, chuyển nội bộ: không phải doanh thu.
- Rút tiền tiêu riêng, nộp thuế: không phải chi phí kinh doanh.
- Chi phí thiếu chứng từ: vẫn vào lời lỗ thực tế, không được trừ khi tính thuế.
- Sổ theo TT 152/2025: đến 1 tỷ dùng S1a; theo doanh thu dùng S2a; theo lợi nhuận dùng S2b, S2c, S2d, S2e.

## 5. Không làm trong bản demo

Đăng nhập, máy chủ, mã hóa dữ liệu; kết nối ngân hàng, hóa đơn điện tử, eTax thật; quản lý tồn kho (sổ S2d chỉ có khung); phần ② CEO và ③ cá nhân. Chỗ nào là giả lập thì giao diện ghi rõ.

## 6. Chỉ số khi chạy thử với 20 hộ

- Ghi giao dịch đầu tiên trong 60 giây đầu.
- Ít nhất 5 ngày mỗi tuần có mở app.
- Trên 80% giao dịch bank được phân loại đúng, không cần sửa.
- Người dùng tự nói được "quý này mình nộp khoảng bao nhiêu".

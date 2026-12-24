# Pipeline hoàn thành dự án

Mốc gốc trong bản thảo bắt đầu từ tháng 4/2026. Bản demo này hoàn thành cuối tháng 12/2026, nên các mốc dưới đây được dời lại, giữ nguyên thứ tự và mục tiêu số khách.

| Giai đoạn | Việc chính | Xong khi | Ai cần tham gia |
|---|---|---|---|
| **0. Khung** ✅ | Bản thảo → PRD → framework → bộ tính thuế có test | Test tính thuế qua hết | |
| **1. Demo chạy được** ✅ | 10 tính năng F1–F10 trên điện thoại và máy tính | Đi hết các luồng chính không lỗi | |
| **2. Duyệt nghiệp vụ** | Đối chiếu bảng quy tắc trong PRD mục 4 với văn bản gốc; chỉnh `tax.ts`; dựng đúng bố cục 01/CNKD | Kế toán ký duyệt 10 hồ sơ mẫu tính tay khớp với app | Kế toán |
| **3. Thử với 20 hộ** | 20 mô hình khác nhau, dùng dữ liệu xin được, ghi hình lúc họ dùng | Đạt chỉ số ở PRD mục 6 | Chủ dự án |
| **4. Bản dùng thật** | Đăng nhập, máy chủ, sao lưu, mã hóa, phân quyền nhân viên | Có người ngoài rà soát bảo mật | Lập trình, bảo mật |
| **5. Kết nối thật** | Ngân hàng, nhà cung cấp hóa đơn điện tử, KiotViet, eTax | Mỗi kết nối chạy ổn một kỳ khai thuế | Đối tác, pháp lý |
| **6. 100 khách đầu** | Tổng đài ca trực, quy trình 10 NV × 10 KH | Một ca phục vụ 100 khách mà không trễ | Vận hành |
| **7. 1.000 khách** | Chuẩn hóa mô hình, thu phí | Doanh thu bù chi phí ca trực | Kinh doanh |
| **8. 100.000 khách và phần ②, ③** | Tự động hóa phần nhân viên đang làm tay; mở tài chính cá nhân | Số khách mỗi nhân viên tăng nhiều lần | |

## Thứ tự không nên đảo

- **Giai đoạn 2 trước 3.** Đưa số thuế sai cho 20 hộ thật thì mất niềm tin ngay từ đầu.
- **Giai đoạn 4 trước 5.** Dữ liệu ngân hàng thật không được nằm trong bản demo, vì bản này lưu thẳng trên trình duyệt, không mã hóa.

## Rủi ro lớn nhất

1. **Luật đổi nhanh.** Chỉ trong 2026 mốc miễn thuế đã đổi từ 500 triệu lên 1 tỷ và có thêm mức giảm 30%. Vì vậy mọi con số thuế nằm ở một file, tách theo năm.
2. **Tạo lệnh thanh toán hộ khách** có thể đụng quy định về trung gian thanh toán. Cần hỏi luật sư trước giai đoạn 5. Hướng an toàn: app soạn lệnh, khách tự duyệt trong app ngân hàng.
3. **10 NV × 10 KH không đủ cho 100.000 khách.** Cần đo số yêu cầu mỗi khách mỗi ngày ngay từ giai đoạn 3.

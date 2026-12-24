# Tự đánh giá và cải tiến

## Đã kiểm tra những gì

| Kiểm tra | Kết quả |
|---|---|
| Test nghiệp vụ: thuế đối chiếu số tính tay, 20 mô hình, công nợ, nhập xuất | 43 đạt |
| Bấm thật trên trình duyệt: 5 luồng, 33 điểm kiểm tra | Đạt hết |
| Kích thước 320, 390, 768, 1280px, nền sáng và tối | Không tràn ngang |
| File Excel năm mở bằng Microsoft Excel và tính lại | 0 lỗi công thức, tổng thuế khớp app |
| Chạy khi mất mạng | Đạt |

Chưa kiểm tra: iPhone và Safari thật, máy Android thật, trình đọc màn hình, người dùng thật.

## Các vòng cải tiến

| Phát hiện | Đã sửa |
|---|---|
| Mở bảng ghi giao dịch, con trỏ không nằm ở ô số tiền nên gõ bị mất | Tự đặt con trỏ vào ô số tiền |
| Dữ liệu mẫu có tài khoản ngân hàng âm vì tiền mặt dồn trong két | Thêm loại "chuyển nội bộ", không tính doanh thu |
| Rút gọn số sai: 340 triệu hiện thành 34 | Sửa hàm, thêm test |
| Số 1 hở, rồi dấu chấm sau số 1 bị dính | Font thay số 1 bằng bản có chân rộng; tắt chế độ đó và đo bề rộng từng chữ số |
| Sổ trống mới tạo báo trễ 3 quý thuế | Quý chưa từng ghi sổ thì không nhắc |
| Bật thuế trên điện thoại thì mất tên giao dịch | Xuống dòng phần thuế góp thêm |
| Quán đông phải gõ lại tên món | Thêm "Hay ghi, bấm để điền" |
| Trang nặng 1,4MB vì nạp cả bộ biểu tượng | Còn khoảng 510KB, nén 172KB |
| Số doanh thu trên 10 tỷ bị cắt ở máy nhỏ | Chữ co theo màn hình |

## Chấm điểm

| Mục | Điểm | Lý do |
|---|---|---|
| Đúng ý bản thảo | 9/10 | Đủ các chức năng của phần ①; hóa đơn và ngân hàng là giả lập |
| Hiệu ứng, cá tính | 8,5/10 | Có hình riêng và một thao tác chủ đạo |
| Dễ dùng | 8/10 | Chưa thử với chủ hộ thật |
| Độ tin cậy số thuế | 6/10 | Công thức có test, nhưng chưa có kế toán đối chiếu với văn bản gốc |

## Đề xuất tiếp theo, theo thứ tự

1. **Kế toán duyệt bảng quy tắc** ở PRD mục 4. Đây là việc chặn mọi việc sau.
2. **Đưa cho 3 đến 5 chủ hộ bấm thử**, xem họ có tự tìm ra nút gạt không.
3. **Dựng đúng bố cục tờ khai 01/CNKD** từ file mẫu chính thức.
4. Ghi bằng giọng nói: "bán hai bạc xỉu bảy chục".
5. Chụp hóa đơn, tự điền số tiền.

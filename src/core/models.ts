import type { Group } from './types';
export interface Model { id: string; name: string; icon: string; group: Group; rev: number; margin: number; items: string[]; supply: string; credit?: boolean }
const m = (id: string, name: string, icon: string, group: Group, rev: number, margin: number, items: string, supply: string, credit = false): Model =>
  ({ id, name, icon, group, rev: rev * 1e6, margin, items: items.split('|'), supply, credit });

/** 20 mô hình, theo kế hoạch "20 HKD với 20 mô hình" trong bản thảo. */
export const MODELS: Model[] = [
  m('cafe', 'Quán cà phê', 'Coffee', 'food', 2350, 0.3, 'Bạc xỉu, cà phê sữa|Trà đào cam sả|Combo bánh và cà phê|Đơn văn phòng', 'Cà phê hạt, sữa', true),
  m('comtam', 'Quán cơm, phở', 'Soup', 'food', 1900, 0.28, 'Cơm trưa tại quán|Cơm hộp văn phòng|Đơn giao hàng', 'Thịt, rau, gạo', true),
  m('trasua', 'Trà sữa', 'CupSoda', 'food', 1500, 0.32, 'Trà sữa trân châu|Trà trái cây|Đơn giao hàng', 'Trà, bột sữa, ly'),
  m('banhmi', 'Tiệm bánh', 'Croissant', 'food', 1250, 0.3, 'Bánh mì|Bánh sinh nhật|Khay tiệc trà', 'Bột, bơ, trứng', true),
  m('taphoa', 'Tạp hóa', 'Store', 'goods', 2800, 0.12, 'Hàng tiêu dùng|Bia, nước ngọt|Gạo, dầu ăn', 'Hàng từ đại lý', true),
  m('thoitrang', 'Shop quần áo', 'Shirt', 'goods', 1700, 0.3, 'Áo thun|Váy đầm|Đơn online', 'Hàng xưởng may'),
  m('mypham', 'Mỹ phẩm', 'Sparkles', 'goods', 2200, 0.24, 'Kem chống nắng|Son|Bộ dưỡng da', 'Hàng nhà phân phối'),
  m('dienthoai', 'Điện thoại, phụ kiện', 'Smartphone', 'goods', 8500, 0.09, 'Điện thoại cũ|Ốp, cáp sạc|Máy tính bảng', 'Máy và phụ kiện', true),
  m('vlxd', 'Vật liệu xây dựng', 'BrickWall', 'goods', 14000, 0.1, 'Xi măng, cát|Gạch ốp|Thép cây', 'Hàng nhà máy', true),
  m('nongsan', 'Trái cây, nông sản', 'Apple', 'goods', 3900, 0.13, 'Quýt, cam sỉ|Giỏ trái cây|Rau củ', 'Hàng nhà vườn', true),
  m('nhathuoc', 'Nhà thuốc', 'Pill', 'goods', 2600, 0.18, 'Thuốc không kê đơn|Vitamin|Khẩu trang', 'Thuốc nhà phân phối'),
  m('vansach', 'Văn phòng phẩm', 'NotebookPen', 'goods', 900, 0.2, 'Vở, bút|In ấn|Đơn trường học', 'Hàng nhà sách', true),
  m('salon', 'Salon tóc', 'Scissors', 'service', 1300, 0.4, 'Cắt gội|Uốn nhuộm|Phục hồi tóc', 'Thuốc nhuộm, dầu gội'),
  m('spa', 'Spa, nail', 'Flower2', 'service', 1600, 0.38, 'Chăm sóc da|Làm móng|Gói 10 buổi', 'Mỹ phẩm, vật tư'),
  m('gara', 'Sửa xe', 'Wrench', 'service', 2100, 0.28, 'Bảo dưỡng xe|Thay nhớt, lốp|Sửa máy', 'Phụ tùng', true),
  m('giatla', 'Giặt ủi', 'WashingMachine', 'service', 720, 0.38, 'Giặt sấy theo ký|Giặt chăn màn|Đơn khách sạn', 'Bột giặt, túi', true),
  m('homestay', 'Homestay', 'BedDouble', 'service', 1450, 0.42, 'Phòng đôi|Phòng gia đình|Thuê dài ngày', 'Đồ dùng phòng'),
  m('xuongmoc', 'Xưởng mộc', 'Hammer', 'food', 4200, 0.2, 'Bàn ghế|Tủ bếp|Đơn công trình', 'Gỗ, sơn', true),
  m('maymac', 'Xưởng may', 'Spool', 'food', 6500, 0.15, 'Đơn đồng phục|Gia công áo|Đơn sỉ', 'Vải, chỉ', true),
  m('vantai', 'Vận tải, chở hàng', 'Truck', 'food', 3300, 0.2, 'Chuyến nội thành|Chuyến tỉnh|Chuyển nhà', 'Dầu, bảo dưỡng', true),
];
export const modelOf = (id: string) => MODELS.find((x) => x.id === id) ?? MODELS[0];
export const SCALES = [
  { v: 700e6, label: 'Đến 1 tỷ', hint: 'Chưa phải nộp thuế, vẫn cần ghi sổ' },
  { v: 2e9, label: '1 đến 3 tỷ', hint: 'Được chọn cách tính thuế có lợi' },
  { v: 7e9, label: '3 đến 10 tỷ', hint: 'Tính theo lợi nhuận, được giảm 30%' },
  { v: 25e9, label: '10 đến 50 tỷ', hint: 'Tính theo lợi nhuận, khai theo quý' },
  { v: 70e9, label: '50 đến 100 tỷ', hint: 'Tính theo lợi nhuận, khai theo tháng' },
];
export const scaleIndex = (v: number) => { const i = [1e9, 3e9, 10e9, 50e9].findIndex((m) => v <= m); return i < 0 ? 4 : i; };

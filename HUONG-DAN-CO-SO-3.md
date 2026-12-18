# Bản đầy đủ Cơ sở 3 và Cơ sở 4

## Đã có trong gói

- Toàn bộ phòng/phương tiện cũ được gắn Cơ sở 4, giữ nguyên tên CS155/CS200.
- Thêm Phòng 1, 2, 3 - Cơ sở 3, mỗi phòng 30 chỗ. Công năng lần lượt theo ba mục trong Excel: khám nghiệm hiện trường; giám định KTHS; kỹ thuật phòng, chống tội phạm.
- Có bộ lọc cơ sở ở Tổng quan, Phòng thực hành, Phương tiện và phần chọn phương tiện khi tạo phiếu. Nhãn phòng trong phiếu giao/trả có tên cơ sở.
- Không thêm/xóa phiếu, lịch sử hay thay đổi số lượng phương tiện cũ.

## Phương tiện Cơ sở 3 đã bổ sung

Đã bổ sung 8 loại, tổng 14 đơn vị vào kho offline và dữ liệu khởi tạo online. Bản đối chiếu nguồn ở `migration/cs3-equipment-pending.json` giữ tên cũ để truy vết nhưng nội dung đã ghi trạng thái thực tế: 4 loại Tốt (6 đơn vị), 4 loại Chờ xác nhận (8 đơn vị). Chờ xác nhận không được cho mượn và không cộng vào sẵn sàng. Không tự chuyển Khá/TB/Kém/Không SD được thành Tốt; đề xuất thanh lý không phải là đã thanh lý. Model, serial, nguồn, năm, nước, đơn vị tính, cán bộ quản lý và ghi chú gốc được giữ trong ghi chú của phương tiện. Dòng thiếu Model dùng xuất xứ trong ô Model/Xuất xứ và ghi rõ chưa kê khai model.

Tổng quan: mỗi cơ sở là một hàng, bảng phòng bên trái và thống kê bốn nhóm bên phải. Trang phòng có hai bảng riêng, không còn giấu Cơ sở 3 ở trang 2. Cơ sở 3 màu xanh dương, Cơ sở 4 màu xanh lá. Các công năng viết tắt đã được đổi sang nội dung đầy đủ theo yêu cầu.

| Phòng | Phương tiện | Số lượng | Đánh giá gốc |
|---|---|---:|---|
| 1 | Đèn KNHT | 2 | Khá |
| 1 | Máy chiếu vật thể | 1 | TB |
| 1 | Valy KNHT | 3 | Kém |
| 2 | Máy VSC 40HD + máy tính để bàn Dell | 2 | Không SD được; đề xuất thanh lý |
| 2 | Tủ xấy cho Ninhydrin, DFO | 2 | Tốt |
| 2 | Bộ xông iot | 2 | Tốt |
| 3 | Hệ thống nâng cao chất lượng hình ảnh video | 1 | Tốt |
| 3 | Máy tính xách tay kèm theo hệ thống | 1 | Tốt |

## Cập nhật website đang dùng

1. Sao lưu dòng `main` của bảng `kths_app_state` trên Supabase.
2. Cập nhật nội dung gói lên GitHub đang nối Netlify, chờ Netlify Published.
3. Với Supabase đã có dữ liệu: sau khi deploy mã mới Published, chạy `supabase/003_campuses_cs3.sql`, rồi `supabase/004_cs3_equipment_functions.sql` trong SQL Editor. Script 003 thêm thông tin cơ sở/ba phòng; 004 thêm 8 loại phương tiện và sửa tên công năng. Script có kiểm tra trùng để chạy lại không nhân đôi danh mục, không ghi đè bản ghi phương tiện đã có. Chưa thực thi các script này trên Supabase thật.
4. Tải lại trang: Cơ sở 4 có 5 phòng/178 đơn vị; Cơ sở 3 có 3 phòng/14 đơn vị, tổng sức chứa 90. Tổng hai cơ sở là 8 phòng/192 đơn vị theo dữ liệu gói, chưa tính thay đổi bạn đã nhập sau này.

Nếu Supabase mới hoàn toàn, dữ liệu khởi tạo đóng kèm đã có 8 phòng; không cần chạy lại script chỉ để thêm phòng.

Không tải `migration` vào thư mục public `site`. Không chạy reset-loans để thêm cơ sở.

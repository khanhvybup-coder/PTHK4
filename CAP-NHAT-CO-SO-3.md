# Vì sao deploy rồi vẫn thấy 5 phòng / 178 đơn vị?

Đó là dữ liệu cũ trong **kths_app_state/main** trên Supabase. Khi dòng main đã có, ứng dụng đọc dòng đó, KHÔNG ghi đè bằng file seed đóng gói. Vì thế thay mã giao diện không tự thêm ba phòng và phương tiện Cơ sở 3 vào dữ liệu đang vận hành.

## Hai bước cập nhật bản online

1. **Giao diện:** cập nhật mã trong gói này lên repository đang nối Netlify, chờ Published. Đã bỏ dòng vàng; Tổng quan thu gọn và Phòng thực hành có hai bảng cạnh nhau khi màn hình máy tính đủ rộng. Nếu phiên bản backend hiện tại đã là bản xin ý kiến Tiến/Công mật khẩu 0112, chỉ thay giao diện thì cần bốn tệp: **site/campuses.js**, **site/campus-compact.css** (mới), **site/index.html**, **site/app.js**. Không thay các biến mật khẩu hoặc quyền khi cập nhật bốn tệp này.
2. **Dữ liệu:** sao lưu dòng **main** của bảng **kths_app_state**. Mở tệp **supabase/005_bo_sung_co_so_3_mot_lan.sql** trong gói, sao chép toàn bộ vào Supabase SQL Editor của đúng project đang dùng, rồi Run. Không chạy reset-loans.sql, không xóa dòng main. Tệp 005 đã gộp việc bổ sung cơ sở, phòng, phương tiện; nếu chạy 005 thì không cần chạy thêm 003/004.

Sau khi chạy SQL, kết quả phải có:

| Cơ sở | Phòng | Loại phương tiện | Tổng đơn vị |
|---|---:|---:|---:|
| Cơ sở 3 | 3 | 8 | 14 |
| Cơ sở 4 | 5 | 72 | 178 |

Số liệu có thể khác nếu bạn đã chủ động thêm/sửa danh mục. SQL chỉ thêm bản ghi thiếu, giữ nguyên các bản ghi trùng đã có (kể cả sửa số lượng/tình trạng), không nhân đôi khi chạy lại. Nếu mã bản ghi xung đột với tên/phòng khác thì SQL báo lỗi và hủy giao dịch thay vì ghi đè.

SQL không xóa hoặc sửa nội dung **loans**, **events**, bộ đếm phiếu, hồ sơ người dùng hay ảnh. Chỉ bổ sung nhãn cơ sở cho danh mục cũ, đổi ba tên công năng viết tắt đúng yêu cầu, thêm phòng/phương tiện CS3 còn thiếu và tăng phiên bản đồng bộ.

Bốn loại CS3 ghi Khá/TB/Kém/Không SD được giữ là **Chờ xác nhận**, chưa cho mượn. Các loại ghi Tốt giữ nguyên Tốt; đề xuất thanh lý không biến thành đã thanh lý.

Tải lại website bằng Ctrl+F5, chọn **Tất cả cơ sở** để thấy cả hai. Không chọn riêng Cơ sở 4 nếu muốn xem cả CS3.

## Bản offline

Giải nén bản mới vào thư mục trống rồi chạy **MO-UNG-DUNG.cmd** để mở đúng máy chủ mới. Dữ liệu đóng kèm đã đủ 8 phòng/192 đơn vị, không cần Supabase SQL. Nếu chép lại tệp dữ liệu offline cũ chỉ có 5 phòng/178 đơn vị vào bản mới thì phần CS3 vẫn thiếu; không thay dữ liệu cũ bằng dữ liệu mẫu nếu bạn có phiếu phát sinh cần giữ, hãy gửi lại để đối chiếu bổ sung an toàn.

## Bố cục

Máy tính từ 1280px chiều rộng: hai bảng Phòng thực hành cạnh nhau; Tổng quan hai hàng cơ sở với khoảng trống/chỉ số thu gọn. Không khóa cuộn hay giấu dữ liệu để ép vừa màn hình. Điện thoại, mức zoom lớn hoặc màn hình thấp vẫn cho cuộn để chữ đọc được; danh mục tăng nhiều phòng cũng cần thêm chiều cao.

Tệp SQL đã được rà soát và đối chiếu dữ liệu đóng gói, **chưa chạy trên project Supabase thật của bạn**. Nếu Run báo lỗi, dừng lại và gửi nguyên thông báo; không chạy mã reset để xử lý.

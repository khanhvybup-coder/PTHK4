# Đăng nhập bắt buộc trước khi vào web app4

| Tài khoản dùng chung | Tên đăng nhập | Mật khẩu ban đầu |
|---|---|---|
| Khoa KTHS | usernv5 | 1905 |
| Đơn vị khác | userkhac | 0506 |

Mật khẩu **0506** là chuỗi gồm bốn ký tự, giữ số 0 đầu. Hai tài khoản chỉ cấp quyền truy cập web app, chưa phải tài khoản quản lý cá nhân và không tự cấp quyền duyệt/sửa/xóa. Cả hai xem cùng dữ liệu hai cơ sở theo yêu cầu hiện tại; chưa có yêu cầu phân tách phạm vi xem giữa khoa và đơn vị khác.

## Cách hoạt động

1. Mở link thấy màn hình Đăng nhập, chưa thấy dữ liệu vận hành. Nhập đúng tên/mật khẩu mới tải danh mục và lịch sử từ API.
2. Phiên đăng nhập tối đa 8 giờ, lưu bằng cookie **HttpOnly, SameSite=Strict** và **Secure trên Netlify HTTPS**; JavaScript không đọc token phiên, không lưu mật khẩu đăng nhập trong localStorage/sessionStorage.
3. Có nút **Đăng xuất**; đăng xuất xóa cookie và tải lại màn hình đăng nhập, đóng kết nối dữ liệu. Tab khác sẽ bị chặn ở yêu cầu API kế tiếp/khi mở lại tab. Bản đã tải xuống/chụp ảnh không thể thu hồi.
4. Chưa đăng nhập, API state/events/action-unlock/commands/uploads/import/media đều trả 401, dù truy cập trực tiếp bằng URL. File source-data.js public chỉ còn cấu trúc rỗng, không có phương tiện/phòng. Dữ liệu seed nằm phía máy chủ. Phiên đăng nhập không bao giờ tự cấp token thao tác.
5. Khi mở phiếu, người mượn tự chọn 4 chữ số để dùng khi trả và khai báo đầy đủ. Quản lý CS3 Cao Duy Học / 3103; CS4 Trần Xuân Huấn / 3103. Khi được xin ý kiến: CS3 Đỗ Trung Tiến / 0112; CS4 Lê Văn Công / 0112; quản lý quyết định cuối như bản trước.

Đây là hai tài khoản dùng chung do máy chủ ứng dụng xác thực, **không cần tạo thêm người dùng trong Supabase Authentication**. Không thay/xóa hồ sơ Auth cũ. Nhật ký xử lý vẫn ghi người khai báo được xác thực theo từng thao tác; tên tài khoản truy cập không chứng minh người thao tác thực tế.

## Deploy vào website hiện tại

1. Sao lưu Supabase như thường lệ. Nếu đã có 8 phòng/192 đơn vị, không chạy lại SQL bổ sung CS3, không reset, không nhập đè seed.
2. Giải nén gói **PTHK4-online-dang-nhap-app4.zip**, cập nhật **toàn bộ** nội dung lên GitHub đang nối Netlify. Không chỉ thay index.html, không chỉ kéo thư mục site lên Netlify Drop. Phải thêm _app-login.cjs, login-gate.js/css cùng mã server và frontend liên quan.
3. Netlify giữ nguyên SUPABASE_URL và SUPABASE_SERVICE_ROLE_KEY, các biến mật khẩu thao tác/khóa ký cũ. Không đưa service-role key vào thư mục site.
4. Server đã có giá trị khởi tạo đúng hai tài khoản trên. Có thể đặt riêng trên Netlify:
   - KTHS_USERNV5_PASSWORD = 1905
   - KTHS_USERKHAC_PASSWORD = 0506
   - KTHS_APP_LOGIN_SECRET = một chuỗi ngẫu nhiên dài riêng (khuyến nghị). Nếu không đặt, dùng KTHS_ACTION_SECRET hoặc service-role key phía server để ký phiên.
   Không dùng tiền tố PUBLIC_/VITE_. Biến mật khẩu và khóa chỉ được truy cập ở Function. Đổi mật khẩu/khóa trên server rồi redeploy sẽ làm các phiên cũ mất hiệu lực.
5. Chờ **Published** rồi mở bằng cửa sổ ẩn danh. Phải thấy màn hình đăng nhập. Thử sai mật khẩu thì không vào; thử hai tài khoản đều vào; Đăng xuất trở về màn hình đăng nhập.
6. Sau khi đăng nhập, dữ liệu vận hành vẫn lấy từ kths_app_state/main hiện có (không đổi phiếu hoặc bộ đếm). Mã mới không ghi đè dữ liệu cũ bằng dữ liệu thử.

## Ảnh giao/trả và Storage

Ảnh mới trả về đường dẫn /api/media/... có kiểm tra phiên. Khi đọc dữ liệu, API chuyển các đường dẫn ảnh public cũ thuộc bucket kths-uploads của cùng Supabase sang đường dẫn API bảo vệ, không sửa URL trong lịch sử đã lưu.

Nếu **bucket ảnh cũ còn public**, ai đã biết URL public trước đây vẫn có thể mở ảnh trực tiếp ngoài ứng dụng. Để khóa cả những link cũ: **sau khi deploy mã đăng nhập**, chạy riêng **supabase/006_private_uploads_app_login.sql** một lần trên đúng project. Script chỉ đặt bucket kths-uploads thành private, không xóa ảnh hoặc dữ liệu. API máy chủ đọc ảnh bằng service-role key để người đã đăng nhập vẫn xem được. Chưa chạy SQL này trên project thật của bạn.

Không tắt RLS hoặc tạo policy cho anon đọc toàn bộ dữ liệu để sửa lỗi đăng nhập. Nếu có bản website cũ dùng chung project/bucket, cần cập nhật nó trước khi khóa bucket để tránh ảnh ở bản đó ngừng hiển thị. Link/ảnh đã được tải hoặc cache ở bên ngoài không thể thu hồi.

## Bản offline

Giải nén vào thư mục mới, chạy MO-UNG-DUNG.cmd để tự chọn đúng cổng. Cũng phải đăng nhập bằng hai tài khoản trên. Không mở HTML trực tiếp hoặc mở lại cổng cũ.

Gói offline có dữ liệu thử đóng kèm; không lấy dữ liệu Supabase đang chạy. Nếu muốn dùng tệp workflow-state.json cũ đã phát sinh dữ liệu, sao lưu cả thư mục trước khi chuyển. Không chép dữ liệu mẫu đè dữ liệu của bạn. Khởi động lại máy chủ offline sẽ yêu cầu đăng nhập lại.

## Giới hạn

Mật khẩu bốn số ngắn và tài khoản dùng chung không phù hợp làm xác thực danh tính cá nhân. Có giới hạn nhập sai 8 lần/5 phút theo IP trong từng tiến trình; trên serverless không phải bộ giới hạn phân tán toàn cục. Cân nhắc mật khẩu dài hơn và giới hạn truy cập mạng/WAF khi sử dụng rộng rãi. Bản này không tự thay cấu hình Netlify/Supabase thật.

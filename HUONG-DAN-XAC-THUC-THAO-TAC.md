# Xác thực tại từng thao tác — không dùng tài khoản topbar

**Bổ sung lớp vào app:** trước các bước dưới đây, phải đăng nhập **usernv5 / 1905** hoặc **userkhac / 0506**. Đây là hai tài khoản dùng chung để vào app, tách biệt quyền thao tác. Xem DANG-NHAP-APP4.md. Không còn cho xem dữ liệu API trước đăng nhập.

## Quy tắc mới

- Topbar có ngày, chuông và nút Đăng xuất của phiên app4; không có bộ chọn tên/mật khẩu tài khoản cá nhân. Không xóa tài khoản Supabase Auth cũ hoặc lịch sử.
- Bấm **Tạo phiếu mượn**: nhập **3103** rồi mới mở biểu mẫu trống. Phải nhập họ tên, đơn vị, phòng, mục đích, ngày mượn, ngày trả dự kiến, ghi chú, cơ sở cấp phương tiện và chọn phương tiện/nhập số lượng. Không có ghi chú thì ghi “Không”.
- Mỗi phiếu mới thuộc một cơ sở; phòng và phương tiện phải cùng cơ sở đó. Muốn mượn ở hai cơ sở, lập hai phiếu.
- **Cơ sở 3**: thêm/sửa/xóa phòng, phương tiện, nhập danh sách, duyệt/từ chối, giao và xác nhận đã trả: khai báo **Cao Duy Học** và mật khẩu **1807**.
- **Cơ sở 4**: các thao tác tương tự: khai báo **Trần Xuân Huấn** và mật khẩu **1807**.
- **Xin ý kiến theo cơ sở**: Học gửi cho **Đỗ Trung Tiến** (CS3); Huấn gửi cho **Lê Văn Công** (CS4). Người được xin ý kiến bấm **Cho ý kiến**, khai báo đúng họ tên và nhập **0112** (giữ số 0 đầu). Chỉ được cho ý kiến phiếu đang chờ và đã chỉ định đúng mình; không có quyền sửa/xóa danh mục hoặc quyết định cuối.
- Người dùng gửi yêu cầu trả bằng **3103** tại đúng phiếu; xác nhận đã trả vẫn phải do người quản lý đúng cơ sở nhập **1807**.
- Trước khi mở phần quản lý, hộp xác thực hiện đúng cơ sở. Xác thực thao tác có hạn 10 phút và chỉ lưu trong bộ nhớ tab, không lưu mật khẩu/token trong localStorage. Chuyển cơ sở hoặc mở thao tác mới cần xác thực tương ứng; khi lưu, máy chủ kiểm tra lại phạm vi.
- Quy trình: **quản lý xin ý kiến → người được chỉ định đồng ý/không đồng ý → quản lý đúng cơ sở quyết định cuối**. Sau khi gửi xin ý kiến, quản lý phải đợi phản hồi, không bỏ qua bước này. Không cần khôi phục tài khoản topbar.
- Phiếu cũ đang chờ một người không còn phụ trách (ví dụ Nguyễn Tấn Thương): quản lý đúng cơ sở bấm **Gửi lại xin ý kiến**, xác thực 1807 để chỉ định Tiến/Công theo quy tắc mới. Lịch sử xin ý kiến trước vẫn giữ nguyên; không tự đổi tên người đã xử lý cũ.
- Phiếu cũ có phòng/phương tiện thuộc nhiều cơ sở sẽ bị chặn quản lý để đối chiếu, không tự cấp quyền chéo.

## Triển khai online

1. Sao lưu Supabase trước khi cập nhật.
2. Cập nhật toàn bộ gói lên GitHub nối với Netlify; không kéo riêng thư mục site vào Netlify Drop.
3. Netlify giữ nguyên **SUPABASE_URL** và **SUPABASE_SERVICE_ROLE_KEY**. Không đặt service-role key hoặc mật khẩu thao tác vào thư mục site/GitHub public.
4. Có thể đặt biến server-only **KTHS_ACTION_SECRET** bằng chuỗi ngẫu nhiên dài riêng. Nếu không đặt, Function dùng service-role key hiện có làm khóa ký, không gửi khóa này xuống trình duyệt.
5. Mặc định đúng yêu cầu: **KTHS_MANAGER_ACTION_PASSWORD=1807**, **KTHS_APPROVER_ACTION_PASSWORD=0112**, **KTHS_BORROW_ACTION_PASSWORD=3103**. Các biến này chỉ đặt trên Netlify (không PUBLIC_/VITE_). Không cấu hình vẫn dùng các giá trị mặc định này; không nhập 0112 thành số 112.
6. Không cần tạo tài khoản Auth mới. Không cần tắt RLS. Các lệnh ghi chỉ qua Function có xác thực theo thao tác. Dữ liệu vẫn nằm trong kths_app_state/main.
7. Nếu đã có dữ liệu Cơ sở 3, không chạy SQL reset; chỉ cập nhật mã và redeploy cho bước xin ý kiến. Không cần tạo tài khoản Auth cho Tiến/Công. Nếu site chưa có ba phòng/8 loại phương tiện CS3: sau khi sao lưu và deploy, chạy **supabase/005_bo_sung_co_so_3_mot_lan.sql** để bổ sung cả hai, không cần thêm 003/004.

## Giới hạn bảo mật cần biết

Đây là mật khẩu dùng chung, không phải bằng chứng định danh: người biết tên và mật khẩu có thể khai báo tên quản lý. Nhật ký ghi tên đã khai báo/xác thực theo quy tắc, không được coi là xác minh danh tính ngoài đời. Người biết 3103 cũng có thể gửi yêu cầu trả cho phiếu khác. Chỉ gửi link và mật khẩu cho người được phép sử dụng.

Máy chủ kiểm tra mật khẩu, token ký, thời hạn, cơ sở của dữ liệu gốc và dữ liệu sau thay đổi; không tin tên/quyền do trình duyệt tự gửi. Có giới hạn thử sai theo IP trong từng tiến trình (8 lần/5 phút); ở serverless giới hạn này không phân tán toàn cục, không thay thế WAF/chống dò mật khẩu chuyên dụng. Mật khẩu bốn số dễ đoán, nên cân nhắc mật khẩu dài hơn khi dùng rộng rãi.

Bản online không còn phiên Supabase Auth để đăng ký kênh Realtime cá nhân; nó dùng kiểm tra phiên bản định kỳ và cập nhật ngay từ phản hồi thao tác trên tab hiện tại. Bản offline vẫn nhận sự kiện từ máy chủ nội bộ.

## Chạy thử offline

Giải nén ZIP vào thư mục mới, chạy **MO-UNG-DUNG.cmd**, để ứng dụng tự chọn cổng và mở đúng phiên bản. Đã bỏ dòng nhãn vàng theo yêu cầu; kiểm tra có hai cơ sở và tổng 8 phòng/192 đơn vị trong dữ liệu đóng kèm. Không mở lại cổng cũ. Không ghi đè bản dữ liệu phát sinh ở thư mục khác.

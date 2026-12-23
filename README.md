# KTHS — Cơ sở 3/4, xác thực theo thao tác

**Bản đăng nhập web app4:** bắt buộc đăng nhập trước khi vào app: **usernv5 / 1905** (Khoa KTHS), **userkhac / 0506** (Đơn vị khác). Xem **DANG-NHAP-APP4.md**. Cần deploy toàn bộ frontend + Function mới, không chỉ bốn tệp giao diện. Không reset dữ liệu hoặc tạo thêm Supabase Auth user. Các mật khẩu thao tác vẫn giữ nguyên.

**Cập nhật mới:** bỏ dòng vàng và thu gọn hai cơ sở trên desktop. Nếu vẫn thấy 5 phòng/178 đơn vị thì dữ liệu Supabase chưa có CS3: xem **CAP-NHAT-CO-SO-3.md**, sao lưu rồi chạy **supabase/005_bo_sung_co_so_3_mot_lan.sql** một lần. Chỉ deploy giao diện không tự thêm dữ liệu đang thiếu.

Đọc **HUONG-DAN-XAC-THUC-THAO-TAC.md** trước khi triển khai. Bản này thay thế giao diện tài khoản/mật khẩu cũ trên topbar. Không cần chạy setup-auth-users.cjs; không xóa tài khoản Supabase cũ.

## Quyền sử dụng

- Xem dữ liệu: bắt buộc có phiên đăng nhập web app4 hợp lệ. Hai tài khoản chỉ cấp quyền vào app, không cấp quyền quản lý.
- Người mượn tự chọn mật khẩu gồm 4 chữ số khi mở phiếu. Khi trả phương tiện, nhập lại mật khẩu của phiếu đó.
- Quản lý Cơ sở 3: khai báo Cao Duy Học, mật khẩu 3103.
- Quản lý Cơ sở 4: khai báo Trần Xuân Huấn, mật khẩu 3103.
- Khi Học/Huấn xin ý kiến: CS3 là Đỗ Trung Tiến, CS4 là Lê Văn Công, mật khẩu 0112. Chỉ người đã được chỉ định mới cho ý kiến, sau đó quản lý quyết định cuối; đang chờ thì không được bỏ qua. Người cho ý kiến không có quyền sửa/xóa/duyệt cuối.
- Quản lý chỉ được thêm/sửa/xóa, nhập danh sách, duyệt/từ chối, giao và xác nhận đã trả ở đúng cơ sở. Máy chủ kiểm tra từng lệnh; chỉ ẩn/hiện nút trên giao diện không cấp quyền ghi.
- Tên và mật khẩu dùng chung không chứng minh danh tính thực tế; nhật ký ghi tên khai báo. Mật khẩu bốn số dễ đoán; chỉ chia sẻ cho người được phép.

## Dữ liệu gói

8 phòng (Cơ sở 3: 3 phòng, 30 chỗ/phòng; Cơ sở 4: 5 phòng). 80 loại/192 đơn vị phương tiện, gồm 8 loại/14 đơn vị CS3. Bốn loại CS3 Chờ xác nhận không cho mượn. 19 phiếu cũ được giữ trong dữ liệu khởi tạo; dữ liệu đang sử dụng trên Supabase không bị thay thế khi deploy.

Dữ liệu vận hành online là dòng main của kths_app_state, không phải các bảng chuẩn hóa rooms/equipment/loans hay file seed. Không reset dữ liệu để cập nhật giao diện.

## Deploy

1. Sao lưu dòng main đang dùng.
2. Cập nhật toàn bộ nội dung gói lên GitHub nối với Netlify. Root có package.json, package-lock.json, netlify.toml, site, netlify/functions. Không dùng Netlify Drop cho riêng site.
3. Netlify giữ SUPABASE_URL và SUPABASE_SERVICE_ROLE_KEY. Khóa chỉ nằm ở server. Có thể đặt KTHS_ACTION_SECRET dài/ngẫu nhiên riêng; nếu không đặt, server ký token bằng service-role key. Biến mật khẩu tùy chọn: KTHS_MANAGER_ACTION_PASSWORD (3103), KTHS_APPROVER_ACTION_PASSWORD (0112, giữ số 0 đầu).
4. Chờ Published. Đăng nhập bằng một trong hai tài khoản app4; RLS giữ nguyên. Không cần đăng nhập Supabase Auth trên giao diện. Chỉ Function giữ service-role key được đọc/ghi document sau kiểm tra phiên và quyền thao tác.
5. Nếu project mới, chạy supabase/001_schema.sql để tạo cấu trúc, rồi mở site để khởi tạo dữ liệu đóng kèm. Không cần tạo 9 tài khoản Auth.
6. Project cũ đã đủ dữ liệu CS3: không cần thêm SQL. Nếu chưa có CS3: sau khi sao lưu và deploy, chạy supabase/005_bo_sung_co_so_3_mot_lan.sql để bổ sung cả phòng và phương tiện trong một giao dịch. Không cần chạy thêm 003/004, không reset phiếu.
7. Mở cửa sổ ẩn danh phải thấy Đăng nhập; chưa đăng nhập API state/events cũng trả 401. Sau đăng nhập topbar có Đăng xuất, không có bộ chọn tài khoản cá nhân. Mở phiếu và tự đặt mật khẩu 4 chữ số cho lần mượn đó; quản lý đúng tên/cơ sở và 3103; cho ý kiến đúng người và 0112; sai cơ sở trả 403.

Các file setup-auth-users.cjs, supabase-auth.js và schema profiles là tài liệu/mã tương thích cũ, không được nạp hay sử dụng trong luồng giao diện hiện tại; không dùng chúng để cấp quyền cho bản này.

## Phiếu mượn

Biểu mẫu mở trống, không tự lấy tên tài khoản. Bắt buộc họ tên, đơn vị, phòng (hoặc Khác), mục đích, ngày mượn/trả, ghi chú, cơ sở, phương tiện và số lượng. Chưa có ghi chú thì ghi Không. Lập phiếu riêng cho mỗi cơ sở. Phiếu cũ nhiều cơ sở cần đối chiếu, không tự cấp quyền chéo.

## Nhập phương tiện từ tệp

Quản lý đúng cơ sở mở Thêm phương tiện → Tải danh sách từ tệp, xác thực trước khi đọc/nhập. Hỗ trợ XLSX/XLS, DOCX/DOC, PDF có chữ, CSV/TSV/TXT; tối đa 4 MB, 200 dòng. Xem trước, sửa dữ liệu rồi xác nhận. File ảnh quét cần nhận dạng chữ trước. Không nhập lẫn phòng thuộc hai cơ sở trong một lần xác thực.

Tiêu đề cột: Phương tiện, Model/Hãng sản xuất/Xuất xứ, Phòng, Tổng, Tình trạng; có thể thêm Loại phương tiện. Bốn nhóm như danh mục hiện tại. Chờ xác nhận là trạng thái hợp lệ nhưng không cho mượn.

## Đồng bộ và giới hạn

Tab vừa thao tác áp dụng phản hồi ngay. Bản online không còn phiên Auth để nghe Realtime cá nhân; dùng kiểm tra phiên bản định kỳ (10 giây khi hiển thị). Offline dùng SSE nội bộ. Không mở dữ liệu riêng tư/RLS cho anon chỉ để lấy Realtime.

Token thao tác 10 phút, chỉ giữ trong bộ nhớ tab. Giới hạn sai mật khẩu trong từng tiến trình 8 lần/5 phút; với serverless không phải giới hạn toàn cục. Không coi đây là thay thế xác thực cá nhân mạnh cho hệ thống nhạy cảm.

# Vị Quê Restaurant

Bài tập lớn môn lập trình web. Khách có thể xem thực đơn, đặt món mang về, theo dõi đơn, gửi liên hệ và đặt bàn. Quản lý dùng trang quản trị để cập nhật món, xử lý đơn pickup và xác nhận hoặc hủy đặt bàn.

**Bản chạy thử:** [Website Vị Quê trên Render](https://vi-que-restaurant.onrender.com/)

## Chạy từ một bản clone mới trên Windows

Dùng PowerShell với Git, Node.js và npm. Nhóm đã chạy dự án bằng **Node.js 24.19.0, npm 11.17.0**. Ví dụ dưới đây dùng MongoDB 8 qua Docker Desktop. Nếu dùng Atlas, bỏ qua lệnh Docker và xem phần cấu hình Atlas trong [hướng dẫn máy chủ](server/README.md).

1. Clone nhánh nộp bài và vào thư mục dự án. Với repo riêng tư, tài khoản GitHub cần có quyền đọc.

   ```powershell
   git clone --branch main https://github.com/phucnguyenkhac-ptit/Du-an-cuoi-ky-lap-trinh-.git
   cd Du-an-cuoi-ky-lap-trinh-
   ```

2. Mở Docker Desktop. Lần đầu, tạo MongoDB cục bộ với vùng lưu trữ riêng:

   ```powershell
   docker run -d --name nha-hang-vi-que -p 127.0.0.1:27020:27017 -v vi_que_mongo_data:/data/db mongo:8
   ```

   Nếu đã có container cùng tên từ lần thực hành trước, chạy `docker start nha-hang-vi-que`. Kiểm tra bằng `docker exec nha-hang-vi-que mongosh --quiet --eval "db.runCommand({ ping: 1 })"`. Kết quả mong đợi là `ok: 1`.

3. **Tạo tệp `server/.env`** theo [mẫu cấu hình máy chủ](server/README.md#cấu-hình-local). Hai biến cần cho lần chạy đầu tiên là `MONGODB_URI` và `SESSION_SECRET`.

4. Từ thư mục gốc vừa clone, build giao diện React, cài thư viện API rồi chạy Express:

   ```powershell
   cd menu-client
   npm.cmd ci
   npm.cmd run build
   cd ../server
   npm.cmd ci
   node app.cjs
   ```

5. Giữ cửa sổ chạy API mở. Truy cập [kiểm tra kết nối](http://127.0.0.1:3000/api/health). Khi trường `mongodb` hiện **Đã kết nối**, mở [trang chủ local](http://127.0.0.1:3000/) và [trang đăng ký](http://127.0.0.1:3000/register.html). Dùng `Ctrl+C` để dừng API.

## Kiểm tra các chức năng chính

| Chức năng | Cách kiểm tra | Kết quả mong đợi |
| --- | --- | --- |
| Tài khoản | Đăng ký, đăng nhập rồi đăng xuất. Thử đăng ký lại cùng email. | Lần đầu tạo tài khoản khách. Email đã đăng ký được báo trùng. |
| Thực đơn và pickup | Quản lý thêm món nếu database mới. Khách đăng nhập, chọn món tại `/thuc-don`, gửi đơn từ giỏ. | Khách xem đơn tại `/lich-su`. Quản lý thấy đơn tại `/quan-ly/pickup`. |
| Đặt bàn | Mở `/reserve.html` khi đăng xuất, đăng nhập theo lời nhắc, rồi gửi phiếu cho ngày mai. | Phiếu chờ xuất hiện ở `/admin`. Chỉ khi quản lý xác nhận thì lịch mới trừ bàn. Hủy trước giờ đến sẽ trả bàn về lịch. |
| Liên hệ và email | Cấu hình Brevo rồi gửi một tin có tiêu đề dễ nhận biết tại `/contact.html`. | Hộp thư nhà hàng nhận được nội dung và có thể trả lời địa chỉ khách đã nhập. |
| Quên mật khẩu | Dùng email đã đăng ký mà bạn có thể mở hộp thư tại `/forgot-password.html`. | Liên kết trong email mở đúng website theo `APP_URL` và cho phép đặt mật khẩu mới. |

## Cấu trúc và tài liệu

| Thư mục | Nội dung |
| --- | --- |
| `client/` | HTML, CSS và JavaScript của trang chủ, liên hệ, tài khoản, đặt bàn và một phần giao diện quản lý. Express phục vụ trực tiếp. |
| [menu-client/](menu-client/README.md) | React, Vite, Zustand. Cách build thực đơn, giỏ hàng, lịch sử và màn hình quản lý pickup. |
| [server/](server/README.md) | Express, Mongoose, MongoDB, phiên đăng nhập và Brevo. Có hướng dẫn tạo quản lý thử, kiểm tra dữ liệu và triển khai Render. |

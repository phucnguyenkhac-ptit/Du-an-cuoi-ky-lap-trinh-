# Máy chủ Vị Quê

Express phục vụ API, các trang HTML trong `client/` và bản build React trong `menu-client/dist/` trên cùng một cổng. Điểm khởi chạy là `app.cjs`. Quy trình cài đầy đủ nằm trong [README gốc](../README.md).

## Cấu hình local

Tạo tệp **`.env` trong thư mục `server`**. Tạo khóa phiên riêng bằng lệnh sau rồi sao chép kết quả vào `SESSION_SECRET`:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27020/vi_que_test
SESSION_SECRET=THAY_BANG_KHOA_VUA_TAO
PORT=3000
APP_URL=http://127.0.0.1:3000
```

Dùng MongoDB Atlas bằng cách thay `MONGODB_URI` bằng URI do Atlas cung cấp, chỉ rõ tên database sau hostname. Tạo database user có quyền đọc/ghi database đã chọn và thêm IP của máy chạy API vào IP Access List. Database dùng chung của nhóm tên `vi_que`. Khi thử thêm, sửa món hoặc tạo quản lý, dùng database test riêng.

**Để gửi email**, thêm các biến sau. Dùng API key Brevo và địa chỉ người gửi đã xác minh. Đặt lại mật khẩu còn cần `APP_URL` khớp địa chỉ web đang mở. Ứng dụng gửi yêu cầu liên hệ và thông báo đặt bàn tới hộp thư nhà hàng cấu hình trong `services/mailer.cjs`.

```dotenv
BREVO_API_KEY=THAY_BANG_API_KEY_BREVO
MAIL_FROM_EMAIL=THAY_BANG_EMAIL_DA_XAC_MINH
MAIL_FROM_NAME=Vị Quê Restaurant
```

Git đã bỏ qua `.env`. Lưu khóa thật trên máy cá nhân hoặc trong Environment của Render. Khi đổi cấu hình local, khởi động lại tiến trình Node. Nếu trước đó đã gán `$env:PORT` hoặc `$env:MONGODB_URI` trong PowerShell, các giá trị đó được ưu tiên hơn tệp. Mở PowerShell mới để dùng lại cấu hình trong tệp.

## Dữ liệu và tài khoản quản lý thử

Server khởi tạo 32 bàn khi kết nối database mới, gồm 16 bàn 4 chỗ, 8 bàn 6 chỗ và 8 bàn 8 chỗ. Các collection chính gồm `users`, `sessions`, `menuItems`, `orders`, `tables` và `reservations`. Thực đơn và tài khoản của nhóm trên Atlas không tự sao chép vào Docker local.

Để thử quyền quản lý trên **database Docker local**:

1. Đăng ký một tài khoản thử tại `/register.html`, ví dụ `quanly-local@example.test`. Tự đặt mật khẩu dài 15–128 ký tự.
2. Mở Mongo Shell đúng database:

   ```powershell
   docker exec -it nha-hang-vi-que mongosh vi_que_test
   ```

3. Trong Mongo Shell, cập nhật đúng email vừa đăng ký. Kiểm tra `matchedCount` bằng 1, sau đó nhập `exit`.

   ```javascript
   db.users.updateOne(
     { email: "quanly-local@example.test" },
     { $set: { role: "admin" } }
   )
   ```

4. Đăng nhập lại bằng tài khoản đó, mở `/admin`. Nếu thực đơn trống, vào **Quản lý thực đơn** để thêm món thử. Dùng một tài khoản khách riêng để thử giỏ hàng và đặt bàn.

## Kiểm tra API và cơ chế giữ bàn

| Đường dẫn | Ý nghĩa |
| --- | --- |
| `GET /api/health` | Trạng thái API và kết nối MongoDB |
| `GET /api/menu-items` | Thực đơn công khai |
| `GET /api/auth/me` | Tài khoản trong phiên hiện tại. Trả 401 khi chưa đăng nhập |
| `POST /api/reservations` | Khách đã đăng nhập gửi phiếu chờ xác nhận |
| `GET /api/manager/reservations?status=pending` | Quản lý xem phiếu chờ |
| `GET /api/manager/orders` | Quản lý xem đơn pickup |

Một lượt đặt bàn kéo dài 2 giờ. Lượt 10:30–12:30 giữ bàn trong các khoảng nửa giờ bắt đầu lúc 10:30, 11:00, 11:30 và 12:00. Lúc 12:30 bàn có thể phục vụ lượt tiếp theo.

Từ thư mục `server`, chạy `node scripts/check-reservation-storage.cjs` để kiểm tra khởi tạo bàn, hai quản lý tranh cùng bàn và giải phóng bàn sau khi hủy. Script dùng cố định `127.0.0.1:27020/vi_que_test`, tạo phiếu thử rồi xóa các phiếu do nó tạo.

## Triển khai trên Render

Dùng **Web Service** chạy Node, kết nối repo và chọn nhánh **main**. Với **Root Directory để trống** (thư mục gốc repo), có thể dùng:

| Thiết lập | Giá trị |
| --- | --- |
| Build Command | `npm ci --prefix server && npm ci --include=dev --prefix menu-client && npm run build --prefix menu-client` |
| Start Command | `node server/app.cjs` |
| Environment | `MONGODB_URI` trỏ tới Atlas, `SESSION_SECRET`, `APP_URL` là URL HTTPS của dịch vụ, cùng các biến Brevo ở trên |
| Health Check Path | `/api/health` |

Thêm từng dải IP outbound của dịch vụ Render vào IP Access List của Atlas. Server tự dùng `PORT` của Render và lắng nghe trên `0.0.0.0`. Sau khi bản triển khai báo **Live**, kiểm tra [API công khai](https://vi-que-restaurant.onrender.com/api/health) rồi mở [trang thực đơn](https://vi-que-restaurant.onrender.com/thuc-don).

## Xử lý lỗi thường gặp

| Dấu hiệu | Kiểm tra |
| --- | --- |
| npm báo thiếu `package.json` | Chạy npm trong `server` hoặc `menu-client` tương ứng. |
| `Cannot find module 'express'` | Chạy `npm.cmd ci` trong `server`. |
| `ECONNREFUSED 127.0.0.1:27020` | Mở Docker Desktop và kiểm tra container bằng `docker ps -a`. |
| Trang chủ chạy nhưng `/thuc-don` chưa mở được | Build lại `menu-client` và kiểm tra tệp `menu-client/dist/index.html`. |
| API chạy nhưng không nhận được thư | Kiểm tra API key, sender đã xác minh, thư rác và log Brevo. Với thư đặt lại mật khẩu, kiểm tra cả `APP_URL`. |

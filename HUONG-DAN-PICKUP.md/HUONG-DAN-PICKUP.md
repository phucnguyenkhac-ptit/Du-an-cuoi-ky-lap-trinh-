# Phần pickup (TV4): giỏ hàng, đặt món mang về, theo dõi đơn

Tài liệu này mô tả cách chạy dự án và những điều cần biết khi ghép phần pickup với phần của các thành viên khác.

## 1. Chạy bằng Docker

Cần có Docker Desktop. Từ thư mục gốc của repo:

```
docker compose up -d --build
```

| Dịch vụ | Địa chỉ | Ghi chú |
|---|---|---|
| client | http://localhost:5173 | bản đã build, do nginx phục vụ |
| server | http://localhost:5000 | API, kiểm tra nhanh tại `/api/health` |
| mongo | localhost:27017 | cơ sở dữ liệu `vi_que`, lưu trong volume `mongo-data` |

- Dừng: `docker compose down`. Dữ liệu vẫn còn. Thêm `-v` thì xóa cả dữ liệu.
- Sau khi sửa code phải chạy lại `docker compose up -d --build` mới thấy thay đổi.

### Nạp thực đơn lần đầu

Cơ sở dữ liệu mới chưa có món nào. Việc nạp chạy trên máy thật (cần Node.js 22 trở lên), trong lúc Docker đang chạy.

1. Tạo file `server/.env` với nội dung:

```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/vi_que
CLIENT_URL=http://localhost:5173
```

2. Chạy:

```
cd server
npm install
npm run seed
```

Mở http://localhost:5173/thuc-don để kiểm tra đã có món. Chỉ cần nạp một lần.

## 2. Chạy khi đang phát triển

```
docker compose up -d mongo server
docker compose stop client
cd client
npm install
npm run dev
```

Client phải chạy ở cổng 5173, vì server chỉ cho phép địa chỉ này gọi API (biến `CLIENT_URL`). Nếu Vite báo cổng 5173 đang bận thì còn một bản client khác đang chạy, hãy tắt nó trước.

## 3. Các trang

| Đường dẫn | Người dùng | Nội dung |
|---|---|---|
| `/gio-hang` | khách | giỏ hàng, lưu nháp lên server, form đặt món |
| `/lich-su` | khách | lịch sử đơn pickup, hủy đơn đang chờ |
| `/quan-ly/pickup` | quản lý | đơn theo ngày hẹn, lọc theo trạng thái, chuyển trạng thái |
| `/lien-he` | mọi người | trang Liên hệ chuyển từ nguyên mẫu |
| `/thuc-don`, `/thuc-don/:id`, `/quan-ly/thuc-don` | | trang của TV2, đặt trong khung chung của TV4 |

## 4. Tài khoản demo (bản tạm)

Chưa có đăng nhập thật, nên các trang giỏ hàng, lịch sử và quản lý pickup có khung "Tài khoản demo" với ba tài khoản: Khách 1, Khách 2, Quản lý. Mỗi tab trình duyệt nhớ một tài khoản riêng, nên có thể mở một tab khách và một tab quản lý cùng lúc.

Khi gọi API trực tiếp, gửi header `Authorization: Bearer <token>` với token là `demo-khach1`, `demo-khach2` hoặc `demo-quanly`.

## 5. API pickup

Thành công trả `{ data }` (204 không có body). Lỗi trả `{ error: { code, message } }`.

| Phương thức và đường dẫn | Quyền | Việc |
|---|---|---|
| `POST /api/orders/drafts` | đã đăng nhập | tạo nháp từ `{ items: [{ menuItemId, quantity }] }`, mỗi khách một nháp |
| `GET /api/orders/drafts` | đã đăng nhập | nháp của mình, kèm tên, giá và tình trạng món hiện tại |
| `PATCH /api/orders/drafts/:id` | đã đăng nhập | thay danh sách món của nháp |
| `DELETE /api/orders/drafts/:id` | đã đăng nhập | xóa nháp |
| `POST /api/orders/drafts/:id/submit` | đã đăng nhập | nhận `{ pickupAt, phone, note, expectedTotal }`, chuyển nháp thành đơn `pending` |
| `GET /api/orders/me` | đã đăng nhập | các đơn đã đặt của mình |
| `PATCH /api/orders/:id/cancel` | đã đăng nhập | hủy đơn của mình khi còn `pending` |
| `GET /api/manager/orders` | admin | đơn lọc theo `date` (ngày hẹn, giờ Việt Nam) và `status` |
| `PATCH /api/manager/orders/:id/status` | admin | nhận `{ status }`, chuyển trạng thái đơn |
| `GET /api/manager/pickup-summary` | admin | số đơn theo từng trạng thái của ngày hẹn `date` |

## 6. Quy tắc

- Giờ nhận: từ 10:30 đến 22:00 giờ Việt Nam, đặt trước ít nhất 30 phút, không quá 7 ngày.
- Trạng thái: `draft → pending → preparing → ready → completed`, và `canceled`.
- Quản lý được chuyển: `pending` sang `preparing` hoặc `canceled`; `preparing` sang `ready` hoặc `canceled`; `ready` sang `completed` hoặc `canceled`.
- Khi đặt, server kiểm tra lại món còn bán và tổng tiền. Món hết hoặc giá đã đổi thì trả 409 để khách xem lại giỏ.
- Giỏ tối đa 50 dòng, mỗi dòng tối đa 99 phần. Số điện thoại dạng `0xxxxxxxxx` hoặc `+84xxxxxxxxx`.

## 7. Kiểm thử API

Khi server đang chạy ở cổng 5000, trong PowerShell:

```
cd server
Get-ChildItem src\dev\pickup-tests\*.mjs | ForEach-Object { "$($_.Name):"; node $_.FullName | Select-Object -Last 1 }
```

Kết quả mong đợi: 15, 21, 17 và 34 phép kiểm đạt, 0 lỗi. Các script có tạo đơn thử. Xóa toàn bộ đơn bằng:

```
docker compose exec mongo mongosh vi_que --eval "db.orders.deleteMany({})"
```

## 8. Phần tạm, cần thay khi ghép đăng nhập thật của TV1

- `server/src/middleware/auth.pickup.temp.js`: thay `requireAuth` và `requireRole` bằng middleware thật. Các route pickup cần `req.user = { _id, name, role }`, vai trò quản lý tên là `admin`.
- `client/src/store/demoSession.temp.js` và `client/src/components/DemoAccountBar.jsx`: thay bằng trạng thái đăng nhập thật. Nơi đang dùng: `SiteLayout.jsx`, `CartPage.jsx`, `HistoryPage.jsx`, `ManagerPickupPage.jsx`, `store/cartSync.js`.
- `getAuthToken()` trong `client/src/integration/menuBridge.js`: trả về token thật.
- `client/src/App.jsx`: bọc `/quan-ly/pickup` bằng route bảo vệ của TV1.
- Tên người đặt hiện lấy từ tài khoản, đơn chỉ lưu số điện thoại (đúng model trong đề). Khi có tài khoản thật, trang quản lý có thể hiện thêm tên khách lấy từ `userId`.

## 9. File của TV2 mà phần pickup có sửa

- `server/src/app.js`: thêm 2 dòng để gắn `orderRoutes`.
- `client/src/App.jsx`: thêm route của TV4, đặt các trang thực đơn vào `MenuLayout`, bỏ thanh liên kết tạm.
- `client/src/integration/menuBridge.js`: `addToCart` nối vào giỏ Zustand, `getAuthToken` lấy token demo.
- `client/package.json`, `client/package-lock.json`: thêm `zustand`.

Không sửa `MenuPage.jsx`, `MenuDetailPage.jsx`, `AdminMenuPage.jsx` hay `menu.css`. Giao diện xanh của các trang thực đơn đến từ `client/src/components/MenuLayout.jsx` và `client/src/styles/menu-theme.css`; bỏ `MenuLayout` khỏi `App.jsx` thì các trang đó về giao diện cũ.

## 10. Điểm khác với khung chung

- Server chạy cổng 5000, cấu trúc thư mục `models/ controllers/ routes/` theo nền của TV2.
- Client gọi API qua `VITE_API_URL` (mặc định `http://localhost:5000/api`) và CORS, không dùng proxy của Vite.
- Route thực đơn của TV2 trả JSON trực tiếp và lỗi dạng `{ message }`; route pickup theo quy ước `{ data }` và `{ error }`.
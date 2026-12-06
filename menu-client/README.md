# Giao diện thực đơn và pickup

Phần này dùng React, React Router, Zustand và Vite. Khách có thể xem thực đơn, thêm món vào giỏ, gửi đơn pickup và theo dõi trạng thái. Quản lý có thể cập nhật món và xử lý đơn.

## Build và mở đúng giao diện

Từ thư mục gốc repo, chạy trong PowerShell:

```powershell
cd menu-client
npm.cmd ci
npm.cmd run build
```

Vite tạo `menu-client/dist/index.html` và các tài nguyên đi kèm. Express phục vụ tài nguyên qua `/menu-app/`. Khởi động API theo [hướng dẫn máy chủ](../server/README.md) rồi mở [thực đơn](http://127.0.0.1:3000/thuc-don). Mở website qua cùng địa chỉ và cổng của Express để các yêu cầu `/api` và cookie đăng nhập dùng chung origin.

| Trang | Đường dẫn |
| --- | --- |
| Thực đơn và chi tiết món | `/thuc-don`, `/thuc-don/:id` |
| Giỏ và lịch sử của khách | `/gio-hang`, `/lich-su` |
| Quản lý món và đơn pickup | `/quan-ly/thuc-don`, `/quan-ly/pickup` |

## Khi sửa mã

- Sau khi sửa React trong `src/`, chạy lại `npm.cmd run build` rồi tải lại trang đang mở qua Express.
- Chạy `npm.cmd run lint` trong thư mục này để kiểm tra mã bằng oxlint.
- `npm.cmd run dev` mở Vite để phát triển giao diện. Cấu hình hiện tại không khai báo proxy cho `/api`. Để kiểm tra toàn bộ luồng đăng nhập, giỏ và pickup, dùng bản build do Express phục vụ như trên.
- CSS, HTML và JavaScript của trang đăng nhập, liên hệ và đặt bàn nằm ở `../client/`. Express phục vụ trực tiếp các tệp này.

Xem [README gốc](../README.md) để chạy cả hệ thống từ một bản clone mới.

// ĐIỂM NỐI với phần của bạn cùng nhóm. Chỉ cần sửa file này khi ghép code.
import { useCart } from "../store/cartStore.js"
import { getDemoToken } from "../store/demoSession.temp.js"

// 1) Lấy token đăng nhập của TV1 (JWT).
// TODO: sửa theo cách TV1 lưu token (AuthContext, localStorage...). Ví dụ:
//   import { useAuth } from "../context/AuthContext"  → lấy token trong component rồi truyền xuống
// Tạm thời lấy token của tài khoản demo đang chọn ở tab này (store/demoSession.temp.js).
export function getAuthToken() {
  return getDemoToken() || undefined
}

// 2) Hợp đồng với TV4: addItem({ menuItemId, name, price }).
// Đã nối vào giỏ Zustand của TV4 (store/cartStore.js).
export function addToCart(item) {
  const payload = { menuItemId: item._id, name: item.name, price: item.price }   // ĐÚNG hợp đồng, không đổi tên trường
  useCart.getState().addItem(payload)
  return payload
}
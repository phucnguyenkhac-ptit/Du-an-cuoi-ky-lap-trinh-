// ĐIỂM NỐI với phần của bạn cùng nhóm. Chỉ cần sửa file này khi ghép code.

// 1) Lấy token đăng nhập của TV1 (JWT).
// TODO: sửa theo cách TV1 lưu token (AuthContext, localStorage...). Ví dụ:
//   import { useAuth } from "../context/AuthContext"  → lấy token trong component rồi truyền xuống
// Tạm thời đọc từ localStorage với khóa "token".
export function getAuthToken() {
  try {
    return localStorage.getItem("token") || undefined
  } catch {
    return undefined
  }
}

// 2) Hợp đồng với TV4: addItem({ menuItemId, name, price }).
// TODO: khi TV4 xong giỏ món (Redux/Zustand), nối vào đây. Ví dụ với Zustand:
//   import { useCartStore } from "../store/cartStore"
//   const addItem = useCartStore.getState().addItem
// Ví dụ với Redux Toolkit:
//   import { store } from "../store"; import { addItem } from "../store/cartSlice"
//   store.dispatch(addItem(payload))
export function addToCart(item) {
  const payload = { menuItemId: item._id, name: item.name, price: item.price }   // ĐÚNG hợp đồng, không đổi tên trường
  // Thay dòng dưới bằng lời gọi addItem thật của TV4:
  console.info("[TV2→TV4] addItem", payload)
  return payload
}

// BẢN TẠM của TV4: "đăng nhập" bằng tài khoản demo cho đến khi nhóm có đăng nhập thật.
// Token được lưu ở localStorage với khóa "token", đúng chỗ getAuthToken() trong
// integration/menuBridge.js đang đọc. Server nhận các token này ở middleware/auth.pickup.temp.js.
// Khi có đăng nhập thật: thay nơi dùng useDemoSession bằng trạng thái đăng nhập của nhóm rồi xóa file này.
import { create } from "zustand"

export const DEMO_ACCOUNTS = [
  { token: "demo-khach1", label: "Khách 1", role: "customer" },
  { token: "demo-khach2", label: "Khách 2", role: "customer" },
  { token: "demo-quanly", label: "Quản lý", role: "admin" }
]

const findAccount = token => DEMO_ACCOUNTS.find(account => account.token === token) ?? null

function readToken() {
  try {
    return localStorage.getItem("token")
  } catch {
    return null
  }
}

export const useDemoSession = create(set => ({
  account: findAccount(readToken()),
  signIn: token => {
    try { localStorage.setItem("token", token) } catch { /* trình duyệt chặn localStorage */ }
    set({ account: findAccount(token) })
  },
  signOut: () => {
    try { localStorage.removeItem("token") } catch { /* trình duyệt chặn localStorage */ }
    set({ account: null })
  }
}))
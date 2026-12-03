// BẢN TẠM của TV4: "đăng nhập" bằng tài khoản demo cho đến khi nhóm có đăng nhập thật.
// Mỗi tab trình duyệt nhớ tài khoản riêng (sessionStorage), nên có thể mở một tab là khách
// và một tab là quản lý cùng lúc. Bấm F5 vẫn giữ tài khoản của tab; tab mới mở thì chưa chọn ai.
// integration/menuBridge.js lấy token của tab hiện tại qua getDemoToken().
// Server nhận các token này ở middleware/auth.pickup.temp.js.
// Khi có đăng nhập thật: thay nơi dùng useDemoSession bằng trạng thái đăng nhập của nhóm rồi xóa file này.
import { create } from "zustand"

export const DEMO_ACCOUNTS = [
  { token: "demo-khach1", label: "Khách 1", role: "customer" },
  { token: "demo-khach2", label: "Khách 2", role: "customer" },
  { token: "demo-quanly", label: "Quản lý", role: "admin" }
]

const STORAGE_KEY = "vq-demo-token"

const findAccount = token => DEMO_ACCOUNTS.find(account => account.token === token) ?? null

function readToken() {
  try {
    // Bản trước lưu chung ở localStorage với khóa "token", khiến tab này gửi nhầm tài khoản
    // vừa chọn ở tab khác. Dọn giá trị cũ đó đi; token thật của TV1 (nếu có) không bị đụng tới.
    if (localStorage.getItem("token")?.startsWith("demo-")) localStorage.removeItem("token")
    return sessionStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export const useDemoSession = create(set => ({
  account: findAccount(readToken()),
  signIn: token => {
    try { sessionStorage.setItem(STORAGE_KEY, token) } catch { /* trình duyệt chặn bộ nhớ của tab */ }
    set({ account: findAccount(token) })
  },
  signOut: () => {
    try { sessionStorage.removeItem(STORAGE_KEY) } catch { /* trình duyệt chặn bộ nhớ của tab */ }
    set({ account: null })
  }
}))

// Token của tài khoản đang chọn ở tab này. Mọi lệnh gọi API lấy token qua đây,
// nên tài khoản hiện trên màn hình luôn là tài khoản gửi yêu cầu.
export const getDemoToken = () => useDemoSession.getState().account?.token
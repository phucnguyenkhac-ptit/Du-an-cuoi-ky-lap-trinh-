import { useEffect } from "react"
import { startCartSync } from "../store/cartSync.js"

// Bật việc đồng bộ giỏ với server cho toàn ứng dụng. Đặt một lần trong App.jsx, không hiển thị gì.
export default function CartSync() {
  useEffect(() => startCartSync(), [])
  return null
}
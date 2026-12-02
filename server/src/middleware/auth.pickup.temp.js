// BẢN TẠM của TV4: nhận diện người dùng bằng token demo cố định, chỉ để chạy thử phần pickup
// khi chưa ghép được đăng nhập thật (JWT) của nhóm.
// Khi nhóm có middleware thật: đổi dòng import trong routes/orderRoutes.js rồi xóa file này.
import mongoose from "mongoose"

const id = hex => new mongoose.Types.ObjectId(hex)

// Gửi kèm header:  Authorization: Bearer demo-khach1
const DEMO_USERS = new Map([
  ["demo-khach1", { _id: id("64b000000000000000000001"), name: "Khách demo 1", role: "customer" }],
  ["demo-khach2", { _id: id("64b000000000000000000002"), name: "Khách demo 2", role: "customer" }],
  ["demo-quanly", { _id: id("64b000000000000000000003"), name: "Quản lý demo", role: "manager" }]
])

const sendError = (res, status, code, message) =>
  res.status(status).json({ error: { code, message } })

// 401 khi thiếu hoặc sai token
export const requireAuth = (req, res, next) => {
  const header = req.get("Authorization") ?? ""
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : ""
  const user = DEMO_USERS.get(token)
  if (!user) return sendError(res, 401, "UNAUTHENTICATED", "Bạn cần đăng nhập")
  req.user = user
  next()
}

// 403 khi đã đăng nhập nhưng sai vai trò. Dùng sau requireAuth.
export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return sendError(res, 401, "UNAUTHENTICATED", "Bạn cần đăng nhập")
  if (!roles.includes(req.user.role))
    return sendError(res, 403, "FORBIDDEN", "Bạn không có quyền thực hiện thao tác này")
  next()
}
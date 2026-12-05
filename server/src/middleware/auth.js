import User from "../../models/User.cjs"
import { ApiError } from "../utils/ApiError.js"

export async function requireAuth(req, res, next) {
  res.set("Cache-Control", "no-store")
  try {
    if (!req.session?.userId) throw new ApiError(401, "UNAUTHENTICATED", "Bạn cần đăng nhập.")
    const user = await User.findById(req.session.userId).select("name email role")
    if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Tài khoản không còn tồn tại.")
    req.user = user
    next()
  } catch (error) {
    next(error)
  }
}

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return next(new ApiError(401, "UNAUTHENTICATED", "Bạn cần đăng nhập."))
  if (!roles.includes(req.user.role))
    return next(new ApiError(403, "FORBIDDEN", "Bạn không có quyền thực hiện thao tác này."))
  next()
}

import User from "../../models/User.cjs"
import { ApiError } from "../utils/ApiError.js"

export async function requireAuth(req, res, next) {
  res.set("Cache-Control", "no-store")
  try {
    if (!req.session?.userId) throw new ApiError(401, "UNAUTHENTICATED", "Bạn cần đăng nhập.")
    const user = await User.findById(req.session.userId).select("name email role +authVersion")
    if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Tài khoản không còn tồn tại.")
    if ((req.session.authVersion ?? 0) !== (user.authVersion ?? 0))
      throw new ApiError(401, "UNAUTHENTICATED", "Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại.")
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


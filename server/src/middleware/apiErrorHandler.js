import { ApiError } from "../utils/ApiError.js"

const send = (res, status, code, message) =>
  res.status(status).json({ error: { code, message } })

// Gắn ở CUỐI router pickup. Mọi lỗi phát sinh trong các đường dẫn pickup
// được trả theo quy ước khung chung: { error: { code, message } }.
export function apiErrorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)
  if (err instanceof ApiError) return send(res, err.status, err.errorCode, err.message)
  if (err.code === 11000) return send(res, 409, "CONFLICT", "Dữ liệu xung đột")
  if (err.name === "ValidationError" || err.name === "CastError")
    return send(res, 400, "REQUEST_ERROR", "Yêu cầu chưa hợp lệ")
  if (err.type === "entity.parse.failed") return send(res, 400, "INVALID_JSON", "JSON gửi lên không hợp lệ")
  if (err.type === "entity.too.large") return send(res, 413, "BODY_TOO_LARGE", "Dữ liệu gửi lên quá lớn")
  console.error(err)
  send(res, 500, "INTERNAL_ERROR", "Lỗi máy chủ")
}
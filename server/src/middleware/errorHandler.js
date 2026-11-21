import { HttpError } from "../utils/HttpError.js"

export const notFound = (req, res) =>
  res.status(404).json({ message: "Không tìm thấy đường dẫn" })

// Phải đặt CUỐI CÙNG trong app.js (sau mọi route và sau notFound)
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError)
    return res.status(err.status).json({ message: err.message, errors: err.errors })

  if (err.name === "ValidationError")
    return res.status(400).json({
      message: "Dữ liệu không hợp lệ",
      errors: Object.values(err.errors).map(e => e.message)
    })

  if (err.name === "CastError")
    return res.status(400).json({ message: "Giá trị không hợp lệ" })

  if (err.type === "entity.parse.failed")
    return res.status(400).json({ message: "JSON gửi lên không hợp lệ" })

  console.error(err)
  res.status(500).json({ message: "Lỗi máy chủ" })
}

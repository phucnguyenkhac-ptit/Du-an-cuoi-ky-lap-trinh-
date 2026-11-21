// Lỗi có kèm mã trạng thái HTTP. Dùng: throw new HttpError(404, "Không tìm thấy món")
export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

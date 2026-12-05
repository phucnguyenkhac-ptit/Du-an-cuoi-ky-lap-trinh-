// Lỗi theo quy ước khung chung: { error: { code, message } }.
// Dùng: throw new ApiError(404, "ORDER_NOT_FOUND", "Không tìm thấy đơn")
export class ApiError extends Error {
  constructor(status, errorCode, message) {
    super(message)
    this.status = status
    this.errorCode = errorCode
  }
}
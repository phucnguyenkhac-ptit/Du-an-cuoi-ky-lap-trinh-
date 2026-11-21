// Bọc controller async: lỗi (throw hoặc reject) tự chuyển sang errorHandler.
// Cần thiết với Express 4, vì Express 4 không tự bắt lỗi trong hàm async.
export const asyncHandler = fn => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next)

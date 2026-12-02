// BẢN TẠM: cho đi qua hết, chỉ để chạy thử khi TV1 chưa xong JWT.
// Khi TV1 có middleware thật, mở routes/menuItemRoutes.js và đổi dòng import (có ghi TODO).
// Sau đó có thể xóa file này.
export const requireAuth = (req, res, next) => next()
export const requireRole = (...roles) => (req, res, next) => next()
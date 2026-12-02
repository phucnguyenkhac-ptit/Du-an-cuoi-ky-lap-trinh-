const { HttpError } = require('../utils/errors');

const requireUser = (req, res, next) => (req.user ? next() : next(new HttpError(401, 'Chưa đăng nhập')));
const requireManager = (req, res, next) =>
  req.user && ['manager', 'admin'].includes(req.user.role) ? next() : next(new HttpError(403, 'Chỉ quản lý'));
module.exports = { requireUser, requireManager };

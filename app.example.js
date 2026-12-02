// Ví dụ gắn vào app Express hiện có.
const express = require('express');
const mongoose = require('mongoose');
const app = express();
app.use(express.json());
// app.use(yourAuthMiddleware); // phải gán req.user = { _id, role }

app.use('/reservations', require('./routes/reservations'));
app.use('/manager', require('./routes/manager'));
app.use('/tables', require('./routes/tables'));

app.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ message: 'Dữ liệu bị trùng' });
  if (err.name === 'ValidationError') return res.status(400).json({ message: err.message });
  res.status(err.status || 500).json({ message: err.message || 'Lỗi máy chủ' });
});

(async () => {
  await mongoose.connect(process.env.MONGO_URI); // BẮT BUỘC replica set để dùng transaction
  // Tạo chỉ mục (nhất là unique của TableSlotLock) TRƯỚC khi nhận request đồng thời
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  app.listen(process.env.PORT || 3000);
})();

const { Schema, model } = require('mongoose');
const s = new Schema({
  tableId: { type: Schema.Types.ObjectId, required: true },
  slotStart: { type: Date, required: true },
  reservationId: { type: Schema.Types.ObjectId, ref: 'Reservation', required: true },
});
// Chỉ mục duy nhất: 1 bàn + 1 khung giờ chỉ thuộc về 1 lượt đặt.
s.index({ tableId: 1, slotStart: 1 }, { unique: true });
s.index({ reservationId: 1 });
module.exports = model('TableSlotLock', s);

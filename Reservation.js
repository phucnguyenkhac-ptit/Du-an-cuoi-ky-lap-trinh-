const { Schema, model } = require('mongoose');
const STATUSES = ['pending', 'confirmed', 'seated', 'completed', 'rejected', 'cancelled'];
const s = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', default: null }, // null = khách vãng lai
  tableId: { type: Schema.Types.ObjectId, ref: 'Table', required: true },
  startAt: { type: Date, required: true },
  endAt: { type: Date, required: true },
  guestCount: { type: Number, required: true, min: 1 },
  actualGuests: { type: Number, default: null },
  status: { type: String, enum: STATUSES, default: 'pending' },
  source: { type: String, enum: ['online', 'walk_in'], default: 'online' },
  phone: String,
  note: String,
  checkedInAt: Date,
  checkedOutAt: Date,
}, { timestamps: true });
s.index({ tableId: 1, startAt: 1 });
s.index({ userId: 1, startAt: -1 });
s.index({ status: 1, startAt: 1 });
module.exports = model('Reservation', s);
module.exports.STATUSES = STATUSES;

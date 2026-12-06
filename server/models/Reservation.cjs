const mongoose = require("mongoose");
const { TABLE_IDS, TABLE_CAPACITY, DURATION_MINUTES, MAX_GUESTS, occupancyKeys } = require("../reservations/policy.cjs");

const singleLine = value => !/[\u0000-\u001f\u007f]/.test(value);
const reservationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100, validate: singleLine },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  phone: { type: String, required: true, trim: true, match: /^0[0-9]{9}$/ },
  guests: { type: Number, required: true, min: 1, max: MAX_GUESTS, validate: Number.isInteger },
  requests: { type: String, trim: true, maxlength: 2000, default: "" },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  startAt: { type: Date, required: true, immutable: true },
  endAt: { type: Date, required: true, immutable: true },
  status: { type: String, enum: ["pending", "confirmed", "rejected", "canceled"], default: "pending", required: true },
  tableIds: { type: [{ type: String, enum: TABLE_IDS }], default: [] },
  occupancyKeys: { type: [String], default: [], select: false },
  ownerMailDueAt: Date,
  ownerMailAttempts: Number,
  ownerMailAcceptedAt: Date,
  confirmedAt: Date,
  confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  rejectedAt: Date,
  rejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  canceledAt: Date,
  canceledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  managerNote: { type: String, trim: true, maxlength: 1000, default: "" }
}, { collection: "reservations", timestamps: true });

reservationSchema.pre("validate", function () {
  const start = this.startAt?.getTime();
  const end = this.endAt?.getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end - start !== DURATION_MINUTES * 60000 || start % (30 * 60000) !== 0) {
    this.invalidate("endAt", "Lượt đặt bàn phải kéo dài 2 giờ, bắt đầu đúng mốc 30 phút.");
    return;
  }
  if (this.status === "confirmed") {
    try {
      const expected = occupancyKeys(this.tableIds, this.startAt, this.endAt);
      if (!this.confirmedAt || !this.confirmedBy || expected.length !== this.occupancyKeys.length ||
          expected.some((key, index) => key !== [...this.occupancyKeys].sort()[index]) ||
          this.tableIds.reduce((sum, id) => sum + TABLE_CAPACITY[id], 0) < this.guests) {
        this.invalidate("occupancyKeys", "Đơn xác nhận cần phân bàn đủ chỗ và có thông tin người xác nhận.");
      }
    } catch { this.invalidate("tableIds", "Danh sách bàn không hợp lệ."); }
  } else if (this.occupancyKeys.length > 0 ||
      (["pending", "rejected"].includes(this.status) && this.tableIds.length > 0)) {
    this.invalidate("occupancyKeys", "Yêu cầu chưa xác nhận hoặc đã hủy không được giữ bàn.");
  }
});

// A confirmed reservation cannot share ANY table/time key with another confirmed
// reservation. This also protects concurrent confirmations on standalone MongoDB.
reservationSchema.index({ occupancyKeys: 1 }, {
  unique: true, partialFilterExpression: { status: "confirmed" }, name: "unique_confirmed_table_slot"
});
reservationSchema.index({ ownerMailDueAt: 1 }, { sparse: true });
reservationSchema.index({ startAt: 1, status: 1 });
reservationSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("Reservation", reservationSchema);

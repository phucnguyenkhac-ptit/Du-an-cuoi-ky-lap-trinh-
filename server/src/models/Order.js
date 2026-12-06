import mongoose from "mongoose"

// draft → pending → preparing → ready → completed; canceled là trạng thái kết thúc do hủy
export const ORDER_STATUSES = ["draft", "pending", "preparing", "ready", "completed", "canceled"]

const orderItemSchema = new mongoose.Schema({
  menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: "MenuItem", required: true },
  quantity:   { type: Number, required: true, min: 1, validate: Number.isInteger },
  // Hai trường dưới chỉ được ghi khi xác nhận đơn (checkout), lấy từ món trong DB
  name:       String,
  unitPrice:  { type: Number, min: 0, validate: Number.isSafeInteger }   // VND, số nguyên
}, { _id: false })

const orderSchema = new mongoose.Schema({
  userId:   { type: mongoose.Schema.Types.ObjectId, required: true },
  status:   { type: String, enum: ORDER_STATUSES, default: "draft" },
  pickupAt: Date,
  submittedAt: Date,
  preparingAt: Date,
  readyAt: Date,
  completedAt: Date,
  canceledAt: Date,
  phone:    { type: String, trim: true },
  note:     { type: String, trim: true, maxlength: 500 },
  total:    { type: Number, min: 0, validate: Number.isSafeInteger },      // VND, số nguyên
  items:    { type: [orderItemSchema], default: [] }
}, { timestamps: true })

// Mỗi khách chỉ có tối đa một nháp (giỏ). Tạo nháp thứ hai sẽ bị MongoDB từ chối (lỗi 11000).
orderSchema.index(
  { userId: 1 },
  { unique: true, partialFilterExpression: { status: "draft" }, name: "one_draft_per_user" }
)
orderSchema.index({ userId: 1, createdAt: -1 })   // lịch sử đơn của khách
orderSchema.index({ pickupAt: 1, status: 1 })     // trang quản lý lọc theo ngày hẹn và trạng thái

// Tên collection mặc định là "orders", đúng với chỗ phần menu đang tra khi xóa món
export const Order = mongoose.model("Order", orderSchema)
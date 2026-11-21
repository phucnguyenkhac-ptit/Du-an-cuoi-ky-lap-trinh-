import mongoose from "mongoose"

// Schema đúng theo đề của nhóm trưởng (thêm allergens: tùy chọn, cho thông tin dị ứng)
const menuItemSchema = new mongoose.Schema({
  name:        { type: String, required: true, trim: true },
  price:       { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
  imageUrl:    { type: String, required: true },
  description: { type: String, required: true },
  ingredients: [String],
  allergens:   [String],
  portion:     String,
  category:    { type: String, required: true },
  region:      { type: String, enum: ["north", "central", "south"] },
  available:   { type: Boolean, default: true },  // false = hết món (khách vẫn thấy, không đặt được)
  visible:     { type: Boolean, default: true }   // false = ẩn (khách không thấy, chi tiết trả 404)
}, { timestamps: true })

export const MenuItem = mongoose.model("MenuItem", menuItemSchema, "menuItems")

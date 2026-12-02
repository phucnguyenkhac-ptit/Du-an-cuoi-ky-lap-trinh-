import "dotenv/config"
import mongoose from "mongoose"
import { MenuItem } from "../models/MenuItem.js"
import { menuItems } from "./menuData.js"   // dữ liệu thực đơn nằm trong menuData.js

try {
  await mongoose.connect(process.env.MONGODB_URI)
  await MenuItem.deleteMany({})   // CHÚ Ý: xóa sạch collection menuItems, chỉ chạy trên DB của bạn
  await MenuItem.insertMany(menuItems)
  console.log(`Đã nạp ${menuItems.length} món`)
} catch (err) {
  console.error("Lỗi seed:", err.message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}

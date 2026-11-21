import "dotenv/config"   // phải nằm trên cùng để đọc .env trước khi import app
import mongoose from "mongoose"
import app from "./app.js"

const PORT = process.env.PORT || 5000

try {
  await mongoose.connect(process.env.MONGODB_URI)
  console.log("Đã kết nối MongoDB")
  app.listen(PORT, () => console.log(`Server chạy tại http://localhost:${PORT}`))
} catch (err) {
  console.error("Không kết nối được MongoDB:", err.message)
  process.exit(1)
}

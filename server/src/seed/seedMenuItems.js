import "dotenv/config"
import mongoose from "mongoose"
import { MenuItem } from "../models/MenuItem.js"

// Ảnh để trong client/public/images/menu/ ; imageUrl chỉ lưu đường dẫn.
// TODO: thay/bổ sung các món thật lấy từ file PDF thực đơn của nhà hàng.
const items = [
  { name: "Gỏi cuốn tôm thịt", price: 55000, imageUrl: "/images/menu/goi-cuon.jpg",
    description: "Cuốn bánh tráng với tôm, thịt luộc, bún và rau thơm, chấm tương đậu phộng.",
    ingredients: ["bánh tráng", "tôm", "thịt heo", "bún", "rau thơm"], allergens: ["tôm", "đậu phộng"],
    portion: "2 cuốn", category: "appetizer", region: "south" },
  { name: "Nem rán Hà Nội", price: 60000, imageUrl: "/images/menu/nem-ran.jpg",
    description: "Nem rán giòn rụm nhân thịt, miến, mộc nhĩ, ăn kèm nước chấm chua ngọt.",
    ingredients: ["thịt heo", "miến", "mộc nhĩ", "cà rốt"], portion: "4 cái",
    category: "appetizer", region: "north" },
  { name: "Phở bò Hà Nội", price: 65000, imageUrl: "/images/menu/pho-bo.jpg",
    description: "Nước dùng hầm xương nhiều giờ, bánh phở mềm, thịt bò tái.",
    ingredients: ["bánh phở", "thịt bò", "hành lá", "gừng"], portion: "1 tô",
    category: "main", region: "north" },
  { name: "Bún chả", price: 70000, imageUrl: "/images/menu/bun-cha.jpg",
    description: "Chả nướng than hoa thơm lừng, bún tươi, nước mắm chua ngọt và rau sống.",
    ingredients: ["thịt heo", "bún", "nước mắm", "rau sống"], portion: "1 suất",
    category: "main", region: "north" },
  { name: "Bún bò Huế", price: 70000, imageUrl: "/images/menu/bun-bo-hue.jpg",
    description: "Nước dùng cay nồng sả và mắm ruốc, giò heo, thịt bò.",
    ingredients: ["bún", "thịt bò", "giò heo", "sả", "mắm ruốc"], allergens: ["mắm ruốc"],
    portion: "1 tô", category: "main", region: "central" },
  { name: "Chả cá Lã Vọng", price: 120000, imageUrl: "/images/menu/cha-ca.jpg",
    description: "Cá lăng nướng nghệ ăn kèm bún, thì là và mắm tôm.",
    ingredients: ["cá lăng", "nghệ", "thì là", "bún"], allergens: ["cá", "mắm tôm"],
    portion: "1-2 người", category: "main", region: "north",
    available: false },                                   // MÓN HẾT: để test nút bị vô hiệu
  { name: "Cơm tấm sườn bì chả", price: 75000, imageUrl: "/images/menu/com-tam.jpg",
    description: "Cơm tấm với sườn nướng, bì, chả trứng và mỡ hành.",
    ingredients: ["gạo tấm", "sườn heo", "bì", "trứng"], allergens: ["trứng"],
    portion: "1 đĩa", category: "main", region: "south" },
  { name: "Chè ba màu", price: 35000, imageUrl: "/images/menu/che-ba-mau.jpg",
    description: "Đậu đỏ, đậu xanh, thạch và nước cốt dừa.",
    ingredients: ["đậu đỏ", "đậu xanh", "thạch", "nước cốt dừa"], portion: "1 ly",
    category: "dessert", region: "south" },
  { name: "Cà phê trứng", price: 45000, imageUrl: "/images/menu/ca-phe-trung.jpg",
    description: "Cà phê phin đậm đà phủ lớp kem trứng béo mịn.",
    ingredients: ["cà phê", "trứng", "sữa đặc"], allergens: ["trứng", "sữa"],
    portion: "1 ly", category: "drink", region: "north" },
  { name: "Món thử nghiệm (đang ẩn)", price: 50000, imageUrl: "/images/menu/test.jpg",
    description: "Món đang ẩn để kiểm tra API.", category: "main",
    visible: false }                                      // MÓN ẨN: để test 404 và trang quản lý
]

try {
  await mongoose.connect(process.env.MONGODB_URI)
  await MenuItem.deleteMany({})   // CHÚ Ý: xóa sạch collection menuItems, chỉ chạy trên DB của bạn
  await MenuItem.insertMany(items)
  console.log(`Đã nạp ${items.length} món`)
} catch (err) {
  console.error("Lỗi seed:", err.message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}

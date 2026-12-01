// DỮ LIỆU THỰC ĐƠN VỊ QUÊ, nhập từ 2 file PDF:
//   - "menu-vị-quê đồ ăn"  (9 trang: Bắc, Trung, Nam; mỗi miền có Khai vị, Món chính, Tráng miệng)
//   - "menu-vị-quê đồ uống" (2 trang)
// Đơn giá trong PDF tính bằng NGHÌN đồng, chưa gồm VAT và phí dịch vụ.
// → price trong database = số trong PDF × 1000 (VND, số nguyên).
// Miền: Bắc = north, Trung = central, Nam = south. Đồ uống không thuộc miền nào nên không có region.
//
// description: PDF chỉ có mô tả tiếng Việt cho 3 món (Nộm hoa chuối tôm tươi, Bánh khọt miền Trung,
// Bánh xèo miền Tây). Các món còn lại dùng phụ đề tiếng Anh in trên PDF làm mô tả (schema bắt buộc có description).
// Thành phần (ingredients) và dị ứng (allergens) CHỈ điền cho 3 món có mô tả; PDF không có thông tin dị ứng riêng.
//
// Mỗi dòng: [tên món, phụ đề tiếng Anh, giá (nghìn đồng), { image, description, ingredients, allergens, note }]
// "note" chỉ dùng để lập file kiểm tra, không đưa vào database.

// Ảnh món được tự tìm trong client/public/images/menu/ theo tên món (xem imageResolver.js).
// Chưa có file ảnh thì dùng ảnh dự phòng placeholder.svg.
import { resolveImage } from "./imageResolver.js"

export const reviewNotes = []   // ghi chú cần người kiểm tra lại

function section(region, category, rows) {
  return rows.map(([name, en, priceK, extra = {}]) => {
    const item = {
      name,
      price: priceK * 1000,
      imageUrl: resolveImage(name, region),
      description: extra.description ?? en,
      category
    }
    if (extra.ingredients) item.ingredients = extra.ingredients
    if (extra.allergens) item.allergens = extra.allergens
    if (region) item.region = region
    const notes = []
    if (extra.image) notes.push(`Ảnh trong PDF → lưu thành ${extra.image}`)
    if (extra.note) notes.push(extra.note)
    if (notes.length) reviewNotes.push({ name, region, category, text: notes.join(" · ") })
    return item
  })
}

// ===================== MIỀN BẮC =====================
const bacKhaiVi = section("north", "appetizer", [
  ["Nộm su hào cà rốt", "Kohlrabi and Carrot Salad", 139],
  ["Nộm gà xé phay", "Shredded Chicken Salad", 169],
  ["Nộm hoa chuối tôm tươi", "Banana Blossom Salad with Fresh Shrimp", 199, {
    image: "nom-hoa-chuoi-tom-tuoi.jpg",
    description: "Hoa chuối tươi thái mỏng, giòn nhẹ, tôm tươi luộc ngọt tự nhiên, trộn cùng nước mắm chua ngọt, rau thơm và chút lạc rang giã dập.",
    ingredients: ["hoa chuối tươi", "tôm tươi", "nước mắm chua ngọt", "rau thơm", "lạc rang"],
    allergens: ["tôm", "lạc"]
  }],
  ["Nộm sứa", "Jellyfish Salad", 199],
  ["Nộm rau muống tôm khô", "Water Spinach Salad with Dried Shrimp", 139],
  ["Nộm bưởi đào tôm tươi", "Pomelo and Fresh Shrimp Salad", 239],
  ["Nộm bò bóp", null, 199, {
    description: "Nộm bò bóp, món khai vị miền Bắc.",
    note: "⚠ PDF in nhầm phụ đề tiếng Anh (trùng Nộm bưởi đào tôm tươi) nên mô tả được viết ngắn, bạn bổ sung nếu có."
  }],
  ["Súp gà nấm", "Chicken & Mushroom Soup", 79],
  ["Súp bong bóng cá", "Fish Maw Soup", 99]
])

const bacMonChinh = section("north", "main", [
  ["Vịt om sấu", "Duck braised with dracontomelon", 249],
  ["Cá kho làng Vũ Đại", "Vu Dai Village Caramelized Fish", 299],
  ["Chả cá Lã Vọng", "La Vong Turmeric Fish with Dill", 299],
  ["Thịt rang cháy cạnh", "Crispy Caramelized Pork Belly", 189],
  ["Đậu phụ lướt ván", "Pan-Fried Tofu with Scallion Sauce", 149],
  ["Nem rán", "Vietnamese Fried Spring Rolls", 169],
  ["Bánh đa cua Hải Phòng", "Hai Phong Crab Noodle Soup", 199],
  ["Bún cá Quỳnh Côi", "Quynh Coi Fish Noodle Soup", 199],
  ["Chả mực Quảng Ninh", "Quang Ninh Squid Cakes", 299],
  ["Cơm lam Bắc Cạn", "Bamboo Tube Sticky Rice", 149],
  ["Bún cá rô đồng Hà Nam", "Ha Nam Field Fish Noodle Soup", 189]
])

const bacTrangMieng = section("north", "dessert", [
  ["Bánh rán ngọt", "Sweet Fried Rice Balls", 65, { image: "banh-ran-ngot.jpg" }],
  ["Chè bưởi", "Pomelo sweet soup", 55],
  ["Chè hoa cau", "Mung bean sweet soup (Hoa Cau style)", 65],
  ["Chè đậu xanh nhãn nhục", "Mung bean and dried longan sweet soup", 65],
  ["Bánh đậu xanh", "Mung bean cake", 65],
  ["Bánh xu xê", "Vietnamese Xu Xe cake", 65],
  ["Bánh chuối nướng", "Baked banana cake", 79],
  ["Kem chuối sốt dừa", "Banana ice cream with coconut sauce", 79],
  ["Mix trái cây đầy đủ", "Mixed fresh fruits platter", 250],
  ["Chè trôi nước", "Ginger Sweet Rice Dumplings", 65, { image: "che-troi-nuoc.jpg" }]
])

// ===================== MIỀN TRUNG =====================
const trungKhaiVi = section("central", "appetizer", [
  ["Bánh bột lọc", "Vietnamese tapioca dumplings", 139],
  ["Gỏi cá Nam Ô (Đà Nẵng)", "Nam O raw fish salad", 239],
  ["Chả tôm Thanh Hóa", "Thanh Hoa shrimp paste rolls", 169],
  ["Súp lươn Nghệ An", "Nghe An eel soup", 79],
  ["Súp hải sản", "Seafood soup", 99],
  ["Bánh căn", "Mini Rice Pancakes", 139],
  ["Gỏi mít non", "Young Jackfruit Salad", 149],
  ["Gỏi ngó sen tôm thịt", "Lotus Stem Shrimp Salad", 199],
  ["Bánh bèo Huế", "Hue Steamed Rice Cakes", 139],
  ["Bánh tổ Quảng Nam", "Quang Nam Sticky Rice Cake", 119],
  ["Bánh khọt", "Vietnamese Mini Crispy Pancakes with Shrimp", 139, {
    image: "banh-khot.jpg",
    description: "Bánh khọt giòn rụm từ bột gạo, phủ tôm tươi và hành lá, ăn kèm rau sống và nước mắm chua ngọt đậm đà.",
    ingredients: ["bột gạo", "tôm tươi", "hành lá", "rau sống", "nước mắm chua ngọt"],
    allergens: ["tôm"],
    note: "⚠ GIÁ BỊ CẮT MẤT trong PDF (chỉ thấy chữ số cuối là 9). Tạm dùng 139 theo Bánh khọt miền Nam. Cần xác nhận lại."
  }]
])

const trungMonChinh = section("central", "main", [
  ["Bún bò Huế", "Hue beef noodle soup", 199],
  ["Mì Quảng", "Quang-style noodles", 189],
  ["Nem lụi", "Grilled pork skewers", 169],
  ["Mực nhảy Vũng Áng", "Vung Ang jumping squid", 299],
  ["Hến xúc bánh tráng", "Baby clams with grilled rice paper", 169],
  ["Mắt cá ngừ Phú Yên", "Phu Yen tuna eyeball stew", 249],
  ["Cháo lòng bánh hỏi", "Pork Offal Porridge & Bánh Hỏi", 179],
  ["Chả ram tôm đất", "Fried shrimp spring rolls", 169],
  ["Lươn om chuối Nghệ", "Nghe An Braised Eel with Green Banana", 249],
  ["Cơm gà Tam Kỳ", "Tam Ky chicken rice", 189]
])

const trungTrangMieng = section("central", "dessert", [
  ["Yến sào Nha Trang", "Nha Trang bird\u2019s nest dessert", 189, { image: "yen-sao-nha-trang.jpg" }],
  ["Bánh ít Bình Định", "Binh Dinh sticky rice dumpling", 65],
  ["Mè xửng", "Sesame peanut candy", 65],
  ["Chè bánh ngào", "Sweet Potato Ginger Dessert", 65],
  ["Kẹo cu đơ Hà Tĩnh", "Ha Tinh peanut brittle candy", 65],
  ["Mít hông", "Steamed jackfruit with coconut", 79],
  ["Bánh da lợn", "Layered pandan cake", 65, { note: "Trùng tên với Bánh da lợn miền Nam (cùng giá 65)." }],
  ["Sương sáo nước cốt dừa", "Grass jelly with coconut milk", 55],
  ["Chè sương sa hạt lựu", "Pandan Jelly with Water Chestnut", 65],
  ["Chè hạt sen long nhãn", "Hue Lotus Seed Longan Dessert", 65, { image: "che-hat-sen-long-nhan.jpg" }]
])

// ===================== MIỀN NAM =====================
const namKhaiVi = section("south", "appetizer", [
  ["Gỏi tép Đồng Bông Điên Điển", "Mekong Shrimp & Sesbania Salad", 199],
  ["Gỏi củ hủ dừa tôm thịt", "Coconut Heart Shrimp Salad", 199],
  ["Chả giò miền", "Southern Fried Spring Rolls", 169],
  ["Nem rán Sài Gòn", "Saigon fried spring rolls", 169],
  ["Gỏi tôm thịt miền Tây", "Mekong shrimp and pork salad", 189],
  ["Bánh khọt", "Mini Shrimp Pancakes", 139, { note: "Trùng tên với Bánh khọt miền Trung (PDF in hai món riêng theo miền)." }],
  ["Bánh xèo miền Tây", "Southern Crispy Pancake", 169, {
    image: "banh-xeo-mien-tay.jpg",
    description: "Bánh xèo vàng giòn từ bột gạo và nước cốt dừa, nhân tôm, thịt và giá đỗ, ăn kèm rau sống và nước mắm chua ngọt đậm đà.",
    ingredients: ["bột gạo", "nước cốt dừa", "tôm", "thịt", "giá đỗ", "rau sống", "nước mắm chua ngọt"],
    allergens: ["tôm"]
  }],
  ["Gỏi xoài khô cá sặc", "Green Mango & Dried Fish Salad", 189],
  ["Gỏi cá trích Phú Quốc", "Phu Quoc Herring Salad", 239],
  ["Tôm nướng mọi", "Grilled Whole Shrimp", 199]
])

const namMonChinh = section("south", "main", [
  ["Cơm tấm Sài Gòn", "Saigon Broken Rice", 199],
  ["Chuột đồng nướng lu", "Clay-Pot Roasted Field Rat", 249],
  ["Bún riêu cua Nam Bộ", "Southern Crab Noodle Soup", 189],
  ["Lẩu mắm", "Fermented Fish Hotpot", 299],
  ["Bánh canh ghẹ", "Crab Thick Noodle Soup", 249],
  ["Hủ tiếu Nam Vang", "Nam Vang Noodle Soup", 199],
  ["Bánh canh Trảng Bàng", "Trang Bang Thick Noodle Soup", 189],
  ["Cơm gà xối mỡ", "Crispy Fried Chicken Rice", 189],
  ["Cá lóc nướng trui", "Charcoal Grilled Snakehead Fish", 249],
  ["Lẩu cá kèo lá giang", "Goby Fish Sour Hotpot", 269],
  ["Vịt nấu chao", "Duck Hotpot with Fermented Tofu", 269]
])

const namTrangMieng = section("south", "dessert", [
  ["Chè ba màu", "Three-color sweet dessert", 65],
  ["Chè Bà Ba", "Ba Ba sweet dessert", 65],
  ["Chè chuối nước cốt dừa", "Banana Coconut Dessert", 65],
  ["Chuối nếp nướng", "Grilled banana with sticky rice", 79],
  ["Sương sáo cốt dừa", "Grass jelly with coconut milk", 55],
  ["Bánh da lợn", "Layered Pandan Cake", 65, {
    image: "banh-da-lon-nam.jpg",
    note: "Trùng tên với Bánh da lợn miền Trung (cùng giá 65)."
  }],
  ["Kem dừa", "Coconut Ice Cream", 79, { image: "kem-dua.jpg" }],
  ["Chè đậu trắng nước cốt dừa", "White Bean Coconut Dessert", 65],
  ["Chè khoai môn", "Taro Coconut Dessert", 65],
  ["Bánh bò nướng", "Honeycomb Cake", 79]
])

// ===================== ĐỒ UỐNG (không có region) =====================
const doUong = section(null, "drink", [
  // Đồ uống nóng (Hot Drinks)
  ["Cà phê phin truyền thống (Đen, Sữa)", "Traditional Vietnamese drip coffee (Black / With condensed milk)", 49],
  ["Espresso", "Espresso", 49],
  ["Cappuccino", "Cappuccino", 69],
  ["Bạc xỉu", "Vietnamese white coffee (milk coffee with extra milk)", 59],
  ["Sữa hạt các loại", "Assorted nut milk", 69],
  // Đồ uống giải nhiệt (Refreshing Drinks)
  ["Trà đá", "Vietnamese iced tea (street-style)", 29],
  ["Nước ép cam", "Orange juice", 59],
  ["Nước ép dứa", "Pineapple juice", 59],
  ["Nước ép dưa hấu", "Watermelon juice", 59],
  ["Đá xay Matcha", "Matcha frappé", 79],
  ["Đá xay Chocolate", "Chocolate frappé", 79],
  ["Nước ngọt có ga", "Soft drinks (Coca-Cola, Pepsi, Sprite)", 39],
  // Nhóm "Đồ uống có cồn (Alcoholic Drinks)" theo PDF
  ["Soda chanh đường", "Lime soda", 49, { note: "⚠ PDF xếp vào nhóm \"Đồ uống có cồn\"; thường là đồ uống không cồn, nên hỏi lại nhà hàng." }],
  ["Soda Blue Ocean", "Blue Ocean soda", 59, { note: "⚠ PDF xếp vào nhóm \"Đồ uống có cồn\"; có thể là đồ uống không cồn, nên hỏi lại nhà hàng." }],
  ["Bia chai nhập khẩu", "Imported bottled beer", 79],
  ["Rượu vang đỏ", "Red wine", 159],
  ["Mojito bạc hà", "Mint mojito", 89],
  ["Mojito táo xanh", "Green apple mojito", 89]
])

export const menuItems = [
  ...bacKhaiVi, ...bacMonChinh, ...bacTrangMieng,
  ...trungKhaiVi, ...trungMonChinh, ...trungTrangMieng,
  ...namKhaiVi, ...namMonChinh, ...namTrangMieng,
  ...doUong
]

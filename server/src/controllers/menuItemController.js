import mongoose from "mongoose"
import { MenuItem } from "../models/MenuItem.js"
import { HttpError } from "../utils/HttpError.js"
import { pickAllowed, validateMenuInput } from "../utils/validateMenuInput.js"

const checkId = id => {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, "ID món không hợp lệ")
}

// Kiểm tra món đã được đơn nào tham chiếu chưa.
// Hỏi thẳng collection "orders" để chạy độc lập khi chưa có model Order.
// $in chấp nhận cả trường hợp bạn kia lưu menuItemId dạng ObjectId lẫn chuỗi.
// TODO: khi model Order có trên main, đổi thành:
//   return Boolean(await Order.exists({ "items.menuItemId": id }))
// và xác nhận với người làm đơn hàng: tên trường (items.menuItemId?) và tên collection (orders?)
async function isUsedByOrders(id) {
  const found = await mongoose.connection.collection("orders").findOne(
    { "items.menuItemId": { $in: [new mongoose.Types.ObjectId(String(id)), String(id)] } },
    { projection: { _id: 1 } }
  )
  return Boolean(found)
}

// 1. GET /menu-items?category=main : danh sách công khai (chỉ món visible)
export const getMenuItems = async (req, res) => {
  const filter = { visible: true }
  // Chỉ nhận chuỗi, chặn kiểu ?category[$ne]=x (NoSQL injection)
  if (typeof req.query.category === "string" && req.query.category)
    filter.category = req.query.category
  res.json(await MenuItem.find(filter).sort({ category: 1, name: 1 }))
}

// 2. GET /menu-items/:id : chi tiết công khai, món ẩn trả 404
export const getMenuItemById = async (req, res) => {
  checkId(req.params.id)
  const item = await MenuItem.findOne({ _id: req.params.id, visible: true })
  if (!item) throw new HttpError(404, "Không tìm thấy món")
  res.json(item)
}

// 3. GET /manager/menu-items : quản lý xem cả món ẩn và hết món
export const getManagerMenuItems = async (req, res) => {
  res.json(await MenuItem.find().sort({ createdAt: -1 }))
}

// 4. POST /menu-items : tạo món, trả 201
export const createMenuItem = async (req, res) => {
  const input = pickAllowed(req.body)
  const errors = validateMenuInput(input)
  if (errors.length) throw new HttpError(400, "Dữ liệu không hợp lệ", errors)
  const item = await MenuItem.create(input)
  res.status(201).json(item)
}

// 5. PATCH /menu-items/:id : cập nhật trường được phép, vẫn chạy validation
export const updateMenuItem = async (req, res) => {
  checkId(req.params.id)
  const input = pickAllowed(req.body)
  if (!Object.keys(input).length)
    throw new HttpError(400, "Không có trường nào hợp lệ để cập nhật")
  const errors = validateMenuInput(input, { partial: true })
  if (errors.length) throw new HttpError(400, "Dữ liệu không hợp lệ", errors)

  const item = await MenuItem.findByIdAndUpdate(
    req.params.id,
    { $set: input },
    { new: true, runValidators: true }   // runValidators: mặc định findByIdAndUpdate KHÔNG validate
  )
  if (!item) throw new HttpError(404, "Không tìm thấy món")
  res.json(item)
}

// 6. DELETE /menu-items/:id : món đã có trong đơn → 409, UI hướng dẫn ẩn món
export const deleteMenuItem = async (req, res) => {
  checkId(req.params.id)
  const item = await MenuItem.findById(req.params.id)
  if (!item) throw new HttpError(404, "Không tìm thấy món")
  if (await isUsedByOrders(item._id))
    throw new HttpError(409, "Món đã có trong lịch sử đơn hàng nên không thể xóa. Hãy ẩn món thay thế.")
  await MenuItem.deleteOne({ _id: item._id })
  res.status(204).end()
}

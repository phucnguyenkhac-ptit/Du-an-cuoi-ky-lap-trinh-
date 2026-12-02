import mongoose from "mongoose"
import { Order } from "../models/Order.js"
import { MenuItem } from "../models/MenuItem.js"
import { ApiError } from "../utils/ApiError.js"

const MAX_LINES = 50      // số dòng món tối đa trong một giỏ
const MAX_QUANTITY = 99   // số lượng tối đa của một món

const checkId = id => {
  if (!mongoose.isObjectIdOrHexString(id))
    throw new ApiError(400, "INVALID_ID", "ID đơn không hợp lệ")
}

// Kiểm tra body.items = [{ menuItemId, quantity }] và trả về mảng đã làm sạch.
// Client có thể gửi gì cũng được nên phải kiểm tra lại ở server.
async function parseItems(body) {
  const raw = body?.items
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > MAX_LINES)
    throw new ApiError(400, "INVALID_ITEMS", `items phải là mảng có từ 1 đến ${MAX_LINES} món`)

  const seen = new Set()
  const items = raw.map(line => {
    const menuItemId = typeof line?.menuItemId === "string" ? line.menuItemId.toLowerCase() : ""
    const quantity = line?.quantity
    if (!mongoose.isObjectIdOrHexString(menuItemId))
      throw new ApiError(400, "INVALID_ITEMS", "menuItemId không hợp lệ")
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY)
      throw new ApiError(400, "INVALID_ITEMS", `Số lượng phải là số nguyên từ 1 đến ${MAX_QUANTITY}`)
    if (seen.has(menuItemId))
      throw new ApiError(400, "INVALID_ITEMS", "Mỗi món chỉ được xuất hiện một lần trong giỏ")
    seen.add(menuItemId)
    return { menuItemId, quantity }
  })

  // Món phải có trong thực đơn và đang hiển thị. Còn bán hay không sẽ kiểm tra lúc checkout.
  const found = await MenuItem.countDocuments({ _id: { $in: [...seen] }, visible: true })
  if (found !== seen.size)
    throw new ApiError(400, "ITEM_NOT_FOUND", "Có món không còn trong thực đơn")
  return items
}

// Nháp chỉ lưu ID món và số lượng. Khi trả về, ghép thêm tên, giá hiện tại và tình trạng
// còn bán để client dựng lại giỏ.
async function presentDraft(draft) {
  const ids = draft.items.map(line => line.menuItemId)
  const menu = await MenuItem.find({ _id: { $in: ids } }).select("name price available visible").lean()
  const byId = new Map(menu.map(item => [String(item._id), item]))
  return {
    _id: String(draft._id),
    status: draft.status,
    items: draft.items.map(line => {
      const item = byId.get(String(line.menuItemId))
      return {
        menuItemId: String(line.menuItemId),
        quantity: line.quantity,
        name: item?.name ?? null,
        unitPrice: item?.price ?? null,
        available: Boolean(item?.visible && item?.available)
      }
    }),
    createdAt: draft.createdAt,
    updatedAt: draft.updatedAt
  }
}

// Không có đơn hoặc đơn của người khác → 404. Có nhưng không còn là nháp → 409.
async function throwDraftMissing(req) {
  const exists = await Order.exists({ _id: req.params.id, userId: req.user._id })
  if (exists) throw new ApiError(409, "NOT_DRAFT", "Đơn đã được gửi nên không sửa hay xóa được")
  throw new ApiError(404, "ORDER_NOT_FOUND", "Không tìm thấy đơn")
}

// 1. POST /orders/drafts : tạo nháp cho khách đang đăng nhập
export const createDraft = async (req, res) => {
  const items = await parseItems(req.body)
  let draft
  try {
    draft = await Order.create({ userId: req.user._id, status: "draft", items })
  } catch (err) {
    if (err.code === 11000)
      throw new ApiError(409, "DRAFT_EXISTS", "Bạn đã có giỏ nháp. Hãy cập nhật giỏ hiện có.")
    throw err
  }
  res.status(201).json({ data: await presentDraft(draft) })
}

// 2. GET /orders/drafts : nháp của khách, dùng để phục hồi giỏ
export const listDrafts = async (req, res) => {
  const drafts = await Order.find({ userId: req.user._id, status: "draft" }).sort({ updatedAt: -1 })
  res.json({ data: await Promise.all(drafts.map(presentDraft)) })
}

// 3. PATCH /orders/drafts/:id : thay danh sách món của nháp
export const updateDraft = async (req, res) => {
  checkId(req.params.id)
  const items = await parseItems(req.body)
  const draft = await Order.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id, status: "draft" },   // đúng chủ và còn là nháp
    { $set: { items }, $inc: { __v: 1 } },                           // tăng __v để checkout biết giỏ vừa đổi
    { returnDocument: "after", runValidators: true }
  )
  if (!draft) await throwDraftMissing(req)
  res.json({ data: await presentDraft(draft) })
}

// 4. DELETE /orders/drafts/:id : xóa nháp, trả 204 không có body
export const deleteDraft = async (req, res) => {
  checkId(req.params.id)
  const deleted = await Order.findOneAndDelete(
    { _id: req.params.id, userId: req.user._id, status: "draft" }
  )
  if (!deleted) await throwDraftMissing(req)
  res.status(204).end()
}
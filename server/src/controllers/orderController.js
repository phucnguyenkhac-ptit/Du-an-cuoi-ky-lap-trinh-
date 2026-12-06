import mongoose from "mongoose"
import { Order } from "../models/Order.js"
import { MenuItem } from "../models/MenuItem.js"
import { ApiError } from "../utils/ApiError.js"
import { parsePickupAt, vnDayRange } from "../utils/pickupTime.js"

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

// Đơn đã gửi: tên món, đơn giá và tổng tiền là số đã chụp lại lúc checkout
const presentOrder = order => ({
  _id: String(order._id),
  userId: String(order.userId),
  status: order.status,
  pickupAt: order.pickupAt,
  submittedAt: order.submittedAt ?? null,
  preparingAt: order.preparingAt ?? null,
  readyAt: order.readyAt ?? null,
  completedAt: order.completedAt ?? null,
  canceledAt: order.canceledAt ?? null,
  phone: order.phone,
  note: order.note ?? "",
  total: order.total,
  items: order.items.map(line => ({
    menuItemId: String(line.menuItemId),
    quantity: line.quantity,
    name: line.name,
    unitPrice: line.unitPrice
  })),
  createdAt: order.createdAt,
  updatedAt: order.updatedAt
})

// Kiểm tra body checkout: { pickupAt, phone, note, expectedTotal }
function parseCheckout(body) {
  const pickupAt = parsePickupAt(body?.pickupAt)

  const phone = typeof body?.phone === "string" ? body.phone.replace(/[\s.-]/g, "") : ""
  if (!/^(0\d{9}|\+84\d{9})$/.test(phone))
    throw new ApiError(400, "INVALID_PHONE", "Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0")

  const note = body?.note ?? ""
  if (typeof note !== "string" || note.trim().length > 500)
    throw new ApiError(400, "INVALID_NOTE", "Ghi chú tối đa 500 ký tự")

  const expectedTotal = body?.expectedTotal
  if (!Number.isSafeInteger(expectedTotal) || expectedTotal < 0)
    throw new ApiError(400, "INVALID_TOTAL", "expectedTotal phải là số nguyên VND")

  return { pickupAt, phone, note: note.trim(), expectedTotal }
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

// 5. POST /orders/drafts/:id/submit : checkout, đổi nháp thành đơn chờ xác nhận
export const submitDraft = async (req, res) => {
  checkId(req.params.id)

  // Bước 1: tải nháp đúng chủ
  const draft = await Order.findOne({ _id: req.params.id, userId: req.user._id, status: "draft" })
  if (!draft) await throwDraftMissing(req)

  // Bước 2: kiểm tra khung giờ nhận và thông tin liên hệ
  const { pickupAt, phone, note, expectedTotal } = parseCheckout(req.body)

  // Bước 3: kiểm tra món còn bán, lấy tên và giá từ DB (không tin giá client gửi)
  const menu = await MenuItem.find({ _id: { $in: draft.items.map(line => line.menuItemId) } })
    .select("name price available visible").lean()
  const byId = new Map(menu.map(item => [String(item._id), item]))
  const unavailable = []
  const items = draft.items.map(line => {
    const item = byId.get(String(line.menuItemId))
    if (!item || !item.visible || !item.available) {
      unavailable.push(item?.name ?? "món đã bị gỡ khỏi thực đơn")
      return null
    }
    return { menuItemId: line.menuItemId, quantity: line.quantity, name: item.name, unitPrice: item.price }
  })
  if (!items.length) throw new ApiError(400, "EMPTY_CART", "Giỏ chưa có món")
  if (unavailable.length)
    throw new ApiError(409, "ITEM_UNAVAILABLE", `Món đã hết hoặc ngừng bán: ${unavailable.join(", ")}. Hãy xem lại giỏ.`)

  // Bước 4 và 5: tính tổng rồi so với số tiền khách đã thấy
  const total = items.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)
  if (total !== expectedTotal)
    throw new ApiError(409, "PRICE_CHANGED", "Giá món đã thay đổi. Hãy xem lại giỏ trước khi đặt.")

  // Bước 6: ghi có điều kiện. Chỉ ghi được khi đơn vẫn là nháp và __v chưa đổi,
  // nên hai lần gửi cùng lúc chỉ có một lần thành công.
  const order = await Order.findOneAndUpdate(
    { _id: draft._id, userId: req.user._id, status: "draft", __v: draft.__v },
    { $set: { items, pickupAt, phone, note, total, status: "pending" }, $currentDate: { submittedAt: true }, $inc: { __v: 1 } },
    { returnDocument: "after", runValidators: true }
  )
  if (!order) throw new ApiError(409, "DRAFT_CHANGED", "Giỏ đã thay đổi. Hãy tải lại đơn.")
  res.json({ data: presentOrder(order) })
}

// 6. GET /orders/me : lịch sử đơn đã gửi của khách (không gồm nháp), đơn hẹn gần nhất lên đầu
export const listMyOrders = async (req, res) => {
  const orders = await Order.find({ userId: req.user._id, status: { $ne: "draft" } })
    .sort({ pickupAt: -1, _id: -1 })
    .limit(100)
  res.json({ data: orders.map(presentOrder) })
}

// 7. PATCH /orders/:id/cancel : khách hủy đơn khi còn chờ xác nhận (pending)
export const cancelMyOrder = async (req, res) => {
  checkId(req.params.id)
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id, status: "pending" },   // đúng chủ và còn chờ xác nhận
    { $set: { status: "canceled" }, $currentDate: { canceledAt: true }, $inc: { __v: 1 } },
    { returnDocument: "after", runValidators: true }
  )
  if (!order) {
    // Đơn của khách nhưng đã qua bước chờ xác nhận → 409. Không có, của người khác, hoặc là nháp → 404.
    const exists = await Order.exists({ _id: req.params.id, userId: req.user._id, status: { $ne: "draft" } })
    if (exists)
      throw new ApiError(409, "CANNOT_CANCEL", "Đơn đã được nhà hàng xử lý hoặc đã hủy nên không hủy được nữa")
    throw new ApiError(404, "ORDER_NOT_FOUND", "Không tìm thấy đơn")
  }
  res.json({ data: presentOrder(order) })
}

// ===== Phần dành cho quản lý =====

const MANAGER_STATUSES = ["pending", "preparing", "ready", "completed", "canceled"]

// Trạng thái kế tiếp hợp lệ khi quản lý thao tác. completed và canceled là trạng thái kết thúc.
const NEXT_STATUSES = {
  pending:   ["preparing", "canceled"],
  preparing: ["ready", "canceled"],
  ready:     ["completed", "canceled"],
  completed: [],
  canceled:  []
}

const statusTimeField = {
  preparing: "preparingAt",
  ready: "readyAt",
  completed: "completedAt",
  canceled: "canceledAt"
}

// 8. GET /manager/orders?date=YYYY-MM-DD&status=... : đơn đã gửi, lọc theo ngày hẹn và trạng thái
export const listOrdersForManager = async (req, res) => {
  const filter = { status: { $ne: "draft" } }   // quản lý không thấy giỏ nháp của khách
  const { date, status } = req.query
  if (status !== undefined) {
    if (typeof status !== "string" || !MANAGER_STATUSES.includes(status))
      throw new ApiError(400, "INVALID_STATUS", "Trạng thái lọc không hợp lệ")
    filter.status = status
  }
  if (date !== undefined) {
    const { start, end } = vnDayRange(date)     // ngày tính theo giờ Việt Nam
    filter.pickupAt = { $gte: start, $lt: end }
  }
  const orders = await Order.find(filter).sort({ pickupAt: 1, _id: 1 }).limit(200)
  res.json({ data: orders.map(presentOrder) })
}

// 9. PATCH /manager/orders/:id/status : body { status }, chỉ chuyển theo bảng NEXT_STATUSES
export const updateOrderStatus = async (req, res) => {
  checkId(req.params.id)
  const next = req.body?.status
  // Những trạng thái hiện tại được phép chuyển sang `next`
  const allowedFrom = typeof next === "string"
    ? Object.keys(NEXT_STATUSES).filter(from => NEXT_STATUSES[from].includes(next))
    : []
  if (!allowedFrom.length)
    throw new ApiError(400, "INVALID_STATUS", "Trạng thái mới không hợp lệ")

  // Lọc theo trạng thái hiện tại ngay trong lệnh update. Nếu người khác vừa đổi trạng thái
  // thì lệnh này không khớp đơn nào, nên hai người thao tác cùng lúc không ghi đè lên nhau.
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, status: { $in: allowedFrom } },
    { $set: { status: next }, $currentDate: { [statusTimeField[next]]: true }, $inc: { __v: 1 } },
    { returnDocument: "after", runValidators: true }
  )
  if (!order) {
    const current = await Order.findOne({ _id: req.params.id, status: { $ne: "draft" } }).select("status").lean()
    if (!current) throw new ApiError(404, "ORDER_NOT_FOUND", "Không tìm thấy đơn")
    throw new ApiError(409, "INVALID_TRANSITION",
      `Đơn đang ở trạng thái "${current.status}" nên không chuyển sang "${next}" được`)
  }
  res.json({ data: presentOrder(order) })
}

// 10. GET /manager/pickup-summary?date=YYYY-MM-DD : số đơn đã gửi theo ngày hẹn, chia theo trạng thái
export const getPickupSummary = async (req, res) => {
  const { start, end } = vnDayRange(req.query.date)
  const rows = await Order.aggregate([
    { $match: { status: { $ne: "draft" }, pickupAt: { $gte: start, $lt: end } } },
    { $group: { _id: "$status", count: { $sum: 1 } } }
  ])
  const byStatus = Object.fromEntries(MANAGER_STATUSES.map(status => [status, 0]))
  for (const row of rows) byStatus[row._id] = row.count
  const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0)
  res.json({ data: { date: req.query.date, total, byStatus } })
}
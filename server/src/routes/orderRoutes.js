import { Router } from "express"
import { asyncHandler as h } from "../utils/asyncHandler.js"
// TODO: khi nhóm có middleware đăng nhập thật (JWT), đổi dòng dưới sang file đó
// rồi xóa middleware/auth.pickup.temp.js
import { requireAuth, requireRole } from "../middleware/auth.pickup.temp.js"
import { apiErrorHandler } from "../middleware/apiErrorHandler.js"
import * as c from "../controllers/orderController.js"

const router = Router()
const manager = [requireAuth, requireRole("admin")]   // "admin" là tên vai trò trong model User của nhóm

// Mọi đường dẫn /orders đều cần đăng nhập
router.use("/orders", requireAuth)

// Nháp (giỏ lưu trên server)
router.post("/orders/drafts", h(c.createDraft))
router.get("/orders/drafts", h(c.listDrafts))
router.patch("/orders/drafts/:id", h(c.updateDraft))
router.delete("/orders/drafts/:id", h(c.deleteDraft))

// Checkout: đổi nháp thành đơn chờ xác nhận
router.post("/orders/drafts/:id/submit", h(c.submitDraft))

// Lịch sử và hủy đơn của khách
router.get("/orders/me", h(c.listMyOrders))
router.patch("/orders/:id/cancel", h(c.cancelMyOrder))

// Chỉ quản lý
router.get("/manager/orders", ...manager, h(c.listOrdersForManager))
router.patch("/manager/orders/:id/status", ...manager, h(c.updateOrderStatus))
router.get("/manager/pickup-summary", ...manager, h(c.getPickupSummary))

// Phải đặt cuối: lỗi của các đường dẫn pickup trả theo dạng { error: { code, message } }
router.use(apiErrorHandler)

export default router
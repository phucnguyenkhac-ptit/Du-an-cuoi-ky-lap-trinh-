import { Router } from "express"
import { asyncHandler as h } from "../utils/asyncHandler.js"
// TODO: khi TV1 xong JWT, đổi dòng dưới thành import từ middleware thật của nhóm,
// ví dụ: "../middleware/auth.js" (kiểm tra đúng tên hàm và tên role bên TV1)
import { requireAuth, requireRole } from "../middleware/auth.temp.js"
import * as c from "../controllers/menuItemController.js"

const router = Router()
const manager = [requireAuth, requireRole("manager")]   // đổi "manager" nếu nhóm đặt tên role khác

// Công khai
router.get("/menu-items", h(c.getMenuItems))
router.get("/menu-items/:id", h(c.getMenuItemById))

// Chỉ quản lý
router.get("/manager/menu-items", ...manager, h(c.getManagerMenuItems))
router.post("/menu-items", ...manager, h(c.createMenuItem))
router.patch("/menu-items/:id", ...manager, h(c.updateMenuItem))
router.delete("/menu-items/:id", ...manager, h(c.deleteMenuItem))

export default router

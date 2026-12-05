import { Router, json } from "express"
import * as menu from "../controllers/menuItemController.js"
import { errorHandler } from "../middleware/errorHandler.js"

export function createMenuRouter(requireAdmin) {
  const router = Router()
  const parseJson = json()

  router.get("/menu-items", menu.getMenuItems)
  router.get("/menu-items/:id", menu.getMenuItemById)

  router.get("/manager/menu-items", requireAdmin, menu.getManagerMenuItems)
  router.post("/menu-items", requireAdmin, parseJson, menu.createMenuItem)
  router.patch("/menu-items/:id", requireAdmin, parseJson, menu.updateMenuItem)
  router.delete("/menu-items/:id", requireAdmin, menu.deleteMenuItem)

  router.use(errorHandler)
  return router
}

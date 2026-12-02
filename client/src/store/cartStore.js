import { create } from "zustand"

export const MAX_QUANTITY = 99   // trùng giới hạn số lượng mỗi món ở server (orderController.js)

// Giỏ hàng phía client, theo mẫu trong tài liệu TV4.
// Mỗi dòng: { menuItemId, name, price, quantity, available }. Giá là VND, số nguyên.
// available chỉ có sau khi server trả về; false nghĩa là món đã hết hoặc ngừng bán.
export const useCart = create(set => ({
  items: [],
  revision: 0,      // tăng mỗi khi NGƯỜI DÙNG đổi giỏ; cartSync.js dựa vào đây để biết cần lưu lên server
  draftId: null,    // _id của nháp trên server, null nếu chưa có
  sync: { status: "idle", message: "" },   // idle | loading | saving | saved | error

  addItem: item => set(({ items, revision }) => {
    const existing = items.find(line => line.menuItemId === item.menuItemId)
    return {
      revision: revision + 1,
      items: existing
        ? items.map(line => line.menuItemId === item.menuItemId
          ? { ...line, quantity: Math.min(line.quantity + 1, MAX_QUANTITY) } : line)
        : [...items, { ...item, quantity: 1 }]
    }
  }),
  setQuantity: (id, quantity) => set(({ items, revision }) => ({
    revision: revision + 1,
    items: items.map(line => line.menuItemId === id ? { ...line, quantity } : line)
  })),
  removeItem: id => set(({ items, revision }) => ({
    revision: revision + 1,
    items: items.filter(line => line.menuItemId !== id)
  })),
  clear: () => set(({ revision }) => ({ revision: revision + 1, items: [] })),

  // Hai hàm dưới chỉ dành cho cartSync.js: ghi dữ liệu từ server, không tăng revision
  applyServer: patch => set(patch),
  setSync: (status, message = "") => set({ sync: { status, message } })
}))
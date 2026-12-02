import { create } from "zustand"

export const MAX_QUANTITY = 99   // trùng giới hạn số lượng mỗi món ở server (orderController.js)

// Giỏ hàng phía client, theo mẫu trong tài liệu TV4.
// Mỗi dòng: { menuItemId, name, price, quantity }. Giá là VND, số nguyên.
export const useCart = create(set => ({
  items: [],
  addItem: item => set(({ items }) => {
    const existing = items.find(line => line.menuItemId === item.menuItemId)
    return {
      items: existing
        ? items.map(line => line.menuItemId === item.menuItemId
          ? { ...line, quantity: Math.min(line.quantity + 1, MAX_QUANTITY) } : line)
        : [...items, { ...item, quantity: 1 }]
    }
  }),
  setQuantity: (id, quantity) => set(({ items }) => ({
    items: items.map(line => line.menuItemId === id ? { ...line, quantity } : line)
  })),
  removeItem: id => set(({ items }) => ({
    items: items.filter(line => line.menuItemId !== id)
  })),
  clear: () => set({ items: [] })
}))
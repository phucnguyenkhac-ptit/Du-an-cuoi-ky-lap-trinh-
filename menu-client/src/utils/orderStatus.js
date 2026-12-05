// Tên hiển thị và các bước chuyển của trạng thái đơn pickup.
// Luồng: pending → preparing → ready → completed; canceled là trạng thái kết thúc do hủy.

export const STATUS_LABELS = {
  pending: "Chờ xác nhận",
  preparing: "Đang chuẩn bị",
  ready: "Sẵn sàng nhận",
  completed: "Đã hoàn tất",
  canceled: "Đã hủy"
}

// Lời nhắn cho khách ở trang lịch sử
export const STATUS_HINTS = {
  pending: "Nhà hàng chưa xác nhận. Bạn vẫn có thể hủy đơn.",
  preparing: "Nhà hàng đang chuẩn bị món cho bạn.",
  ready: "Món đã sẵn sàng. Mời bạn đến nhận.",
  completed: "Đơn đã hoàn tất. Cảm ơn bạn.",
  canceled: "Đơn đã hủy."
}

// Các nút thao tác của quản lý theo trạng thái hiện tại.
// Phải khớp bảng NEXT_STATUSES trong server/src/controllers/orderController.js.
export const MANAGER_ACTIONS = {
  pending: [{ to: "preparing", label: "Xác nhận, bắt đầu chuẩn bị" }, { to: "canceled", label: "Hủy đơn", danger: true }],
  preparing: [{ to: "ready", label: "Báo sẵn sàng" }, { to: "canceled", label: "Hủy đơn", danger: true }],
  ready: [{ to: "completed", label: "Khách đã nhận" }, { to: "canceled", label: "Hủy đơn", danger: true }],
  completed: [],
  canceled: []
}

// Gọi các API pickup của TV4. Server trả { data } khi thành công và
// { error: { code, message } } khi lỗi (quy ước khung chung).
import { getAuthToken } from "../integration/menuBridge.js"

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api"

async function request(path, { method = "GET", body } = {}) {
  const token = getAuthToken()   // điểm nối đăng nhập của nhóm, hiện là tài khoản demo của tab này
  let res
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` })
      },
      body: body !== undefined ? JSON.stringify(body) : undefined
    })
  } catch {
    throw Object.assign(new Error("Không kết nối được máy chủ. Vui lòng thử lại."), { status: 0, code: "NETWORK_ERROR" })
  }
  if (res.status === 204) return null
  const payload = await res.json().catch(() => ({}))
  if (!res.ok) {
    // Lỗi của phần pickup có dạng { error: { code, message } }, lỗi chung của server có dạng { message }
    throw Object.assign(new Error(payload.error?.message ?? payload.message ?? "Không thể xử lý yêu cầu"), {
      status: res.status,
      code: payload.error?.code
    })
  }
  return payload.data
}

export const orderApi = {
  // Nháp: giỏ lưu trên server. items = [{ menuItemId, quantity }]
  listDrafts: () => request("/orders/drafts"),
  createDraft: items => request("/orders/drafts", { method: "POST", body: { items } }),
  updateDraft: (id, items) => request(`/orders/drafts/${id}`, { method: "PATCH", body: { items } }),
  deleteDraft: id => request(`/orders/drafts/${id}`, { method: "DELETE" }),

  // Checkout: checkout = { pickupAt, phone, note, expectedTotal }
  submitDraft: (id, checkout) => request(`/orders/drafts/${id}/submit`, { method: "POST", body: checkout }),

  // Khách: lịch sử và hủy đơn
  listMine: () => request("/orders/me"),
  cancel: id => request(`/orders/${id}/cancel`, { method: "PATCH" }),

  // Quản lý
  listForManager: ({ date, status } = {}) => {
    const query = new URLSearchParams()
    if (date) query.set("date", date)
    if (status) query.set("status", status)
    const text = query.toString()
    return request(`/manager/orders${text ? `?${text}` : ""}`)
  },
  setStatus: (id, status) => request(`/manager/orders/${id}/status`, { method: "PATCH", body: { status } }),
  getSummary: date => request(`/manager/pickup-summary?date=${encodeURIComponent(date)}`)
}
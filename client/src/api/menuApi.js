const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api"

async function request(path, { method = "GET", body, token } = {}) {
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
    const err = new Error("Không kết nối được máy chủ. Vui lòng thử lại.")
    err.status = 0
    throw err
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.message || "Có lỗi xảy ra")
    err.status = res.status
    err.errors = data.errors
    throw err
  }
  return data
}

export const menuApi = {
  list: category =>
    request(`/menu-items${category ? `?category=${encodeURIComponent(category)}` : ""}`),
  get: id => request(`/menu-items/${id}`),
  listForManager: token => request("/manager/menu-items", { token }),
  create: (data, token) => request("/menu-items", { method: "POST", body: data, token }),
  update: (id, data, token) => request(`/menu-items/${id}`, { method: "PATCH", body: data, token }),
  remove: (id, token) => request(`/menu-items/${id}`, { method: "DELETE", token })
}

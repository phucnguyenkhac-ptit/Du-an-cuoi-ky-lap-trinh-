async function get(path) {
  const response = await fetch("/api/menu-items" + path)
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw Object.assign(new Error(body.message || "Chưa tải được thực đơn."), { status: response.status })
  }
  return response.json()
}

export const menuApi = {
  list: category => get(category ? "?" + new URLSearchParams({ category }) : ""),
  get: id => get("/" + encodeURIComponent(id))
}

async function request(path, method = "GET", body) {
  const response = await fetch("/api" + path, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body)
  })
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw Object.assign(new Error(error.message || "Không thể xử lý yêu cầu thực đơn."), {
      status: response.status,
      errors: error.errors
    })
  }
  return response.status === 204 ? null : response.json()
}

const itemPath = id => "/menu-items/" + encodeURIComponent(id)

export const menuApi = {
  list: category => request("/menu-items" + (category ? "?" + new URLSearchParams({ category }) : "")),
  get: id => request(itemPath(id)),
  listForManager: () => request("/manager/menu-items"),
  create: data => request("/menu-items", "POST", data),
  update: (id, data) => request(itemPath(id), "PATCH", data),
  remove: id => request(itemPath(id), "DELETE")
}

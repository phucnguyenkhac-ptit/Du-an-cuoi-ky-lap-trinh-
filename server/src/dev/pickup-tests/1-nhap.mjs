// Kiểm thử Bước 5: API nháp /orders/drafts
// Chạy khi server đang bật:  node src/dev/pickup-tests/1-nhap.mjs   (chay trong thu muc server)
const BASE = process.env.API ?? "http://localhost:5000/api"

async function call(method, path, token, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body !== undefined && { "Content-Type": "application/json" })
    },
    body: body !== undefined ? JSON.stringify(body) : undefined
  })
  const text = await res.text()
  let json = null
  try { json = text ? JSON.parse(text) : null } catch { /* không phải JSON */ }
  return { status: res.status, json }
}

let passed = 0
let failed = 0
function check(name, ok, got) {
  if (ok) { passed++; console.log(`[OK]  ${name}`) }
  else { failed++; console.log(`[LOI] ${name}\n      nhan duoc: ${JSON.stringify(got)}`) }
}

const K1 = "demo-khach1"
const K2 = "demo-khach2"

// Dọn nháp cũ để chạy lại script bao nhiêu lần cũng được
for (const token of [K1, K2]) {
  const old = await call("GET", "/orders/drafts", token)
  for (const draft of old.json?.data ?? []) await call("DELETE", `/orders/drafts/${draft._id}`, token)
}

// Lấy 2 món thật từ thực đơn
const menu = await call("GET", "/menu-items")
const [mon1, mon2] = menu.json
console.log(`Dung 2 mon: "${mon1.name}" va "${mon2.name}"\n`)

let r

r = await call("GET", "/orders/drafts")
check("1. Khong co token -> 401 UNAUTHENTICATED", r.status === 401 && r.json?.error?.code === "UNAUTHENTICATED", r)

r = await call("POST", "/orders/drafts", K1, { items: [{ menuItemId: mon1._id, quantity: 2 }, { menuItemId: mon2._id, quantity: 1 }] })
const draftId = r.json?.data?._id
const line1 = r.json?.data?.items?.[0]
check("2. Khach 1 tao nhap -> 201, co ten va gia hien tai",
  r.status === 201 && r.json?.data?.status === "draft" && line1?.name === mon1.name && line1?.unitPrice === mon1.price && line1?.quantity === 2, r)

r = await call("POST", "/orders/drafts", K1, { items: [{ menuItemId: mon1._id, quantity: 1 }] })
check("3. Khach 1 tao nhap lan hai -> 409 DRAFT_EXISTS", r.status === 409 && r.json?.error?.code === "DRAFT_EXISTS", r)

r = await call("GET", "/orders/drafts", K1)
check("4. Khach 1 lay nhap -> dung 1 nhap", r.status === 200 && r.json?.data?.length === 1 && r.json.data[0]._id === draftId, r)

r = await call("GET", "/orders/drafts", K2)
check("5. Khach 2 khong thay nhap cua khach 1", r.status === 200 && r.json?.data?.length === 0, r)

r = await call("PATCH", `/orders/drafts/${draftId}`, K2, { items: [{ menuItemId: mon1._id, quantity: 9 }] })
check("6. Khach 2 sua nhap cua khach 1 -> 404", r.status === 404 && r.json?.error?.code === "ORDER_NOT_FOUND", r)

r = await call("PATCH", `/orders/drafts/${draftId}`, K1, { items: [{ menuItemId: mon1._id, quantity: 5 }] })
check("7. Khach 1 sua nhap -> 200, con 1 mon, so luong 5",
  r.status === 200 && r.json?.data?.items?.length === 1 && r.json.data.items[0].quantity === 5, r)

r = await call("PATCH", `/orders/drafts/${draftId}`, K1, { items: [{ menuItemId: mon1._id, quantity: 0 }] })
check("8. So luong 0 -> 400 INVALID_ITEMS", r.status === 400 && r.json?.error?.code === "INVALID_ITEMS", r)

r = await call("PATCH", `/orders/drafts/${draftId}`, K1, { items: [{ menuItemId: mon1._id, quantity: 1.5 }] })
check("9. So luong 1.5 -> 400 INVALID_ITEMS", r.status === 400 && r.json?.error?.code === "INVALID_ITEMS", r)

r = await call("PATCH", `/orders/drafts/${draftId}`, K1, { items: [{ menuItemId: "000000000000000000000000", quantity: 1 }] })
check("10. Mon khong ton tai -> 400 ITEM_NOT_FOUND", r.status === 400 && r.json?.error?.code === "ITEM_NOT_FOUND", r)

r = await call("PATCH", "/orders/drafts/abc", K1, { items: [{ menuItemId: mon1._id, quantity: 1 }] })
check("11. ID don sai dinh dang -> 400 INVALID_ID", r.status === 400 && r.json?.error?.code === "INVALID_ID", r)

r = await call("DELETE", `/orders/drafts/${draftId}`, K2)
check("12. Khach 2 xoa nhap cua khach 1 -> 404", r.status === 404, r)

r = await call("DELETE", `/orders/drafts/${draftId}`, K1)
check("13. Khach 1 xoa nhap -> 204", r.status === 204 && r.json === null, r)

r = await call("GET", "/orders/drafts", K1)
check("14. Sau khi xoa, khach 1 khong con nhap", r.status === 200 && r.json?.data?.length === 0, r)

r = await call("GET", "/menu-items")
check("15. API thuc don cua nhom van chay", r.status === 200 && Array.isArray(r.json) && r.json.length > 0, { status: r.status })

console.log(`\nKET QUA: ${passed} dat, ${failed} loi`)
process.exit(failed ? 1 : 0)
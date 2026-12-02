// Kiểm thử Bước 8: API quản lý
//   GET /manager/orders, PATCH /manager/orders/:id/status, GET /manager/pickup-summary
// Chạy khi server đang bật:  node src/dev/pickup-tests/4-quan-ly.mjs   (chay trong thu muc server)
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

// Ngày theo giờ Việt Nam, cách hôm nay `days` ngày, dạng YYYY-MM-DD
const vnDate = days => new Date(Date.now() + 7 * 3600_000 + days * 86400_000).toISOString().slice(0, 10)
const vnTime = (days, time) => `${vnDate(days)}T${time}:00+07:00`

const K1 = "demo-khach1"
const K2 = "demo-khach2"
const QL = "demo-quanly"
const PHONE = "0900000000"   // số mẫu, không phải số thật
const NGAY = vnDate(5)        // ngày hẹn dùng để thử, các script trước không dùng ngày này
const NGAY_SAU = vnDate(6)

for (const token of [K1, K2]) {
  const old = await call("GET", "/orders/drafts", token)
  for (const draft of old.json?.data ?? []) await call("DELETE", `/orders/drafts/${draft._id}`, token)
}

const menu = await call("GET", "/menu-items")
const [mon1, mon2] = menu.json.filter(item => item.available)
const items = [{ menuItemId: mon1._id, quantity: 2 }, { menuItemId: mon2._id, quantity: 1 }]
const total = mon1.price * 2 + mon2.price

async function placeOrder(token, pickupAt) {
  const draft = await call("POST", "/orders/drafts", token, { items })
  const sent = await call("POST", `/orders/drafts/${draft.json?.data?._id}/submit`, token,
    { pickupAt, phone: PHONE, note: "", expectedTotal: total })
  return sent.json?.data
}
const setStatus = (id, status, token = QL) => call("PATCH", `/manager/orders/${id}/status`, token, { status })
const summary = async date => (await call("GET", `/manager/pickup-summary?date=${date}`, QL)).json?.data
const historyStatus = async (token, id) =>
  ((await call("GET", "/orders/me", token)).json?.data ?? []).find(o => o._id === id)?.status

let r

r = await call("GET", "/manager/orders")
check("1. Khong co token -> 401", r.status === 401 && r.json?.error?.code === "UNAUTHENTICATED", r)

r = await call("GET", "/manager/orders", K1)
check("2. Khach vao trang quan ly -> 403 FORBIDDEN", r.status === 403 && r.json?.error?.code === "FORBIDDEN", r)

r = await call("GET", `/manager/pickup-summary?date=${NGAY}`, K1)
check("3. Khach xem tong hop -> 403", r.status === 403, r)

const truoc = await summary(NGAY)
check("4. Quan ly xem tong hop -> co du 5 trang thai",
  truoc?.date === NGAY && ["pending", "preparing", "ready", "completed", "canceled"].every(s => Number.isInteger(truoc?.byStatus?.[s])), truoc)

const don1 = await placeOrder(K1, vnTime(5, "11:00"))
const don2 = await placeOrder(K2, vnTime(5, "21:30"))
const don3 = await placeOrder(K1, vnTime(6, "12:00"))
check("5. Tao 2 don hen ngay thu va 1 don hen ngay hom sau", Boolean(don1?._id && don2?._id && don3?._id), { don1, don2, don3 })

r = await call("GET", `/manager/orders?date=${NGAY}`, QL)
const trongNgay = r.json?.data ?? []
check("6. Loc theo ngay hen: thay don cua ca 2 khach trong ngay do",
  r.status === 200 && trongNgay.some(o => o._id === don1._id) && trongNgay.some(o => o._id === don2._id), r.status)
check("7. Loc theo ngay hen: khong lan don cua ngay hom sau", !trongNgay.some(o => o._id === don3._id), trongNgay.map(o => o.pickupAt))
const gio = trongNgay.map(o => new Date(o.pickupAt).getTime())
check("8. Don hen som hon xep truoc", gio.every((t, i) => i === 0 || gio[i - 1] <= t), trongNgay.map(o => o.pickupAt))
check("9. Quan ly khong thay nhap", trongNgay.every(o => o.status !== "draft"), trongNgay.map(o => o.status))

r = await call("GET", `/manager/orders?date=${NGAY}&status=pending`, QL)
check("10. Loc them trang thai pending -> co ca 2 don moi",
  (r.json?.data ?? []).some(o => o._id === don1._id) && (r.json?.data ?? []).every(o => o.status === "pending"), r.json?.data?.map(o => o.status))

r = await call("GET", `/manager/orders?date=${NGAY}&status=ready`, QL)
check("11. Loc trang thai ready -> khong co 2 don moi", r.status === 200 && !(r.json?.data ?? []).some(o => o._id === don1._id || o._id === don2._id), r.json?.data?.map(o => o._id))

r = await call("GET", "/manager/orders?date=2026-02-30", QL)
check("12. Ngay khong co that -> 400 INVALID_DATE", r.status === 400 && r.json?.error?.code === "INVALID_DATE", r)

r = await call("GET", "/manager/orders?status=draft", QL)
check("13. Loc theo trang thai draft -> 400 INVALID_STATUS", r.status === 400 && r.json?.error?.code === "INVALID_STATUS", r)

r = await call("GET", "/manager/pickup-summary", QL)
check("14. Tong hop thieu date -> 400 INVALID_DATE", r.status === 400 && r.json?.error?.code === "INVALID_DATE", r)

const giua = await summary(NGAY)
check("15. Tong hop sau khi co 2 don moi: tong +2, pending +2",
  giua?.total === truoc.total + 2 && giua?.byStatus?.pending === truoc.byStatus.pending + 2, { truoc, giua })

r = await setStatus(don1._id, "preparing", K1)
check("16. Khach tu doi trang thai don -> 403", r.status === 403, r)

r = await setStatus(don1._id, "preparing")
check("17. pending -> preparing: 200", r.status === 200 && r.json?.data?.status === "preparing", r)
check("18. Khach tai lai lich su thay preparing", await historyStatus(K1, don1._id) === "preparing")

r = await setStatus(don2._id, "ready")
check("19. Nhay coc pending -> ready: 409 INVALID_TRANSITION", r.status === 409 && r.json?.error?.code === "INVALID_TRANSITION", r)

r = await setStatus(don1._id, "ready")
check("20. preparing -> ready: 200", r.status === 200 && r.json?.data?.status === "ready", r)
check("21. Khach tai lai lich su thay ready (san sang)", await historyStatus(K1, don1._id) === "ready")

r = await call("PATCH", `/orders/${don1._id}/cancel`, K1)
check("22. Khach huy don da san sang -> 409 CANNOT_CANCEL", r.status === 409 && r.json?.error?.code === "CANNOT_CANCEL", r)

r = await setStatus(don1._id, "completed")
check("23. ready -> completed: 200", r.status === 200 && r.json?.data?.status === "completed", r)

r = await setStatus(don1._id, "canceled")
check("24. Don da hoan tat khong huy duoc: 409 INVALID_TRANSITION", r.status === 409 && r.json?.error?.code === "INVALID_TRANSITION", r)

r = await setStatus(don2._id, "canceled")
check("25. Quan ly huy don dang cho: 200", r.status === 200 && r.json?.data?.status === "canceled", r)
check("26. Khach 2 tai lai lich su thay canceled", await historyStatus(K2, don2._id) === "canceled")

r = await setStatus(don3._id, "abc")
check("27. Trang thai khong ton tai -> 400 INVALID_STATUS", r.status === 400 && r.json?.error?.code === "INVALID_STATUS", r)

r = await setStatus(don3._id, "pending")
check("28. Khong the chuyen ve pending -> 400 INVALID_STATUS", r.status === 400 && r.json?.error?.code === "INVALID_STATUS", r)

r = await setStatus("000000000000000000000000", "preparing")
check("29. Don khong ton tai -> 404", r.status === 404 && r.json?.error?.code === "ORDER_NOT_FOUND", r)

r = await call("POST", "/orders/drafts", K1, { items })
const draftId = r.json?.data?._id
r = await setStatus(draftId, "preparing")
check("30. Quan ly khong dong duoc vao nhap cua khach -> 404", r.status === 404 && r.json?.error?.code === "ORDER_NOT_FOUND", r)
await call("DELETE", `/orders/drafts/${draftId}`, K1)

// Hai quản lý bấm cùng lúc trên cùng một đơn
const both = await Promise.all([setStatus(don3._id, "preparing"), setStatus(don3._id, "preparing")])
const statuses = both.map(x => x.status).sort()
check("31. Hai quan ly cung chuyen mot don -> dung mot lan 200, lan kia 409", statuses[0] === 200 && statuses[1] === 409, both)

const sau = await summary(NGAY)
check("32. Tong hop cuoi: tong +2, completed +1, canceled +1, pending nhu cu",
  sau?.total === truoc.total + 2 && sau?.byStatus?.completed === truoc.byStatus.completed + 1 &&
  sau?.byStatus?.canceled === truoc.byStatus.canceled + 1 && sau?.byStatus?.pending === truoc.byStatus.pending, { truoc, sau })

const sauNgaySau = await summary(NGAY_SAU)
check("33. Tong hop ngay hom sau co don thu 3 o trang thai preparing", sauNgaySau?.byStatus?.preparing >= 1, sauNgaySau)

r = await call("GET", "/manager/menu-items")
check("34. API quan ly thuc don cua nhom van chay", r.status === 200 && Array.isArray(r.json), { status: r.status })

console.log(`\nKET QUA: ${passed} dat, ${failed} loi`)
process.exit(failed ? 1 : 0)
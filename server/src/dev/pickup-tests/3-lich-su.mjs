// Kiểm thử Bước 7: lịch sử  GET /orders/me  và hủy đơn  PATCH /orders/:id/cancel
// Chạy khi server đang bật:  node src/dev/pickup-tests/3-lich-su.mjs   (chay trong thu muc server)
// Script có tạm đổi giá 1 món qua API thực đơn, rồi trả lại như cũ.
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

function vnTime(days, time) {
  const vnNow = new Date(Date.now() + 7 * 3600_000 + days * 86400_000)
  return `${vnNow.toISOString().slice(0, 10)}T${time}:00+07:00`
}

const K1 = "demo-khach1"
const K2 = "demo-khach2"
const K1_ID = "64b000000000000000000001"
const PHONE = "0900000000"   // số mẫu, không phải số thật

for (const token of [K1, K2]) {
  const old = await call("GET", "/orders/drafts", token)
  for (const draft of old.json?.data ?? []) await call("DELETE", `/orders/drafts/${draft._id}`, token)
}

const menu = await call("GET", "/menu-items")
const [mon1, mon2] = menu.json.filter(item => item.available)
const items = [{ menuItemId: mon1._id, quantity: 2 }, { menuItemId: mon2._id, quantity: 1 }]
const total = mon1.price * 2 + mon2.price

// Tạo nháp rồi gửi thành đơn, trả về đơn đã gửi
async function placeOrder(token, pickupAt) {
  const draft = await call("POST", "/orders/drafts", token, { items })
  const sent = await call("POST", `/orders/drafts/${draft.json?.data?._id}/submit`, token,
    { pickupAt, phone: PHONE, note: "", expectedTotal: total })
  return sent.json?.data
}

let r
try {
  const donA = await placeOrder(K1, vnTime(1, "12:00"))
  const donA2 = await placeOrder(K1, vnTime(2, "18:30"))
  const donB = await placeOrder(K2, vnTime(1, "13:00"))
  check("1. Tao duoc 2 don cho khach 1 va 1 don cho khach 2", Boolean(donA?._id && donA2?._id && donB?._id), { donA, donA2, donB })

  r = await call("GET", "/orders/me")
  check("2. Khong co token -> 401", r.status === 401, r)

  r = await call("GET", "/orders/me", K1)
  const mine = r.json?.data ?? []
  check("3. Khach 1 thay don cua minh", r.status === 200 && mine.some(o => o._id === donA._id) && mine.some(o => o._id === donA2._id), r.status)
  check("4. Moi don trong lich su deu la cua khach 1", mine.length > 0 && mine.every(o => o.userId === K1_ID), mine.map(o => o.userId))
  check("5. Khach 1 khong thay don cua khach 2", !mine.some(o => o._id === donB._id), mine.map(o => o._id))
  check("6. Lich su khong chua nhap", mine.every(o => o.status !== "draft"), mine.map(o => o.status))
  const times = mine.map(o => new Date(o.pickupAt).getTime())
  check("7. Don hen gan nhat len dau (gio nhan giam dan)", times.every((t, i) => i === 0 || times[i - 1] >= t), mine.map(o => o.pickupAt))

  r = await call("GET", "/orders/me", K2)
  const theirs = r.json?.data ?? []
  check("8. Khach 2 thay don cua minh, khong thay don cua khach 1",
    theirs.some(o => o._id === donB._id) && !theirs.some(o => o._id === donA._id), theirs.map(o => o._id))

  r = await call("POST", "/orders/drafts", K1, { items })
  const draftId = r.json?.data?._id
  r = await call("GET", "/orders/me", K1)
  check("9. Gio dang soan khong xuat hien trong lich su", !(r.json?.data ?? []).some(o => o._id === draftId), draftId)

  r = await call("PATCH", `/orders/${draftId}/cancel`, K1)
  check("10. Huy mot nhap bang duong dan huy don -> 404", r.status === 404 && r.json?.error?.code === "ORDER_NOT_FOUND", r)

  r = await call("PATCH", `/orders/${donA._id}/cancel`, K2)
  check("11. Khach 2 huy don cua khach 1 -> 404", r.status === 404 && r.json?.error?.code === "ORDER_NOT_FOUND", r)

  r = await call("PATCH", "/orders/abc/cancel", K1)
  check("12. ID don sai dinh dang -> 400 INVALID_ID", r.status === 400 && r.json?.error?.code === "INVALID_ID", r)

  r = await call("PATCH", `/orders/${donA._id}/cancel`, K1)
  check("13. Khach 1 huy don dang cho xac nhan -> 200, trang thai canceled", r.status === 200 && r.json?.data?.status === "canceled", r)

  r = await call("PATCH", `/orders/${donA._id}/cancel`, K1)
  check("14. Huy lan hai -> 409 CANNOT_CANCEL", r.status === 409 && r.json?.error?.code === "CANNOT_CANCEL", r)

  r = await call("GET", "/orders/me", K1)
  const after = (r.json?.data ?? []).find(o => o._id === donA._id)
  check("15. Tai lai lich su thay don da huy", after?.status === "canceled", after)

  // Đổi giá món sau khi đã đặt: đơn cũ phải giữ nguyên giá lúc đặt
  r = await call("PATCH", `/menu-items/${mon1._id}`, undefined, { price: mon1.price + 5000 })
  const priceChanged = r.status === 200
  r = await call("GET", "/orders/me", K2)
  const kept = (r.json?.data ?? []).find(o => o._id === donB._id)
  check("16. Mon doi gia sau khi dat: don cu van giu gia va tong tien luc dat",
    priceChanged && kept?.total === total && kept?.items?.[0]?.unitPrice === mon1.price, { priceChanged, kept })

  await call("DELETE", `/orders/drafts/${draftId}`, K1)
} finally {
  await call("PATCH", `/menu-items/${mon1._id}`, undefined, { price: mon1.price })
}

const back = (await call("GET", "/menu-items")).json.find(item => item._id === mon1._id)
check("17. Gia mon da duoc tra lai nhu cu", back?.price === mon1.price, back?.price)

console.log(`\nKET QUA: ${passed} dat, ${failed} loi`)
process.exit(failed ? 1 : 0)
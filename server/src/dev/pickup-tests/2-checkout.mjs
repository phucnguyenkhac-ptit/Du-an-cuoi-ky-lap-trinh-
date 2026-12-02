// Kiểm thử Bước 6: checkout  POST /orders/drafts/:id/submit
// Chạy khi server đang bật:  node src/dev/pickup-tests/2-checkout.mjs   (chay trong thu muc server)
// Script có tạm đổi giá và tình trạng còn bán của 2 món qua API thực đơn, rồi trả lại như cũ.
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

// Tạo thời gian ISO theo giờ Việt Nam, cách hôm nay `days` ngày, lúc `time` (ví dụ "12:00")
function vnTime(days, time) {
  const vnNow = new Date(Date.now() + 7 * 3600_000 + days * 86400_000)
  return `${vnNow.toISOString().slice(0, 10)}T${time}:00+07:00`
}

const K1 = "demo-khach1"
const K2 = "demo-khach2"
const PHONE = "0900000000"   // số mẫu, không phải số thật

async function clearDrafts() {
  for (const token of [K1, K2]) {
    const old = await call("GET", "/orders/drafts", token)
    for (const draft of old.json?.data ?? []) await call("DELETE", `/orders/drafts/${draft._id}`, token)
  }
}
await clearDrafts()

const menu = await call("GET", "/menu-items")
const [mon1, mon2] = menu.json.filter(item => item.available)
console.log(`Dung 2 mon: "${mon1.name}" (${mon1.price}) va "${mon2.name}" (${mon2.price})\n`)

const items = [{ menuItemId: mon1._id, quantity: 2 }, { menuItemId: mon2._id, quantity: 1 }]
const total = mon1.price * 2 + mon2.price
const good = { pickupAt: vnTime(1, "12:00"), phone: PHONE, note: "It cay", expectedTotal: total }

let r
try {
  r = await call("POST", "/orders/drafts", K1, { items })
  const draftId = r.json?.data?._id
  check("1. Khach 1 tao nhap -> 201", r.status === 201 && Boolean(draftId), r)
  const submit = (token, body) => call("POST", `/orders/drafts/${draftId}/submit`, token, body)

  r = await submit(undefined, good)
  check("2. Khong co token -> 401", r.status === 401, r)

  r = await submit(K2, good)
  check("3. Khach 2 gui nhap cua khach 1 -> 404", r.status === 404 && r.json?.error?.code === "ORDER_NOT_FOUND", r)

  r = await submit(K1, { ...good, pickupAt: vnTime(1, "12:00").slice(0, 19) })
  check("4. Gio nhan thieu mui gio -> 400 INVALID_PICKUP_TIME", r.status === 400 && r.json?.error?.code === "INVALID_PICKUP_TIME", r)

  r = await submit(K1, { ...good, pickupAt: vnTime(-1, "12:00") })
  check("5. Gio nhan trong qua khu -> 400 INVALID_PICKUP_TIME", r.status === 400 && r.json?.error?.code === "INVALID_PICKUP_TIME", r)

  r = await submit(K1, { ...good, pickupAt: vnTime(1, "03:00") })
  check("6. Gio nhan luc 03:00 (dong cua) -> 400 INVALID_PICKUP_TIME", r.status === 400 && r.json?.error?.code === "INVALID_PICKUP_TIME", r)

  r = await submit(K1, { ...good, pickupAt: vnTime(30, "12:00") })
  check("7. Gio nhan sau 30 ngay -> 400 INVALID_PICKUP_TIME", r.status === 400 && r.json?.error?.code === "INVALID_PICKUP_TIME", r)

  r = await submit(K1, { ...good, phone: "12345" })
  check("8. So dien thoai sai -> 400 INVALID_PHONE", r.status === 400 && r.json?.error?.code === "INVALID_PHONE", r)

  r = await submit(K1, { ...good, expectedTotal: total - 1000 })
  check("9. Tong tien khach thay khac tong server tinh -> 409 PRICE_CHANGED", r.status === 409 && r.json?.error?.code === "PRICE_CHANGED", r)

  // Quản lý đổi giá món 1 sau khi khách đã xem giỏ
  r = await call("PATCH", `/menu-items/${mon1._id}`, undefined, { price: mon1.price + 1000 })
  const priceChanged = r.status === 200
  r = await submit(K1, good)
  check("10. Mon doi gia sau khi khach xem gio -> 409 PRICE_CHANGED", priceChanged && r.status === 409 && r.json?.error?.code === "PRICE_CHANGED", { priceChanged, ...r })
  await call("PATCH", `/menu-items/${mon1._id}`, undefined, { price: mon1.price })

  // Quản lý báo hết món 2
  r = await call("PATCH", `/menu-items/${mon2._id}`, undefined, { available: false })
  const soldOut = r.status === 200
  r = await submit(K1, good)
  check("11. Mon het -> 409 ITEM_UNAVAILABLE", soldOut && r.status === 409 && r.json?.error?.code === "ITEM_UNAVAILABLE", { soldOut, ...r })
  await call("PATCH", `/menu-items/${mon2._id}`, undefined, { available: true })

  r = await call("GET", "/orders/drafts", K1)
  check("12. Sau cac lan bi tu choi, nhap van con nguyen", r.status === 200 && r.json?.data?.length === 1 && r.json.data[0].items.length === 2, r)

  r = await submit(K1, good)
  const order = r.json?.data
  check("13. Gui hop le -> 200, trang thai pending, dung tong tien",
    r.status === 200 && order?.status === "pending" && order?.total === total && order?.phone === PHONE, r)
  check("14. Don luu lai ten mon va don gia luc dat",
    order?.items?.[0]?.name === mon1.name && order?.items?.[0]?.unitPrice === mon1.price && order?.items?.[1]?.unitPrice === mon2.price, order?.items)
  check("15. Gio nhan duoc luu dung", new Date(order?.pickupAt).getTime() === new Date(good.pickupAt).getTime(), order?.pickupAt)

  r = await submit(K1, good)
  check("16. Gui lai don da gui -> 409 NOT_DRAFT", r.status === 409 && r.json?.error?.code === "NOT_DRAFT", r)

  r = await call("PATCH", `/orders/drafts/${draftId}`, K1, { items })
  check("17. Sua don da gui -> 409 NOT_DRAFT", r.status === 409 && r.json?.error?.code === "NOT_DRAFT", r)

  r = await call("DELETE", `/orders/drafts/${draftId}`, K1)
  check("18. Xoa don da gui -> 409 NOT_DRAFT", r.status === 409 && r.json?.error?.code === "NOT_DRAFT", r)

  // Hai lần gửi cùng lúc: chỉ một lần được chuyển nháp thành đơn
  r = await call("POST", "/orders/drafts", K1, { items })
  const secondId = r.json?.data?._id
  check("19. Dat xong thi tao duoc gio moi -> 201", r.status === 201 && Boolean(secondId), r)
  const both = await Promise.all([
    call("POST", `/orders/drafts/${secondId}/submit`, K1, good),
    call("POST", `/orders/drafts/${secondId}/submit`, K1, good)
  ])
  const statuses = both.map(x => x.status).sort()
  check("20. Hai lan gui cung luc -> dung mot lan 200, lan kia 409", statuses[0] === 200 && statuses[1] === 409, both)
} finally {
  // Trả giá và tình trạng món về như cũ dù script có lỗi giữa chừng
  await call("PATCH", `/menu-items/${mon1._id}`, undefined, { price: mon1.price })
  await call("PATCH", `/menu-items/${mon2._id}`, undefined, { available: true })
}

const after = await call("GET", "/menu-items")
const back1 = after.json.find(item => item._id === mon1._id)
const back2 = after.json.find(item => item._id === mon2._id)
check("21. Gia va tinh trang 2 mon da duoc tra lai nhu cu", back1?.price === mon1.price && back2?.available === true, { back1: back1?.price, back2: back2?.available })

console.log(`\nKET QUA: ${passed} dat, ${failed} loi`)
process.exit(failed ? 1 : 0)
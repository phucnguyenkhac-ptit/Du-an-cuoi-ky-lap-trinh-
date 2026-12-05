// Đồng bộ giỏ (Zustand) với nháp trên server.
// - Giỏ trong trình duyệt để thao tác nhanh; nháp trên server để phục hồi ở lần đăng nhập sau.
// - Khi lưu nháp chỉ gửi ID món và số lượng. Server trả lại tên, giá hiện tại và tình trạng còn bán.
// Phần "đang đăng nhập bằng tài khoản nào" hiện lấy từ session.js (bản tạm).
import { orderApi } from "../api/orderApi.js"
import { useCart } from "./cartStore.js"
import { useSession } from "./session.js"

const SAVE_DELAY = 500          // chờ người dùng ngừng bấm nửa giây rồi mới lưu

let timer = null
let queue = Promise.resolve()   // các lần gọi server chạy lần lượt, không chồng lên nhau
let savedRevision = 0           // revision của giỏ đã nằm trên server

const isCustomer = account => account?.role === "customer"
const currentUserId = () => useSession.getState().account?.id ?? null
const cart = () => useCart.getState()

// Dòng trong nháp của server → dòng trong giỏ
const toLine = line => ({
  menuItemId: line.menuItemId,
  name: line.name ?? "Món không còn trong thực đơn",
  price: line.unitPrice ?? 0,
  quantity: line.quantity,
  available: line.available
})
const toPayload = items => items.map(({ menuItemId, quantity }) => ({ menuItemId, quantity }))

// Các tác vụ dưới đây tự bắt lỗi và trả về true/false, nên hàng đợi không bao giờ bị kẹt
function enqueue(task) {
  queue = queue.then(task, task)
  return queue
}

// Sửa nháp đang có, hoặc tạo mới nếu chưa có
async function upsertDraft(draftId, payload) {
  if (draftId) {
    try {
      return await orderApi.updateDraft(draftId, payload)
    } catch (err) {
      if (err.status !== 404 && err.code !== "NOT_DRAFT") throw err   // nháp đã bị xóa hoặc đã gửi: tạo nháp mới
    }
  }
  try {
    return await orderApi.createDraft(payload)
  } catch (err) {
    if (err.code !== "DRAFT_EXISTS") throw err
    const [existing] = await orderApi.listDrafts()                     // đã có nháp (ví dụ mở ở tab khác): ghi vào nháp đó
    return orderApi.updateDraft(existing._id, payload)
  }
}

// Lưu giỏ lên server, lặp lại nếu giỏ đổi tiếp trong lúc đang lưu
async function save(userId) {
  for (;;) {
    if (currentUserId() !== userId) return false
    const { items, draftId, revision } = cart()
    if (revision === savedRevision) return true
    cart().setSync("saving")
    try {
      let draft = null
      if (items.length > 0) {
        draft = await upsertDraft(draftId, toPayload(items))
      } else if (draftId) {
        await orderApi.deleteDraft(draftId).catch(err => {
          if (err.status !== 404 && err.code !== "NOT_DRAFT") throw err
        })
      }
      if (currentUserId() !== userId) return false
      savedRevision = revision
      if (cart().revision === revision) {
        // Giỏ không đổi trong lúc lưu: lấy luôn tên, giá và tình trạng còn bán mới nhất từ server
        cart().applyServer({ draftId: draft?._id ?? null, ...(draft && { items: draft.items.map(toLine) }) })
        cart().setSync(draft ? "saved" : "idle")
        return true
      }
      cart().applyServer({ draftId: draft?._id ?? null })   // có thay đổi mới: vòng lặp sẽ lưu tiếp
    } catch (err) {
      if (currentUserId() === userId) cart().setSync("error", err.message)
      return false
    }
  }
}

// Tải nháp của tài khoản. merge = true: giữ các món đang có trong giỏ (khách chọn món trước khi đăng nhập)
async function load(userId, merge) {
  cart().setSync("loading")
  try {
    const drafts = await orderApi.listDrafts()
    if (currentUserId() !== userId) return false
    const draft = drafts[0] ?? null
    const serverLines = draft ? draft.items.map(toLine) : []
    const local = merge ? cart().items : []
    if (local.length === 0) {
      cart().applyServer({ items: serverLines, draftId: draft?._id ?? null })
      savedRevision = cart().revision
      cart().setSync(draft ? "saved" : "idle")
      return true
    }
    const localIds = new Set(local.map(line => line.menuItemId))
    const merged = [...local, ...serverLines.filter(line => !localIds.has(line.menuItemId))]
    cart().applyServer({ items: merged, draftId: draft?._id ?? null })
    savedRevision = -1   // buộc lưu giỏ đã gộp
    return save(userId)
  } catch (err) {
    if (currentUserId() === userId) cart().setSync("error", err.message)
    return false
  }
}

function scheduleSave() {
  const account = useSession.getState().account
  if (!isCustomer(account)) return   // khách chưa đăng nhập: giỏ chỉ nằm trong trình duyệt
  clearTimeout(timer)
  timer = setTimeout(() => enqueue(() => save(account.id)), SAVE_DELAY)
}

function onAccountChange(previous, next) {
  clearTimeout(timer)
  if (!isCustomer(next)) {
    // Thoát hoặc chuyển sang quản lý: nháp của khách vẫn nằm trên server, chỉ dọn bản trong trình duyệt
    if (isCustomer(previous)) {
      cart().applyServer({ items: [], draftId: null })
      savedRevision = cart().revision
    }
    cart().setSync("idle")
    return
  }
  const merge = !isCustomer(previous)   // đang là khách vãng lai thì gộp giỏ; đổi từ khách này sang khách khác thì không
  if (!merge) cart().applyServer({ items: [], draftId: null })
  enqueue(() => load(next.id, merge))
}

// Gọi một lần khi ứng dụng khởi động (xem components/CartSync.jsx). Trả về hàm dừng.
export function startCartSync() {
  const stopSession = useSession.subscribe((state, previous) => {
    if (state.account?.id !== previous.account?.id) onAccountChange(previous.account, state.account)
  })
  const stopCart = useCart.subscribe((state, previous) => {
    if (state.revision !== previous.revision) {
      if (!useSession.getState().account) {
        try { sessionStorage.setItem("vi-que-guest-cart", JSON.stringify(state.items)) } catch {}
      }
      scheduleSave()
    }
  })
  try {
    const guest = JSON.parse(sessionStorage.getItem("vi-que-guest-cart") || "[]")
    if (Array.isArray(guest) && cart().items.length === 0)
      cart().applyServer({ items: guest.filter(line => typeof line.menuItemId === "string" && Number.isInteger(line.quantity) && line.quantity > 0 && line.quantity <= 99) })
    if (useSession.getState().account) sessionStorage.removeItem("vi-que-guest-cart")
  } catch {}
  const account = useSession.getState().account
  if (isCustomer(account)) enqueue(() => load(account.id, true))   // mở lại trang khi đã đăng nhập: phục hồi giỏ
  return () => {
    stopSession()
    stopCart()
    clearTimeout(timer)
  }
}

// Lưu ngay (không chờ nửa giây). Trả về true khi giỏ trên server đã khớp giỏ đang thấy.
export function flushCartSync() {
  clearTimeout(timer)
  const account = useSession.getState().account
  if (!isCustomer(account)) return Promise.resolve(false)
  return enqueue(() => save(account.id))
}

// Tải lại giỏ từ server, dùng khi checkout bị từ chối vì món hết hoặc đổi giá
export function reloadCartFromServer() {
  clearTimeout(timer)
  const account = useSession.getState().account
  if (!isCustomer(account)) return Promise.resolve(false)
  return enqueue(() => load(account.id, false))
}

// Sau khi checkout thành công: nháp đã thành đơn, dọn giỏ trong trình duyệt
export function resetCartAfterCheckout() {
  clearTimeout(timer)
  cart().applyServer({ items: [], draftId: null })
  savedRevision = cart().revision
  cart().setSync("idle")
}
import { useCallback, useEffect, useMemo, useState } from "react"
import MenuForm from "../components/MenuForm"
import { menuApi } from "../api/menuApi"
import { getAuthToken } from "../integration/menuBridge"
import { formatPrice } from "../utils/formatPrice"
import { normalize } from "../utils/normalize"
import { categoryLabel } from "../utils/labels"
import "../styles/menu.css"

// Trang này nên được bọc bằng ProtectedRoute (role manager) của TV1 trong App.jsx
export default function AdminMenuPage() {
  const token = getAuthToken()
  const [items, setItems] = useState([])
  const [query, setQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState(null)       // { type: "ok" | "error", text }
  const [editing, setEditing] = useState(undefined) // undefined: đóng form | null: thêm mới | object: sửa
  const [saving, setSaving] = useState(false)
  const [serverErrors, setServerErrors] = useState([])

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      setItems(await menuApi.listForManager(token))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => { load() }, [load])

  const filtered = useMemo(() => {
    const q = normalize(query.trim())
    return q ? items.filter(i => normalize(i.name).includes(q)) : items
  }, [items, query])

  const ok = text => setNotice({ type: "ok", text })
  const fail = text => setNotice({ type: "error", text })

  async function handleSubmit(payload) {
    setSaving(true)
    setServerErrors([])
    try {
      if (editing) {
        await menuApi.update(editing._id, payload, token)
        ok("Đã cập nhật món")
      } else {
        await menuApi.create(payload, token)
        ok("Đã thêm món mới")
      }
      setEditing(undefined)
      await load()
    } catch (err) {
      setServerErrors(err.errors?.length ? err.errors : [err.message])
    } finally {
      setSaving(false)
    }
  }

  async function toggle(item, field) {
    try {
      await menuApi.update(item._id, { [field]: !item[field] }, token)
      await load()
    } catch (err) {
      fail(err.message)
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`Xóa món "${item.name}"? Hành động này không thể hoàn tác.`)) return
    try {
      await menuApi.remove(item._id, token)
      ok(`Đã xóa món "${item.name}"`)
      await load()
    } catch (err) {
      if (err.status === 409) {
        fail(`${err.message} Bấm nút "Ẩn" ở dòng món này để khách không còn thấy.`)
      } else {
        fail(err.message)
      }
    }
  }

  return (
    <main className="menu-page admin">
      <header className="menu-page__head">
        <h1>Quản lý thực đơn</h1>
      </header>

      <div className="admin__bar">
        <input
          type="search" className="menu-search" placeholder="Tìm món theo tên..."
          value={query} onChange={e => setQuery(e.target.value)} aria-label="Tìm món"
        />
        <button type="button" className="btn btn--primary"
                onClick={() => { setServerErrors([]); setEditing(null) }}>
          + Thêm món
        </button>
      </div>

      {notice && (
        <p className={`notice notice--${notice.type}`} role="status">
          {notice.text}
          <button type="button" className="notice__x" onClick={() => setNotice(null)} aria-label="Đóng">×</button>
        </p>
      )}

      {editing !== undefined && (
        <div className="modal" role="dialog" aria-modal="true">
          <div className="modal__box">
            <MenuForm
              key={editing?._id ?? "new"}
              item={editing}
              saving={saving}
              serverErrors={serverErrors}
              onSubmit={handleSubmit}
              onCancel={() => setEditing(undefined)}
            />
          </div>
        </div>
      )}

      {loading && <p className="state">Đang tải...</p>}
      {error && <p className="state state--error" role="alert">{error}</p>}
      {!loading && !error && filtered.length === 0 && <p className="state">Không có món nào.</p>}

      {!loading && !error && filtered.length > 0 && (
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Ảnh</th><th>Tên món</th><th>Danh mục</th><th>Giá</th><th>Trạng thái</th><th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => (
                <tr key={item._id} className={!item.visible ? "row--hidden" : ""}>
                  <td><img src={item.imageUrl} alt="" className="thumb" /></td>
                  <td>{item.name}</td>
                  <td>{categoryLabel(item.category)}</td>
                  <td>{formatPrice(item.price)}</td>
                  <td>
                    {!item.visible && <span className="badge badge--hidden">Đang ẩn</span>}{" "}
                    {!item.available && <span className="badge badge--soldout badge--inline">Hết món</span>}
                    {item.visible && item.available && <span className="badge badge--ok">Đang bán</span>}
                  </td>
                  <td className="actions">
                    <button type="button" className="btn btn--sm" onClick={() => { setServerErrors([]); setEditing(item) }}>Sửa</button>
                    <button type="button" className="btn btn--sm" onClick={() => toggle(item, "visible")}>
                      {item.visible ? "Ẩn" : "Hiện"}
                    </button>
                    <button type="button" className="btn btn--sm" onClick={() => toggle(item, "available")}>
                      {item.available ? "Báo hết" : "Còn món"}
                    </button>
                    <button type="button" className="btn btn--sm btn--danger" onClick={() => handleDelete(item)}>Xóa</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}

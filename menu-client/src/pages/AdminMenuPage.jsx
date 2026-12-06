import { useCallback, useEffect, useMemo, useState } from "react"
import AdminLayout from "../components/AdminLayout"
import MenuForm from "../components/MenuForm"
import { menuApi } from "../api/menuApi"
import { formatPrice } from "../utils/formatPrice"
import { normalize } from "../utils/normalize"
import { categoryLabel } from "../utils/labels"
import "../styles/menu.css"

export default function AdminMenuPage() {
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
      setItems(await menuApi.listForManager())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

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
        await menuApi.update(editing._id, payload)
        ok("Đã cập nhật món")
      } else {
        await menuApi.create(payload)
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
      await menuApi.update(item._id, { [field]: !item[field] })
      await load()
    } catch (err) {
      fail(err.message)
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`Xóa món "${item.name}"? Hành động này không thể hoàn tác.`)) return
    try {
      await menuApi.remove(item._id)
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
    <AdminLayout title="Quản lý thực đơn" description="Cập nhật món ăn, giá bán và tình trạng phục vụ trong cùng một nơi.">
      <div className="admin-menu">

      <div className="admin__bar">
        <label className="admin-search">Tìm món ăn
        <input
          type="search" className="menu-search" placeholder="Tìm món theo tên..."
          value={query} onChange={e => setQuery(e.target.value)} aria-label="Tìm món"
        /></label>
        <div className="admin__bar-actions">
        <button type="button" className="btn" onClick={load} disabled={loading}>Tải lại</button>
        <button type="button" className="btn btn--primary"
                onClick={() => { setServerErrors([]); setEditing(null) }}>
          + Thêm món
        </button>
        </div>
      </div>

      {notice && (
        <p className={`notice notice--${notice.type}`} role="status">
          {notice.text}
          <button type="button" className="notice__x" onClick={() => setNotice(null)} aria-label="Đóng">×</button>
        </p>
      )}

      {editing !== undefined && (
        <div className="modal" role="dialog" aria-modal="true" aria-label={editing ? "Sửa món ăn" : "Thêm món mới"}>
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

      {!loading && !error && <p className="admin-results" role="status">Hiển thị {filtered.length} / {items.length} món · Vuốt ngang bảng trên màn hình nhỏ để xem thao tác.</p>}
      {loading && <p className="state" role="status">Đang tải thực đơn…</p>}
      {error && <p className="state state--error" role="alert">{error}</p>}
      {!loading && !error && filtered.length === 0 && <p className="state">Không có món nào.</p>}

      {!loading && !error && filtered.length > 0 && (
        <div className="table-wrap" role="region" aria-label="Danh sách món ăn và thao tác" tabIndex={0}>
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
                  <td className="admin-price">{formatPrice(item.price)}</td>
                  <td>
                    {!item.visible && <span className="badge badge--hidden">Đang ẩn</span>}{" "}
                    {!item.available && <span className="badge badge--soldout badge--inline">Hết món</span>}
                    {item.visible && item.available && <span className="badge badge--ok">Đang bán</span>}
                  </td>
                  <td className="actions"><div className="admin-actions" role="group" aria-label={`Thao tác với món ${item.name}`}>
                    <button type="button" className="btn btn--sm" onClick={() => { setServerErrors([]); setEditing(item) }}>Sửa</button>
                    <button type="button" className="btn btn--sm" onClick={() => toggle(item, "visible")}>
                      {item.visible ? "Ẩn" : "Hiện"}
                    </button>
                    <button type="button" className="btn btn--sm" onClick={() => toggle(item, "available")}>
                      {item.available ? "Báo hết" : "Còn món"}
                    </button>
                    <button type="button" className="btn btn--sm btn--danger" onClick={() => handleDelete(item)}>Xóa</button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </div>
    </AdminLayout>
  )
}


import { useState } from "react"
import { CATEGORY_LABELS, REGION_LABELS } from "../utils/labels"

const EMPTY = {
  name: "", price: "", imageUrl: "", description: "", ingredients: "", allergens: "",
  portion: "", category: "main", region: "", available: true, visible: true
}

const toText = arr => (Array.isArray(arr) ? arr.join(", ") : "")
const toArray = text => text.split(",").map(s => s.trim()).filter(Boolean)

function fromItem(item) {
  if (!item) return EMPTY
  return {
    name: item.name ?? "", price: String(item.price ?? ""), imageUrl: item.imageUrl ?? "",
    description: item.description ?? "", ingredients: toText(item.ingredients),
    allergens: toText(item.allergens), portion: item.portion ?? "",
    category: item.category ?? "main", region: item.region ?? "",
    available: item.available ?? true, visible: item.visible ?? true
  }
}

// Form dùng chung cho Thêm và Sửa. item=null → thêm mới.
export default function MenuForm({ item, onSubmit, onCancel, saving, serverErrors }) {
  const [form, setForm] = useState(() => fromItem(item))
  const [errors, setErrors] = useState([])

  const set = (field, value) => setForm(f => ({ ...f, [field]: value }))

  function handleSubmit(e) {
    e.preventDefault()
    const problems = []
    const price = Number(form.price)
    if (!form.name.trim()) problems.push("Vui lòng nhập tên món")
    if (form.price === "" || !Number.isInteger(price) || price < 0)
      problems.push("Giá phải là số nguyên không âm (VND)")
    if (!form.imageUrl.trim()) problems.push("Vui lòng nhập đường dẫn ảnh")
    if (!form.description.trim()) problems.push("Vui lòng nhập mô tả")
    if (!form.category) problems.push("Vui lòng chọn danh mục")
    setErrors(problems)
    if (problems.length) return

    const payload = {
      name: form.name.trim(),
      price,                                   // gửi dạng số, không phải chuỗi
      imageUrl: form.imageUrl.trim(),
      description: form.description.trim(),
      ingredients: toArray(form.ingredients),
      allergens: toArray(form.allergens),
      portion: form.portion.trim(),
      category: form.category,
      available: form.available,
      visible: form.visible
    }
    if (form.region) payload.region = form.region   // không gửi chuỗi rỗng (sẽ sai enum)
    onSubmit(payload)
  }

  const shown = [...errors, ...(serverErrors ?? [])]

  return (
    <form className="menu-form" onSubmit={handleSubmit} noValidate>
      <h2>{item ? "Sửa món" : "Thêm món mới"}</h2>

      {shown.length > 0 && (
        <ul className="form-errors" role="alert">
          {shown.map((m, i) => <li key={i}>{m}</li>)}
        </ul>
      )}

      <label>Tên món *
        <input value={form.name} onChange={e => set("name", e.target.value)} />
      </label>

      <div className="form-row">
        <label>Giá (VND) *
          <input type="number" min="0" step="1000" value={form.price}
                 onChange={e => set("price", e.target.value)} />
        </label>
        <label>Khẩu phần
          <input value={form.portion} placeholder="VD: 1 tô"
                 onChange={e => set("portion", e.target.value)} />
        </label>
      </div>

      <label>Đường dẫn ảnh *
        <input value={form.imageUrl} placeholder="/images/menu/ten-mon.jpg"
               onChange={e => set("imageUrl", e.target.value)} />
      </label>

      <label>Mô tả *
        <textarea rows="3" value={form.description}
                  onChange={e => set("description", e.target.value)} />
      </label>

      <label>Thành phần (cách nhau bằng dấu phẩy)
        <input value={form.ingredients} onChange={e => set("ingredients", e.target.value)} />
      </label>

      <label>Thông tin dị ứng (cách nhau bằng dấu phẩy)
        <input value={form.allergens} onChange={e => set("allergens", e.target.value)} />
      </label>

      <div className="form-row">
        <label>Danh mục *
          <select value={form.category} onChange={e => set("category", e.target.value)}>
            {Object.entries(CATEGORY_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            {!(form.category in CATEGORY_LABELS) && <option value={form.category}>{form.category}</option>}
          </select>
        </label>
        <label>Vùng miền
          <select value={form.region} onChange={e => set("region", e.target.value)}>
            <option value="">— Không chọn —</option>
            {Object.entries(REGION_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>

      <div className="form-row form-checks">
        <label className="check">
          <input type="checkbox" checked={form.available}
                 onChange={e => set("available", e.target.checked)} /> Còn món
        </label>
        <label className="check">
          <input type="checkbox" checked={form.visible}
                 onChange={e => set("visible", e.target.checked)} /> Hiển thị cho khách
        </label>
      </div>

      <div className="form-actions">
        <button type="button" className="btn" onClick={onCancel} disabled={saving}>Hủy</button>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? "Đang lưu..." : item ? "Lưu thay đổi" : "Thêm món"}
        </button>
      </div>
    </form>
  )
}

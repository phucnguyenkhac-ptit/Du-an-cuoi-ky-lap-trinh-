import { useEffect, useMemo, useState } from "react"
import MenuCard from "../components/MenuCard"
import { menuApi } from "../api/menuApi"
import { normalize } from "../utils/normalize"
import { CATEGORY_LABELS, REGION_LABELS, categoryLabel } from "../utils/labels"
import { REGION_ORDER, groupByRegion } from "../utils/groupByRegion"
import { addToCart } from "../integration/menuBridge"
import "../styles/menu.css"
import "../styles/menu-region.css"

const CATEGORY_ORDER = Object.keys(CATEGORY_LABELS)   // khai vị, món chính, tráng miệng, đồ uống

// Phần hiển thị danh sách món: chia khối theo miền, hoặc một lưới phẳng
export function MenuResults({ filtered, groups, grouped, onAdd }) {
  if (grouped) {
    return groups.map(g => (
      <section key={g.region} className="menu-region">
        <h2 className="menu-region__title">
          {g.label} <span>{g.items.length} món</span>
        </h2>
        <div className="menu-grid">
          {g.items.map(item => <MenuCard key={item._id} item={item} onAdd={onAdd} />)}
        </div>
      </section>
    ))
  }
  return (
    <div className="menu-grid">
      {filtered.map(item => <MenuCard key={item._id} item={item} onAdd={onAdd} />)}
    </div>
  )
}

export default function MenuPage() {
  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [category, setCategory] = useState("")
  const [region, setRegion] = useState("")
  const [query, setQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [toast, setToast] = useState("")

  // Gọi API mỗi khi đổi danh mục: GET /menu-items?category=...
  useEffect(() => {
    let ignore = false
    setLoading(true)
    setError("")
    menuApi.list(category)
      .then(data => {
        if (ignore) return
        setItems(data)
        if (!category) {
          // lấy danh sách danh mục từ lần tải đầy đủ, xếp theo thứ tự quy định
          const found = [...new Set(data.map(i => i.category))]
          setCategories([
            ...CATEGORY_ORDER.filter(c => found.includes(c)),
            ...found.filter(c => !CATEGORY_ORDER.includes(c))
          ])
        }
      })
      .catch(err => !ignore && setError(err.message))
      .finally(() => !ignore && setLoading(false))
    return () => { ignore = true }
  }, [category])

  function chooseCategory(c) {
    setCategory(c)
    if (c === "drink") setRegion("")   // đồ uống không thuộc miền nào
  }

  // Lọc theo miền và tìm tên ở phía React, trên tập dữ liệu nhỏ
  const filtered = useMemo(() => {
    const q = normalize(query.trim())
    return items.filter(i => (!region || i.region === region) && (!q || normalize(i.name).includes(q)))
  }, [items, query, region])

  const regionCounts = useMemo(() => {
    const counts = {}
    for (const r of REGION_ORDER) counts[r] = items.filter(i => i.region === r).length
    return counts
  }, [items])

  const showRegionFilter = category !== "drink"
  // Chọn một danh mục (không phải đồ uống) mà chưa chọn miền → chia khối Bắc, Trung, Nam
  const grouped = category !== "" && category !== "drink" && region === ""
  const groups = useMemo(() => (grouped ? groupByRegion(filtered) : []), [grouped, filtered])

  function handleAdd(item) {
    addToCart(item)
    setToast(`Đã thêm "${item.name}" vào giỏ`)
    setTimeout(() => setToast(""), 2000)
  }

  return (
    <main className="menu-page">
      <header className="menu-page__head">
        <h1>Thực đơn</h1>
        <p>Hương vị Việt chính gốc từ Phố Cổ Hà Nội</p>
      </header>

      <div className="menu-toolbar">
        <input
          type="search"
          className="menu-search"
          placeholder="Tìm món theo tên..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          aria-label="Tìm món"
        />
        <div className="chips" role="group" aria-label="Lọc theo danh mục">
          <button type="button" className={`chip${category === "" ? " chip--on" : ""}`}
                  onClick={() => chooseCategory("")}>Tất cả</button>
          {categories.map(c => (
            <button key={c} type="button" className={`chip${category === c ? " chip--on" : ""}`}
                    onClick={() => chooseCategory(c)}>{categoryLabel(c)}</button>
          ))}
        </div>
      </div>

      {showRegionFilter && (
        <div className="chips chips--region" role="group" aria-label="Lọc theo miền">
          <span className="chips__label">Miền:</span>
          <button type="button" className={`chip${region === "" ? " chip--on" : ""}`}
                  onClick={() => setRegion("")}>Tất cả</button>
          {REGION_ORDER.map(r => (
            <button key={r} type="button" className={`chip${region === r ? " chip--on" : ""}`}
                    onClick={() => setRegion(r)}>
              {REGION_LABELS[r]}<span className="chip__count">({regionCounts[r]})</span>
            </button>
          ))}
        </div>
      )}

      {loading && <p className="state">Đang tải thực đơn...</p>}
      {error && <p className="state state--error" role="alert">{error}</p>}
      {!loading && !error && filtered.length === 0 && (
        <p className="state">Không tìm thấy món phù hợp.</p>
      )}

      {!loading && !error && filtered.length > 0 && (
        <MenuResults filtered={filtered} groups={groups} grouped={grouped} onAdd={handleAdd} />
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  )
}

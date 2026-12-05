import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { menuApi } from "../api/menuApi"
import { formatPrice } from "../utils/formatPrice"
import { categoryLabel, regionLabel } from "../utils/labels"
import { addToCart } from "../integration/menuBridge"
import "../styles/menu.css"

export default function MenuDetailPage() {
  const { id } = useParams()
  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)   // { status, message }
  const [added, setAdded] = useState(false)

  useEffect(() => {
    let ignore = false
    setLoading(true)
    setError(null)
    menuApi.get(id)
      .then(data => !ignore && setItem(data))
      .catch(err => !ignore && setError({ status: err.status, message: err.message }))
      .finally(() => !ignore && setLoading(false))
    return () => { ignore = true }
  }, [id])

  if (loading) return <main className="menu-page"><p className="state">Đang tải...</p></main>

  if (error) {
    const notFound = error.status === 404 || error.status === 400
    return (
      <main className="menu-page">
        <p className="state state--error" role="alert">
          {notFound ? "Món không tồn tại hoặc đã ngừng phục vụ." : error.message}
        </p>
        <p className="state"><Link to="/thuc-don">← Quay lại thực đơn</Link></p>
      </main>
    )
  }

  const soldOut = !item.available
  const hasIngredients = item.ingredients?.length > 0
  const hasAllergens = item.allergens?.length > 0

  return (
    <main className="menu-page">
      <p><Link to="/thuc-don">← Quay lại thực đơn</Link></p>
      <article className="detail">
        <img className="detail__img" src={item.imageUrl} alt={item.name} />
        <div className="detail__info">
          <h1>{item.name}</h1>
          <p className="detail__meta">
            {categoryLabel(item.category)}{regionLabel(item.region) && ` · ${regionLabel(item.region)}`}
          </p>
          <p className="detail__price">{formatPrice(item.price)}</p>
          {soldOut && <span className="badge badge--soldout badge--inline">Hết món</span>}

          <p>{item.description}</p>

          {item.portion && <p><strong>Khẩu phần:</strong> {item.portion}</p>}

          {hasIngredients && (
            <section>
              <h2>Thành phần</h2>
              <ul className="tags">{item.ingredients.map(x => <li key={x}>{x}</li>)}</ul>
            </section>
          )}

          {hasAllergens && (
            <section className="allergen">
              <h2>Thông tin dị ứng</h2>
              <p>Chứa: {item.allergens.join(", ")}</p>
            </section>
          )}

          <button
            type="button"
            className="btn btn--primary"
            disabled={soldOut}
            onClick={() => { addToCart(item); setAdded(true); setTimeout(() => setAdded(false), 2000) }}
          >
            {soldOut ? "Tạm hết" : added ? "Đã thêm ✓" : "Thêm vào giỏ"}
          </button>
        </div>
      </article>
    </main>
  )
}

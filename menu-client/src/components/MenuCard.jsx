import { Link } from "react-router-dom"
import { formatPrice } from "../utils/formatPrice"

export default function MenuCard({ item, onAdd }) {
  const soldOut = !item.available
  return (
    <article className={`menu-card${soldOut ? " menu-card--soldout" : ""}`}>
      <Link to={`/thuc-don/${item._id}`} className="menu-card__img">
        <img src={item.imageUrl} alt={item.name} loading="lazy" />
        {soldOut && <span className="badge badge--soldout">Hết món</span>}
      </Link>
      <div className="menu-card__body">
        <h3 className="menu-card__name">
          <Link to={`/thuc-don/${item._id}`}>{item.name}</Link>
        </h3>
        <p className="menu-card__price">{formatPrice(item.price)}</p>
        <button
          type="button"
          className="btn btn--primary"
          disabled={soldOut}
          onClick={() => onAdd(item)}
        >
          {soldOut ? "Tạm hết" : "Thêm vào giỏ"}
        </button>
      </div>
    </article>
  )
}

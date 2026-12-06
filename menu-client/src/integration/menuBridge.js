import { useCart } from "../store/cartStore.js"

export function addToCart(item) {
  useCart.getState().addItem({ menuItemId: item._id, name: item.name, price: item.price })
}

const formatter = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" })
export const formatPrice = price => formatter.format(price)

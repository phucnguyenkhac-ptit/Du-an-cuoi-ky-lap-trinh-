const REGIONS = ["north", "central", "south"]
const ALLOWED = [
  "name", "price", "imageUrl", "description", "ingredients", "allergens",
  "portion", "category", "region", "available", "visible"
]

const isText = v => typeof v === "string" && v.trim() !== ""
const isStrArr = v => Array.isArray(v) && v.every(s => typeof s === "string")

// Danh sách trắng: chỉ giữ trường được phép, loại _id, createdAt, trường lạ...
export function pickAllowed(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return {}
  return Object.fromEntries(
    ALLOWED.filter(k => body[k] !== undefined).map(k => [k, body[k]])
  )
}

// Kiểm tra KIỂU dữ liệu trước khi gọi DB. partial=true dùng cho PATCH (chỉ kiểm tra trường có gửi).
export function validateMenuInput(input, { partial = false } = {}) {
  const errors = []

  const need = (field, ok, msg) => {
    if (partial && input[field] === undefined) return
    if (!ok(input[field])) errors.push(msg)
  }

  need("name", isText, "name phải là chuỗi không rỗng")
  need("price", v => Number.isSafeInteger(v) && v >= 0, "price phải là số nguyên >= 0 (VND)")
  need("imageUrl", isText, "imageUrl phải là chuỗi không rỗng")
  need("description", isText, "description phải là chuỗi không rỗng")
  need("category", isText, "category phải là chuỗi không rỗng")

  if (input.ingredients !== undefined && !isStrArr(input.ingredients))
    errors.push("ingredients phải là mảng chuỗi")
  if (input.allergens !== undefined && !isStrArr(input.allergens))
    errors.push("allergens phải là mảng chuỗi")
  if (input.portion !== undefined && typeof input.portion !== "string")
    errors.push("portion phải là chuỗi")
  if (input.region !== undefined && !REGIONS.includes(input.region))
    errors.push("region phải là north, central hoặc south")
  for (const f of ["available", "visible"]) {
    if (input[f] !== undefined && typeof input[f] !== "boolean")
      errors.push(`${f} phải là true hoặc false`)
  }
  return errors
}

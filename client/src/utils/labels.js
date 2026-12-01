// Nhãn hiển thị. Đồng bộ danh sách category với nhóm (TV4 lọc theo trường này).
export const CATEGORY_LABELS = {
  appetizer: "Khai vị",
  main: "Món chính",
  dessert: "Tráng miệng",
  drink: "Đồ uống"
}
export const REGION_LABELS = { north: "Miền Bắc", central: "Miền Trung", south: "Miền Nam" }

export const categoryLabel = c => CATEGORY_LABELS[c] ?? c
export const regionLabel = r => REGION_LABELS[r] ?? ""

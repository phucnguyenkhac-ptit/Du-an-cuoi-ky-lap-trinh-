import { REGION_LABELS } from "./labels"

export const REGION_ORDER = ["north", "central", "south"]

// Chia danh sách món thành các nhóm theo miền (Bắc, Trung, Nam), bỏ nhóm rỗng.
// Món không có miền (nếu có) được gom vào nhóm "Khác" ở cuối.
export function groupByRegion(items) {
  const groups = REGION_ORDER
    .map(r => ({ region: r, label: REGION_LABELS[r], items: items.filter(i => i.region === r) }))
    .filter(g => g.items.length > 0)
  const rest = items.filter(i => !REGION_ORDER.includes(i.region))
  if (rest.length) groups.push({ region: "other", label: "Khác", items: rest })
  return groups
}

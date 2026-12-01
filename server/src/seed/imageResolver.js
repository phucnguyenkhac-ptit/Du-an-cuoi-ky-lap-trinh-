import { existsSync } from "node:fs"
import { fileURLToPath } from "node:url"

// Thư mục ảnh món ăn của frontend: client/public/images/menu/
const IMAGE_DIR = fileURLToPath(new URL("../../../client/public/images/menu/", import.meta.url))
const EXTENSIONS = ["jpg", "jpeg", "png", "webp"]

export const PLACEHOLDER = "/images/menu/placeholder.svg"
export const REGION_SUFFIX = { north: "bac", central: "trung", south: "nam" }

// "Nộm hoa chuối tôm tươi" → "nom-hoa-chuoi-tom-tuoi"
export function slugify(text) {
  return text
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d").replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

// Tìm file ảnh theo tên món. Thứ tự ưu tiên:
//   1) <slug>-<bac|trung|nam>.<đuôi>   (dùng khi cùng tên món ở nhiều miền, vd banh-khot-trung.jpg)
//   2) <slug>.<đuôi>                   (vd nom-hoa-chuoi-tom-tuoi.jpg)
// Không thấy file nào thì dùng ảnh dự phòng.
export function resolveImage(name, region) {
  const slug = slugify(name)
  const bases = region && REGION_SUFFIX[region] ? [`${slug}-${REGION_SUFFIX[region]}`, slug] : [slug]
  for (const base of bases) {
    for (const ext of EXTENSIONS) {
      if (existsSync(`${IMAGE_DIR}${base}.${ext}`)) return `/images/menu/${base}.${ext}`
    }
  }
  return PLACEHOLDER
}

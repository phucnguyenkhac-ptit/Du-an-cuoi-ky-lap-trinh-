// Liệt kê món nào đã có ảnh, món nào còn thiếu và tên file cần đặt.
//   node src/seed/listImages.js           → tất cả món
//   node src/seed/listImages.js --thieu   → chỉ món còn thiếu ảnh
import { menuItems } from "./menuData.js"
import { PLACEHOLDER, REGION_SUFFIX, slugify } from "./imageResolver.js"

const REGION_LABEL = { north: "Miền Bắc", central: "Miền Trung", south: "Miền Nam" }
const onlyMissing = process.argv.includes("--thieu")

const nameCount = {}
for (const it of menuItems) nameCount[it.name] = (nameCount[it.name] || 0) + 1

let have = 0
for (const it of menuItems) {
  const ok = it.imageUrl !== PLACEHOLDER
  if (ok) have++
  const slug = slugify(it.name)
  const needSuffix = nameCount[it.name] > 1 && it.region
  const wanted = `${needSuffix ? `${slug}-${REGION_SUFFIX[it.region]}` : slug}.jpg`
  const label = it.region ? `${it.name} (${REGION_LABEL[it.region]})` : it.name
  if (ok) {
    if (!onlyMissing) console.log(`✓ ${label}  →  ${it.imageUrl.split("/").pop()}`)
  } else {
    console.log(`✗ ${label}  →  đặt ảnh tên: ${wanted}`)
  }
}
console.log(`\nĐã có ảnh: ${have}/${menuItems.length} món`)

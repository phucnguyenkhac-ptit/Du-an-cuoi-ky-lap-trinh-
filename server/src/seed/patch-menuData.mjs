// Chạy MỘT LẦN để menuData.js tự tìm ảnh theo tên món: node src/seed/patch-menuData.mjs
import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const file = fileURLToPath(new URL("./menuData.js", import.meta.url))
let s = readFileSync(file, "utf8")

if (s.includes("resolveImage")) {
  console.log("menuData.js đã được sửa trước đó, không làm gì thêm.")
  process.exit(0)
}

const block = /(\/\/ Đặt true SAU KHI[^\n]*\n)?const USE_PHOTOS = false\s*\n+const PLACEHOLDER = [^\n]*\nconst photo = [^\n]*\n/
const line = /imageUrl: extra\.image \? photo\(extra\.image\) : PLACEHOLDER,/

if (!block.test(s) || !line.test(s)) {
  console.error("Không nhận ra cấu trúc menuData.js. Hãy báo lại để được hướng dẫn sửa tay.")
  process.exit(1)
}

s = s.replace(block,
  "// Ảnh món được tự tìm trong client/public/images/menu/ theo tên món (xem imageResolver.js).\n" +
  "// Chưa có file ảnh thì dùng ảnh dự phòng placeholder.svg.\n" +
  "import { resolveImage } from \"./imageResolver.js\"\n")
s = s.replace(line, "imageUrl: resolveImage(name, region),")
writeFileSync(file, s)
console.log("Đã sửa menuData.js: ảnh sẽ tự gắn theo tên món.")

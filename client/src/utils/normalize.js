// Bỏ dấu tiếng Việt và chữ hoa: "Phở" → "pho". Dùng cho ô tìm kiếm.
export const normalize = (s = "") =>
  String(s)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()

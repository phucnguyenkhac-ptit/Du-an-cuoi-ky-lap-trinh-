// Quy tắc đề xuất — cần chốt với nhóm trước khi sửa nguyên mẫu.
module.exports = {
  TZ: '+07:00',            // giờ Việt Nam
  OPEN_HOUR: 10,
  CLOSE_HOUR: 22,
  SLOT_MIN: 30,            // độ dài 1 khung giờ / 1 slot lock
  MAX_GUESTS: 20,
  ACTIVE: ['pending', 'confirmed', 'seated'],
  // Thời lượng giữ bàn theo số khách (mặc định 120 phút)
  durationMin: (guests) => 120,
  // Phải hủy trước giờ đến bao nhiêu phút (nhóm đông phải hủy sớm hơn)
  cancelBeforeMin: (guests) => (guests >= 8 ? 24 * 60 : 120),
};

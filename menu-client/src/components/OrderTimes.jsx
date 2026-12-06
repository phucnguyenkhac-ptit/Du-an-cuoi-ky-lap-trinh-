import { formatOrderTime } from "../utils/pickupTime.js"

const milestones = [
  ["createdAt", "Tạo giỏ nháp"],
  ["submittedAt", "Gửi đơn đặt hàng"],
  ["pickupAt", "Hẹn nhận món"],
  ["preparingAt", "Bắt đầu chuẩn bị"],
  ["readyAt", "Sẵn sàng nhận"],
  ["completedAt", "Hoàn tất"],
  ["canceledAt", "Hủy đơn"],
  ["updatedAt", "Cập nhật gần nhất"]
]

export default function OrderTimes({ order }) {
  return (
    <div className="pk-order-times">
      <p>Đặt lúc <strong>{formatOrderTime(order.submittedAt)}</strong></p>
      <p>Hẹn nhận <strong>{formatOrderTime(order.pickupAt)}</strong></p>
      <details>
        <summary>Chi tiết thời gian (giờ Việt Nam)</summary>
        <dl>
          {milestones.map(([field, label]) => (
            <div key={field}><dt>{label}</dt><dd>{formatOrderTime(order[field])}</dd></div>
          ))}
        </dl>
      </details>
    </div>
  )
}

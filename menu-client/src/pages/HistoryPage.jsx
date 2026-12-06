import SiteLayout from "../components/SiteLayout.jsx"
import PickupHistory from "../components/PickupHistory.jsx"

// Trang /lich-su. Hiện có phần đơn pickup của TV4;
// lịch sử đặt bàn của bạn khác có thể đặt thêm một <section> ngay bên dưới.
export default function HistoryPage() {
  return (
    <SiteLayout title="Lịch sử">
      <PickupHistory />
    </SiteLayout>
  )
}
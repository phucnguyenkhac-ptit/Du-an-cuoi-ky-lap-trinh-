const Reservation = require("../models/Reservation.cjs");
const { getMailConfig, sendMail, RESTAURANT_EMAIL } = require("../services/mailer.cjs");

const minute = 60_000;
const localTime = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short"
});

async function deliverDueMail() {
  // A future due date acts as a lease. Another server can recover it after a crash.
  const leaseUntil = new Date(Date.now() + 2 * minute);
  const reservation = await Reservation.findOneAndUpdate(
    { ownerMailDueAt: { $lte: new Date() } },
    { $set: { ownerMailDueAt: leaseUntil }, $inc: { ownerMailAttempts: 1 } },
    { new: true, sort: { ownerMailDueAt: 1 }, timestamps: false }
  ).lean();
  if (!reservation) return false;

  const claim = { _id: reservation._id, ownerMailDueAt: leaseUntil };
  const subject = `Vị Quê – Yêu cầu đặt bàn #${reservation._id}`;
  const text = [
    `Mã phiếu: ${reservation._id}`,
    `Thời điểm gửi: ${localTime.format(reservation.createdAt)} (giờ Việt Nam)`,
    `Ngày giờ đến: ${localTime.format(reservation.startAt)} (giờ Việt Nam)`,
    `Số khách: ${reservation.guests}`,
    `Họ tên: ${reservation.name}`,
    `Số điện thoại: ${reservation.phone}`,
    `Email khách: ${reservation.email}`,
    `Yêu cầu đặc biệt: ${reservation.requests || "Không có"}`,
    "",
    "Đây là thông báo tiếp nhận phiếu. Bàn chỉ được giữ khi quản lý xác nhận trên hệ thống."
  ].join("\n");

  try {
    await sendMail(getMailConfig(), RESTAURANT_EMAIL, subject, text, {
      replyTo: { name: reservation.name, email: reservation.email }
    });
  } catch (error) {
    const reason = /^(BREVO_HTTP_\d{3}|MAIL_NOT_CONFIGURED)$/.test(error.message) ? error.message : "SEND_UNCONFIRMED";
    console.error(`Lỗi gửi thư đặt bàn ${reservation._id}: ${reason}`);
    const delay = Math.min(60, 2 ** Math.min(reservation.ownerMailAttempts - 1, 6)) * minute;
    await Reservation.updateOne(claim, { $set: { ownerMailDueAt: new Date(Date.now() + delay) } }, { timestamps: false });
    return true;
  }
  await Reservation.updateOne(claim, {
    $set: { ownerMailAcceptedAt: new Date() }, $unset: { ownerMailDueAt: 1 }
  }, { timestamps: false });
  return true;
}

let running = false;
async function processRequestMail() {
  if (running) return;
  running = true;
  try {
    while (await deliverDueMail()) { /* Continue with the next due request. */ }
  } catch (error) {
    console.error("Chưa cập nhật được hàng đợi thư đặt bàn:", error.name);
  } finally {
    running = false;
  }
}

function startRequestMail() {
  void processRequestMail();
  setInterval(processRequestMail, 30_000).unref();
}

module.exports = { processRequestMail, startRequestMail };

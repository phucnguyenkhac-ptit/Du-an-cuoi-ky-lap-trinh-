const express = require("express");
const { getMailConfig, sendMail, RESTAURANT_EMAIL } = require("../services/mailer.cjs");
const { allow } = require("../services/requestLimit.cjs");

const singleLine = (value, maximum) => typeof value === "string" && value.trim().length > 0 &&
  value.trim().length <= maximum && !/[\u0000-\u001f\u007f]/.test(value);

function createContactRouter() {
  const router = express.Router();
  router.use((req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
  router.use(express.json({ limit: "32kb" }));
  router.post("/", async (req, res) => {
    const { name, email, subject, message = "" } = req.body ?? {};
    if (!singleLine(name, 100)) return res.status(400).json({ message: "Họ và tên phải có từ 1 đến 100 ký tự, trên một dòng." });
    if (!singleLine(email, 254) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: "Vui lòng nhập email hợp lệ." });
    }
    if (!singleLine(subject, 150)) return res.status(400).json({ message: "Tiêu đề phải có từ 1 đến 150 ký tự, trên một dòng." });
    if (typeof message !== "string" || message.length > 5000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(message)) {
      return res.status(400).json({ message: "Nội dung tối đa 5.000 ký tự và không chứa ký tự điều khiển không hợp lệ." });
    }
    let config;
    try { config = getMailConfig(); } catch {
      return res.status(503).json({ message: "Dịch vụ gửi thư chưa được cấu hình. Vui lòng liên hệ qua số điện thoại trên trang." });
    }
    const senderEmail = email.trim().toLowerCase();
    if (!(await allow("contact-ip", req.ip || "unknown", 20, 15 * 60000)) ||
        !(await allow("contact-email", senderEmail, 5, 15 * 60000))) {
      res.set("Retry-After", "900");
      return res.status(429).json({ message: "Bạn đã gửi quá nhiều yêu cầu liên hệ. Vui lòng thử lại sau 15 phút." });
    }
    const receivedAt = new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh", dateStyle: "full", timeStyle: "long"
    }).format(new Date());
    const text = [
      "YÊU CẦU LIÊN HỆ TỪ WEBSITE VỊ QUÊ",
      `Thời gian: ${receivedAt} (giờ Việt Nam)`,
      `Họ và tên: ${name.trim()}`,
      `Email khách: ${senderEmail}`,
      `Tiêu đề: ${subject.trim()}`,
      "", "Nội dung:", message.trim() || "(Khách không nhập nội dung bổ sung)",
      "", "Bạn có thể nhấn Trả lời / Reply để phản hồi về địa chỉ email khách đã nhập. Địa chỉ này do người gửi cung cấp, chưa được xác minh."
    ].join("\n");
    try {
      await sendMail(config, RESTAURANT_EMAIL, `Vị Quê — Liên hệ: ${subject.trim()}`, text, {
        replyTo: { email: senderEmail, name: name.trim() }
      });
    } catch (error) {
      const code = /^BREVO_HTTP_\d+$/.test(error.message) ? error.message : "SEND_UNCONFIRMED";
      console.error("Lỗi gửi thư liên hệ:", code);
      return res.status(502).json({ message: "Chưa xác nhận được kết quả gửi tin nhắn. Nội dung của bạn vẫn được giữ trên form. Vui lòng thử lại sau hoặc liên hệ qua số điện thoại trên trang." });
    }
    // Success means the provider accepted the email, not that inbox delivery is guaranteed.
    return res.status(202).json({ message: "Tin nhắn đã được tiếp nhận và chuyển đến dịch vụ gửi email của nhà hàng. Cảm ơn bạn đã liên hệ Vị Quê!" });
  });
  router.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === "entity.too.large") return res.status(413).json({ message: "Dữ liệu gửi lên quá lớn. Nội dung tối đa 5.000 ký tự." });
    if (error.type === "entity.parse.failed") return res.status(400).json({ message: "Dữ liệu JSON không hợp lệ." });
    console.error("Không xử lý được yêu cầu liên hệ.");
    return res.status(500).json({ message: "Chưa xử lý được yêu cầu. Vui lòng thử lại sau." });
  });
  return router;
}

module.exports = { createContactRouter };

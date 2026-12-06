const express = require("express");
const mongoose = require("mongoose");
const argon2 = require("argon2");
const { randomBytes, createHash } = require("node:crypto");
const User = require("../models/User.cjs");

const rateSchema = new mongoose.Schema({
  _id: String,
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, expires: 0 }
}, { collection: "auth_rate_limits", versionKey: false });
const AuthRateLimit = mongoose.model("AuthRateLimit", rateSchema);
const digest = value => createHash("sha256").update(value).digest("hex");
const genericMessage = "Nếu email đã được đăng ký, bạn sẽ nhận được liên kết đặt lại mật khẩu. Vui lòng kiểm tra cả thư rác; chỉ liên kết mới nhất có hiệu lực.";
const invalidMessage = "Liên kết không hợp lệ, đã hết hạn hoặc đã được sử dụng. Vui lòng yêu cầu liên kết mới.";

function mailConfig() {
  const origin = new URL(process.env.APP_URL);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
  if (origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash ||
      (origin.protocol !== "https:" && !(process.env.RENDER !== "true" && local && origin.protocol === "http:"))) {
    throw new Error("INVALID_APP_URL");
  }
  if (!process.env.BREVO_API_KEY || !process.env.MAIL_FROM_EMAIL) throw new Error("MAIL_NOT_CONFIGURED");
  return {
    origin: origin.origin,
    key: process.env.BREVO_API_KEY,
    sender: { email: process.env.MAIL_FROM_EMAIL, name: process.env.MAIL_FROM_NAME || "Vị Quê Restaurant" }
  };
}

async function sendMail(config, email, subject, text) {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": config.key, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ sender: config.sender, to: [{ email }], subject, textContent: text }),
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error(`BREVO_HTTP_${response.status}`);
  // Consume the response without logging links, tokens, or API credentials.
  await response.text();
}

async function allow(scope, value, limit, windowMs) {
  const now = Date.now();
  const bucket = Math.floor(now / windowMs);
  const id = `${scope}:${digest(value)}:${bucket}`;
  let counter;
  try {
    counter = await AuthRateLimit.findOneAndUpdate({ _id: id }, {
      $inc: { count: 1 },
      $setOnInsert: { expiresAt: new Date((bucket + 1) * windowMs) }
    }, { upsert: true, new: true });
  } catch (error) {
    if (error.code !== 11000) throw error;
    counter = await AuthRateLimit.findOneAndUpdate({ _id: id }, { $inc: { count: 1 } }, { new: true });
  }
  return counter && counter.count <= limit;
}

async function issueReset(email, config) {
  const token = randomBytes(32).toString("hex");
  const hash = digest(token);
  const now = new Date();
  const user = await User.findOneAndUpdate({
    email,
    $or: [
      { resetRequestedAt: { $exists: false } },
      { resetRequestedAt: { $lte: new Date(now.getTime() - 60000) } }
    ]
  }, { $set: {
    resetTokenHash: hash,
    resetExpiresAt: new Date(now.getTime() + 15 * 60000),
    resetRequestedAt: now
  } }, { new: true }).select("email");
  if (!user) return;

  // A fragment keeps the bearer token out of server request URLs and access logs.
  const link = `${config.origin}/reset-password.html#token=${token}`;
  try {
    await sendMail(config, user.email, "Vị Quê — Đặt lại mật khẩu",
      `Bạn vừa yêu cầu đặt lại mật khẩu tài khoản Vị Quê.\n\nMở liên kết sau trong vòng 15 phút:\n${link}\n\nLiên kết chỉ dùng một lần. Nếu bạn không yêu cầu, hãy bỏ qua thư này; mật khẩu hiện tại vẫn giữ nguyên. Không chia sẻ liên kết với người khác.`);
  } catch (error) {
    await User.updateOne({ _id: user._id, resetTokenHash: hash }, {
      $unset: { resetTokenHash: "", resetExpiresAt: "" }
    });
    throw error;
  }
}

function createPasswordResetRouter() {
  const router = express.Router();
  router.use((req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
  router.use(express.json({ limit: "4kb" }));

  router.post("/forgot-password", async (req, res) => {
    const email = req.body?.email;
    if (typeof email !== "string" || email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: "Vui lòng nhập email hợp lệ." });
    }
    const normalized = email.trim().toLowerCase();
    let config;
    try { config = mailConfig(); } catch {
      return res.status(503).json({ message: "Dịch vụ gửi thư chưa được cấu hình. Vui lòng thử lại sau." });
    }
    if (!(await allow("forgot-ip", req.ip || "unknown", 20, 15 * 60000))) {
      res.set("Retry-After", "900");
      return res.status(429).json({ message: "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau 15 phút." });
    }
    const allowed = await allow("forgot-email", normalized, 3, 15 * 60000);
    // Respond before the account lookup/mail operation to avoid exposing account existence.
    res.status(202).json({ message: genericMessage });
    if (allowed) void issueReset(normalized, config).catch(error => {
      const code = /^BREVO_HTTP_\d+$/.test(error.message) ? error.message : "REQUEST_FAILED";
      console.error("Không thể gửi thư đặt lại mật khẩu:", code);
    });
  });

  router.post("/reset-password", async (req, res) => {
    if (!(await allow("reset-ip", req.ip || "unknown", 10, 15 * 60000))) {
      res.set("Retry-After", "900");
      return res.status(429).json({ message: "Bạn đã thử quá nhiều lần. Vui lòng thử lại sau 15 phút." });
    }
    const { token, password, confirmPassword } = req.body ?? {};
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
      return res.status(400).json({ message: invalidMessage });
    }
    if (typeof password !== "string" || password.length < 15 || password.length > 128) {
      return res.status(400).json({ message: "Mật khẩu phải có từ 15 đến 128 ký tự." });
    }
    if (confirmPassword !== password) return res.status(400).json({ message: "Mật khẩu nhập lại chưa khớp." });
    const hash = digest(token);
    const exists = await User.exists({ resetTokenHash: hash, resetExpiresAt: { $gt: new Date() } });
    if (!exists) return res.status(400).json({ message: invalidMessage });
    const passwordHash = await argon2.hash(password);
    // Recheck at write time: concurrent submissions and expired/replaced tokens cannot win twice.
    const user = await User.findOneAndUpdate({
      resetTokenHash: hash, resetExpiresAt: { $gt: new Date() }
    }, {
      $set: { passwordHash },
      $inc: { authVersion: 1 },
      $unset: { resetTokenHash: "", resetExpiresAt: "" }
    }, { new: true }).select("email");
    if (!user) return res.status(400).json({ message: invalidMessage });
    res.json({ message: "Đã đổi mật khẩu. Các phiên đăng nhập cũ đã hết hiệu lực. Vui lòng đăng nhập lại." });
    try {
      await sendMail(mailConfig(), user.email, "Vị Quê — Mật khẩu đã được thay đổi",
        "Mật khẩu tài khoản Vị Quê của bạn vừa được thay đổi. Nếu không phải bạn thực hiện, hãy yêu cầu đặt lại mật khẩu ngay và liên hệ bộ phận hỗ trợ của website.");
    } catch { console.error("Chưa gửi được thư thông báo đổi mật khẩu."); }
  });

  router.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === "entity.too.large") return res.status(413).json({ message: "Dữ liệu gửi lên quá lớn." });
    if (error.type === "entity.parse.failed") return res.status(400).json({ message: "Dữ liệu JSON không hợp lệ." });
    console.error("Lỗi xử lý đặt lại mật khẩu.");
    return res.status(500).json({ message: "Chưa xử lý được yêu cầu. Vui lòng thử lại sau." });
  });
  return router;
}

module.exports = { createPasswordResetRouter, AuthRateLimit };

const express = require("express");
const { requireAuth } = require("../src/middleware/auth.js");
const { processRequestMail } = require("../reservations/requestMail.cjs");
const RestaurantTable = require("../models/RestaurantTable.cjs");
const { allow } = require("../services/requestLimit.cjs");
const Reservation = require("../models/Reservation.cjs");
const {
  OPEN_MINUTES, CLOSE_MINUTES, SLOT_MINUTES, DURATION_MINUTES,
  MIN_ADVANCE_MINUTES, MAX_ADVANCE_DAYS, MAX_GUESTS
} = require("../reservations/policy.cjs");

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const VN_OFFSET = 7 * 60 * MINUTE;

function dayStart(date, now) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const midnight = Date.parse(date + "T00:00:00.000+07:00");
  if (!Number.isFinite(midnight)) return null;
  const canonical = new Date(midnight + VN_OFFSET).toISOString().slice(0, 10);
  const today = Math.floor((now + VN_OFFSET) / DAY) * DAY - VN_OFFSET;
  if (canonical !== date || midnight < today || midnight > today + MAX_ADVANCE_DAYS * DAY) return null;
  return midnight;
}

function makeSlots(midnight, guests, tables, bookings, now) {
  const slots = [];
  for (let minute = OPEN_MINUTES; minute + DURATION_MINUTES <= CLOSE_MINUTES; minute += SLOT_MINUTES) {
    const start = midnight + minute * MINUTE;
    const end = start + DURATION_MINUTES * MINUTE;
    const busy = new Set();
    for (const booking of bookings) {
      if (booking.startAt < end && booking.endAt > start) {
        for (const id of booking.tableIds) busy.add(id);
      }
    }
    const free = tables.filter(table => !busy.has(table._id));
    const seats = free.reduce((sum, table) => sum + table.capacity, 0);
    const time = String(Math.floor(minute / 60)).padStart(2, "0") + ":" + String(minute % 60).padStart(2, "0");
    slots.push({
      time, freeTables: free.length,
      available: start >= now + MIN_ADVANCE_MINUTES * MINUTE && seats >= guests
    });
  }
  return slots;
}

async function readSlots(midnight, guests) {
  const [tables, bookings] = await Promise.all([
    RestaurantTable.find({ active: true }).select("_id capacity").lean(),
    Reservation.find({
      status: "confirmed",
      startAt: { $lt: new Date(midnight + CLOSE_MINUTES * MINUTE) },
      endAt: { $gt: new Date(midnight + OPEN_MINUTES * MINUTE) }
    }).select("startAt endAt tableIds").lean()
  ]);
  return makeSlots(midnight, guests, tables, bookings, Date.now());
}

function createReservationRouter() {
  const router = express.Router();
  router.get("/availability", async (req, res) => {
    res.set("Cache-Control", "no-store");
    const { date, guests } = req.query;
    const midnight = dayStart(date, Date.now());
    if (midnight === null) {
      return res.status(400).json({ message: `Chọn ngày trong khoảng từ hôm nay đến ${MAX_ADVANCE_DAYS} ngày tới theo giờ Việt Nam.` });
    }
    if (typeof guests !== "string" || !/^[1-9]\d?$/.test(guests) || Number(guests) > MAX_GUESTS) {
      return res.status(400).json({ message: `Số khách phải là số nguyên từ 1 đến ${MAX_GUESTS}.` });
    }
    try {
      const slots = await readSlots(midnight, Number(guests));
      return res.json({ date, guests: Number(guests), slots });
    } catch (error) {
      console.error("Lỗi đọc lịch bàn:", error.message);
      return res.status(500).json({ message: "Chưa tải được lịch bàn. Vui lòng thử lại." });
    }
  });
  router.post("/", requireAuth, express.json({ limit: "16kb" }), async (req, res) => {
    res.set("Cache-Control", "no-store");
    const { date, time, guests, name, email, phone, requests = "" } = req.body ?? {};
    const midnight = dayStart(date, Date.now());
    if (midnight === null || typeof time !== "string" || !/^([01]\d|2[0-3]):(00|30)$/.test(time)) {
      return res.status(400).json({ message: "Ngày hoặc giờ đến không hợp lệ." });
    }
    if (!Number.isInteger(guests) || guests < 1 || guests > MAX_GUESTS) {
      return res.status(400).json({ message: `Số khách phải là số nguyên từ 1 đến ${MAX_GUESTS}.` });
    }
    if (![name, email, phone, requests].every(value => typeof value === "string")) {
      return res.status(400).json({ message: "Vui lòng kiểm tra họ tên, điện thoại, email và ghi chú." });
    }
    const [hour, minute] = time.split(":").map(Number);
    const startMinute = hour * 60 + minute;
    if (startMinute < OPEN_MINUTES || startMinute + DURATION_MINUTES > CLOSE_MINUTES) {
      return res.status(400).json({ message: "Giờ đặt nằm ngoài khung phục vụ của nhà hàng." });
    }
    const startAt = new Date(midnight + startMinute * MINUTE);
    const endAt = new Date(startAt.getTime() + DURATION_MINUTES * MINUTE);
    const reservation = new Reservation({ userId: req.user._id, name, email, phone, guests, requests, startAt, endAt });
    try {
      await reservation.validate();
      if (!(await allow("reservation-ip", req.ip || "unknown", 20, 15 * MINUTE))) {
        res.set("Retry-After", "900");
        return res.status(429).json({ message: "Bạn đã gửi nhiều yêu cầu. Vui lòng thử lại sau 15 phút." });
      }
      const slots = await readSlots(midnight, guests);
      if (!slots.find(slot => slot.time === time)?.available) {
        return res.status(409).json({ message: "Khung giờ này hiện không thể đặt. Vui lòng chọn giờ khác." });
      }
      reservation.ownerMailDueAt = new Date();
      await reservation.save();
      void processRequestMail();
      return res.status(201).json({
        id: reservation.id, status: reservation.status,
        message: "Nhà hàng đã nhận phiếu đặt bàn và đang chờ quản lý xác nhận."
      });
    } catch (error) {
      if (error.name === "ValidationError") {
        return res.status(400).json({ message: "Vui lòng kiểm tra họ tên, số điện thoại 10 chữ số, email và ghi chú (tối đa 2.000 ký tự)." });
      }
      console.error("Không xử lý được phiếu đặt bàn:", error.name);
      return res.status(500).json({ message: "Chưa xác định được kết quả lưu phiếu đặt bàn." });
    }
  });
  router.use((error, req, res, next) => {
    if (error.status === 401 && error.errorCode === "UNAUTHENTICATED") return res.status(401).json({ message: error.message });
    if (error.type === "entity.too.large") return res.status(413).json({ message: "Phiếu đặt bàn quá dài." });
    if (error.type === "entity.parse.failed") return res.status(400).json({ message: "Dữ liệu JSON không hợp lệ." });
    return next(error);
  });
  return router;
}

module.exports = { createReservationRouter };

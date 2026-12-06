const express = require("express");
const RestaurantTable = require("../models/RestaurantTable.cjs");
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
      const [tables, bookings] = await Promise.all([
        RestaurantTable.find({ active: true }).select("_id capacity").lean(),
        Reservation.find({
          status: "confirmed",
          startAt: { $lt: new Date(midnight + CLOSE_MINUTES * MINUTE) },
          endAt: { $gt: new Date(midnight + OPEN_MINUTES * MINUTE) }
        }).select("startAt endAt tableIds").lean()
      ]);
      return res.json({ date, guests: Number(guests), slots: makeSlots(midnight, Number(guests), tables, bookings, Date.now()) });
    } catch (error) {
      console.error("Lỗi đọc lịch bàn:", error.message);
      return res.status(500).json({ message: "Chưa tải được lịch bàn. Vui lòng thử lại." });
    }
  });
  return router;
}

module.exports = { createReservationRouter };

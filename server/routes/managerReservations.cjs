const express = require("express");
const Reservation = require("../models/Reservation.cjs");

const router = express.Router();
const pageSize = 15;

router.get("/", async (req, res) => {
  const before = req.query.before;
  const filter = { status: "pending" };
  if (before !== undefined) {
    if (typeof before !== "string" || !/^[a-f0-9]{24}$/i.test(before)) {
      return res.status(400).json({ message: "Mốc phân trang không hợp lệ." });
    }
    filter._id = { $lt: before };
  }
  try {
    const rows = await Reservation.find(filter)
      .select("name phone email guests requests startAt createdAt status")
      .sort({ _id: -1 }).limit(pageSize + 1).lean();
    const data = rows.slice(0, pageSize);
    const next = rows.length > pageSize ? data[data.length - 1]._id : null;
    return res.json({ data, next });
  } catch (error) {
    console.error("Chưa tải được danh sách phiếu đặt bàn:", error.name);
    return res.status(500).json({ message: "Chưa tải được danh sách phiếu đặt bàn." });
  }
});

module.exports = router;

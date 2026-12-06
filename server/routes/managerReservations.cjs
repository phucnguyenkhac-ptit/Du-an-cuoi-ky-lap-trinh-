const express = require("express");
const Reservation = require("../models/Reservation.cjs");

const RestaurantTable = require("../models/RestaurantTable.cjs");
const { chooseTables } = require("../reservations/allocate.cjs");
const { occupancyKeys } = require("../reservations/policy.cjs");

const router = express.Router();
const pageSize = 15;

router.get("/", async (req, res) => {
  const before = req.query.before;
  const { status = "pending" } = req.query;
  if (!["pending", "confirmed", "canceled"].includes(status)) {
    return res.status(400).json({ message: "Trạng thái phiếu không hợp lệ." });
  }
  const filter = { status };
  if (before !== undefined) {
    if (typeof before !== "string" || !/^[a-f0-9]{24}$/i.test(before)) {
      return res.status(400).json({ message: "Mốc phân trang không hợp lệ." });
    }
    filter._id = { $lt: before };
  }
  try {
    const rows = await Reservation.find(filter)
      .select("name phone email guests requests startAt endAt createdAt status confirmedAt canceledAt tableIds")
      .sort({ _id: -1 }).limit(pageSize + 1).lean();
    const data = rows.slice(0, pageSize);
    const next = rows.length > pageSize ? data[data.length - 1]._id : null;
    return res.json({ data, next });
  } catch (error) {
    console.error("Chưa tải được danh sách phiếu đặt bàn:", error.name);
    return res.status(500).json({ message: "Chưa tải được danh sách phiếu đặt bàn." });
  }
});

router.patch("/:id/confirm", async (req, res) => {
  const id = req.params.id;
  if (!/^[a-f0-9]{24}$/i.test(id)) return res.status(400).json({ message: "Mã phiếu không hợp lệ." });

  try {
    for (let attempt = 0; attempt < 5; attempt++) {
      const row = await Reservation.findById(id).select("status startAt endAt guests tableIds").lean();
      if (!row) return res.status(404).json({ message: "Không tìm thấy phiếu đặt bàn." });
      if (row.status === "confirmed") return res.json({ status: row.status, tableIds: row.tableIds });
      if (row.status !== "pending" || row.startAt <= new Date()) {
        return res.status(409).json({ message: "Chỉ có thể xác nhận phiếu đang chờ trước giờ khách đến." });
      }
      const [tables, busyIds] = await Promise.all([
        RestaurantTable.find({ active: true }).select("_id capacity").sort({ _id: 1 }).lean(),
        Reservation.distinct("tableIds", {
          status: "confirmed", startAt: { $lt: row.endAt }, endAt: { $gt: row.startAt }
        })
      ]);
      const busy = new Set(busyIds);
      const tableIds = chooseTables(tables.filter(table => !busy.has(table._id)), row.guests);
      if (!tableIds.length) {
        // A concurrent confirmation of this very request may own the remaining tables.
        const existing = await Reservation.findOne({ _id: id, status: "confirmed" }).select("tableIds").lean();
        if (existing) return res.json({ status: "confirmed", tableIds: existing.tableIds });
        return res.status(409).json({ message: "Không còn đủ bàn trống cho nhóm trong khung giờ này." });
      }
      const confirmedAt = new Date();
      try {
        const updated = await Reservation.updateOne({ _id: id, status: "pending", startAt: { $gt: confirmedAt } }, {
          $set: { status: "confirmed", confirmedAt, confirmedBy: req.session.userId, tableIds,
            occupancyKeys: occupancyKeys(tableIds, row.startAt, row.endAt) }
        }, { runValidators: true });
        if (updated.modifiedCount === 1) return res.json({ status: "confirmed", tableIds });
      } catch (error) {
        if (error.code !== 11000) throw error;
      }
    }
    return res.status(409).json({ message: "Lịch bàn vừa thay đổi. Vui lòng tải lại phiếu và thử lại." });
  } catch (error) {
    console.error("Chưa xác nhận được phiếu đặt bàn:", error.name);
    return res.status(500).json({ message: "Chưa xác định được kết quả xác nhận. Vui lòng tải lại phiếu để kiểm tra." });
  }
});

router.patch("/:id/cancel", async (req, res) => {
  const id = req.params.id;
  if (!/^[a-f0-9]{24}$/i.test(id)) return res.status(400).json({ message: "Mã phiếu không hợp lệ." });

  try {
    const now = new Date();
    const canceled = await Reservation.findOneAndUpdate(
      { _id: id, status: "confirmed", startAt: { $gt: now } },
      { $set: { status: "canceled", canceledBy: req.session.userId, canceledAt: now, occupancyKeys: [] } },
      { new: true, runValidators: true }
    ).select("status tableIds").lean();
    if (canceled) return res.json(canceled);

    const existing = await Reservation.findById(id).select("status tableIds").lean();
    if (!existing) return res.status(404).json({ message: "Không tìm thấy phiếu đặt bàn." });
    if (existing.status === "canceled") return res.json(existing);
    return res.status(409).json({ message: "Chỉ có thể hủy phiếu đã xác nhận trước giờ khách đến." });
  } catch (error) {
    console.error("Chưa hủy được phiếu đặt bàn:", error.name);
    return res.status(500).json({ message: "Chưa xác định được kết quả hủy. Vui lòng tải lại phiếu để kiểm tra." });
  }
});

module.exports = router;

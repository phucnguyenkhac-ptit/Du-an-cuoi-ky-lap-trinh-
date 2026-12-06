// Integration check for the existing LOCAL test database only. No .env or Atlas URI is used.
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const RestaurantTable = require("../models/RestaurantTable.cjs");
const Reservation = require("../models/Reservation.cjs");
const { initializeReservations } = require("../reservations/initialize.cjs");
const { occupancyKeys } = require("../reservations/policy.cjs");

async function main() {
  const ids = [];
  try {
    await mongoose.connect("mongodb://127.0.0.1:27020/vi_que_test", { serverSelectionTimeoutMS: 5000 });
    await initializeReservations();
    const before = await RestaurantTable.find().sort({ _id: 1 }).lean();
    await initializeReservations();
    assert.deepEqual(await RestaurantTable.find().sort({ _id: 1 }).lean(), before,
      "Khởi động lại không được tạo trùng hoặc ghi đè bàn.");
    console.log("Đạt: 32 bàn đúng sức chứa; khởi tạo lại không tạo trùng.");

    const indexes = await Reservation.collection.indexes();
    assert(indexes.some(index => index.name === "unique_confirmed_table_slot" && index.unique &&
      index.partialFilterExpression?.status === "confirmed"));
    const startAt = new Date("2099-12-08T11:00:00+07:00");
    const endAt = new Date("2099-12-08T13:00:00+07:00");
    const base = {
      name: "Kiểm thử dữ liệu tạm", email: "reservation-check@example.test", phone: "0901234567",
      guests: 4, startAt, endAt, requests: "DỮ LIỆU KIỂM THỬ TẠM; sẽ tự xóa khi kiểm tra kết thúc."
    };
    for (let index = 0; index < 2; index++) {
      const id = new mongoose.Types.ObjectId();
      ids.push(id);
      await Reservation.create({ _id: id, ...base });
    }
    const allocation = {
      status: "confirmed", tableIds: ["B01"], occupancyKeys: occupancyKeys(["B01"], startAt, endAt),
      confirmedAt: new Date(), confirmedBy: new mongoose.Types.ObjectId()
    };
    const confirm = id => Reservation.findOneAndUpdate({ _id: id, status: "pending" }, {
      $set: allocation
    }, { new: true, runValidators: true });
    const outcomes = await Promise.allSettled(ids.map(confirm));
    assert.equal(outcomes.filter(item => item.status === "fulfilled").length, 1,
      "Chỉ một yêu cầu được giữ cùng bàn và giờ.");
    assert.equal(outcomes.find(item => item.status === "rejected")?.reason.code, 11000);
    const winner = outcomes.find(item => item.status === "fulfilled").value;
    const loser = ids.find(id => String(id) !== String(winner._id));
    assert.equal((await Reservation.findById(loser)).status, "pending");
    assert.equal((await Reservation.findById(loser)).tableIds.length, 0);
    console.log("Đạt: hai xác nhận đồng thời chỉ có một thành công; yêu cầu còn lại vẫn chờ.");

    await Reservation.findOneAndUpdate({ _id: winner._id, status: "confirmed" }, {
      $set: { status: "canceled", occupancyKeys: [], canceledAt: new Date() }
    }, { runValidators: true });
    assert(await confirm(loser));
    console.log("Đạt: hủy xác nhận giải phóng bàn để yêu cầu khác sử dụng.");
  } finally {
    try {
      if (ids.length && mongoose.connection.readyState === 1) {
        await Reservation.deleteMany({ _id: { $in: ids } });
        console.log("Đã xóa các bản ghi kiểm thử tạm.");
      }
    } finally { await mongoose.disconnect(); }
  }
}

main().catch(error => {
  console.error("Kiểm tra chưa đạt:", error.message);
  process.exitCode = 1;
});

const RestaurantTable = require("../models/RestaurantTable.cjs");
const Reservation = require("../models/Reservation.cjs");
const { TABLES } = require("./policy.cjs");

async function initializeReservations() {
  await Promise.all([RestaurantTable.init(), Reservation.init()]);
  const now = new Date();
  // Only insert missing tables. Existing table settings and reservation records
  // must survive restarts and subsequent deployments.
  try {
    await RestaurantTable.bulkWrite(TABLES.map(table => ({ updateOne: {
      filter: { _id: table._id },
      update: { $setOnInsert: { ...table, active: true, createdAt: now, updatedAt: now } },
      upsert: true, timestamps: false
    } })), { ordered: false });
  } catch (error) {
    // Concurrent startup may insert the same _id first. All other errors are fatal.
    if (error.code !== 11000 || !error.writeErrors?.length || error.writeErrors.some(item => item.code !== 11000)) throw error;
  }
  const rows = await RestaurantTable.find().lean();
  if (rows.length !== TABLES.length || TABLES.some(expected =>
      !rows.some(row => row._id === expected._id && row.capacity === expected.capacity))) {
    throw new Error("Cấu hình bàn khác bộ 32 bàn đã thống nhất. Dữ liệu hiện có được giữ nguyên; cần kiểm tra trước khi chạy tiếp.");
  }
  return { total: rows.length, byCapacity: { 4: 16, 6: 8, 8: 8 } };
}

module.exports = { initializeReservations };

const SLOT_MINUTES = 30;
const DURATION_MINUTES = 120;
const OPEN_MINUTES = 10 * 60 + 30;
const CLOSE_MINUTES = 22 * 60;
const TABLES = Object.freeze(Array.from({ length: 32 }, (_, index) => Object.freeze({
  _id: `B${String(index + 1).padStart(2, "0")}`,
  capacity: index < 16 ? 4 : index < 24 ? 6 : 8
})));
const TABLE_IDS = Object.freeze(TABLES.map(table => table._id));
const TABLE_CAPACITY = Object.freeze(Object.fromEntries(TABLES.map(table => [table._id, table.capacity])));

// One key for each occupied half-hour, excluding the end of the booking.
// All keys live on one reservation document, so MongoDB acquires them atomically.
function occupancyKeys(tableIds, startAt, endAt) {
  const start = new Date(startAt).getTime();
  const end = new Date(endAt).getTime();
  const step = SLOT_MINUTES * 60000;
  if (!Number.isFinite(start) || !Number.isFinite(end) || start % step !== 0 ||
      end - start !== DURATION_MINUTES * 60000 || !Array.isArray(tableIds) ||
      tableIds.length === 0 || new Set(tableIds).size !== tableIds.length ||
      tableIds.some(id => !TABLE_IDS.includes(id))) {
    throw new Error("INVALID_TABLE_ALLOCATION");
  }
  return [...tableIds].sort().flatMap(id => {
    const keys = [];
    for (let time = start; time < end; time += step) keys.push(`${id}:${time / step}`);
    return keys;
  }).sort();
}

module.exports = {
  TABLES, TABLE_IDS, TABLE_CAPACITY, SLOT_MINUTES, DURATION_MINUTES,
  OPEN_MINUTES, CLOSE_MINUTES, MIN_ADVANCE_MINUTES: 120, MAX_ADVANCE_DAYS: 90,
  MAX_GUESTS: 10, occupancyKeys
};

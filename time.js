const { TZ, OPEN_HOUR, CLOSE_HOUR, SLOT_MIN } = require('../config');
const { HttpError } = require('./errors');
const MIN = 60000;

const dayStart = (date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw new HttpError(400, 'date phải dạng YYYY-MM-DD');
  const d = new Date(`${date}T00:00:00${TZ}`);
  if (isNaN(d)) throw new HttpError(400, 'date không hợp lệ');
  return d;
};
const dayRange = (date) => { const s = dayStart(date); return [s, new Date(s.getTime() + 864e5)]; };
const openingWindow = (date) => {
  const s = dayStart(date);
  return [new Date(s.getTime() + OPEN_HOUR * 60 * MIN), new Date(s.getTime() + CLOSE_HOUR * 60 * MIN)];
};
// Ngày theo giờ VN của một mốc thời gian (VN = UTC+7)
const vnDateOf = (d) => new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 10);
const slotsBetween = (start, end) => {
  const out = [];
  for (let t = start.getTime(); t < end.getTime(); t += SLOT_MIN * MIN) out.push(new Date(t));
  return out;
};
const floorToSlot = (d) => new Date(Math.floor(d.getTime() / (SLOT_MIN * MIN)) * SLOT_MIN * MIN);
const isAligned = (d) => d.getTime() % (SLOT_MIN * MIN) === 0;

module.exports = { MIN, dayRange, openingWindow, vnDateOf, slotsBetween, floorToSlot, isAligned };

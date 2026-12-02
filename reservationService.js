const mongoose = require('mongoose');
const Table = require('../models/Table');
const Reservation = require('../models/Reservation');
const TableSlotLock = require('../models/TableSlotLock');
const cfg = require('../config');
const { HttpError } = require('../utils/errors');
const { MIN, openingWindow, vnDateOf, slotsBetween, floorToSlot, isAligned, dayRange } = require('../utils/time');

// Khoảng [startAt, endAt) giao nhau. Bàn đang 'seated' coi như bận đến khi trả bàn,
// kể cả khi khách ngồi quá giờ dự kiến.
const overlapFilter = (start, end) => ({
  $or: [
    { status: { $in: cfg.ACTIVE }, startAt: { $lt: end }, endAt: { $gt: start } },
    { status: 'seated', startAt: { $lt: end } },
  ],
});

async function freeTables({ guests, startAt, endAt, tableId }) {
  const q = { active: true, capacity: { $gte: guests } };
  if (tableId) q._id = tableId;
  const tables = await Table.find(q).sort({ capacity: 1, code: 1 }).lean(); // bàn nhỏ nhất vừa đủ trước
  if (!tables.length) return [];
  const busy = new Set(
    (await Reservation.distinct('tableId', { ...overlapFilter(startAt, endAt), tableId: { $in: tables.map((t) => t._id) } }))
      .map(String)
  );
  return tables.filter((t) => !busy.has(String(t._id)));
}

// Tạo lượt đặt + khóa slot trong cùng transaction. Trùng khóa -> thử bàn khác, hết bàn -> 409.
async function book({ userId = null, guestCount, startAt, phone, note, source = 'online', status = 'pending', tableId, checkedInAt }) {
  const endAt = new Date(startAt.getTime() + cfg.durationMin(guestCount) * MIN);
  const candidates = await freeTables({ guests: guestCount, startAt, endAt, tableId });
  for (const t of candidates) {
    const session = await mongoose.startSession();
    try {
      let doc;
      await session.withTransaction(async () => {
        [doc] = await Reservation.create(
          [{ userId, tableId: t._id, startAt, endAt, guestCount, phone, note, source, status, checkedInAt }],
          { session }
        );
        await TableSlotLock.insertMany(
          slotsBetween(startAt, endAt).map((slotStart) => ({ tableId: t._id, slotStart, reservationId: doc._id })),
          { session }
        );
      });
      return doc;
    } catch (e) {
      if (e.code === 11000) continue; // có request khác vừa giữ bàn này
      throw e;
    } finally {
      await session.endSession();
    }
  }
  throw new HttpError(409, 'Không còn bàn phù hợp cho khung giờ này');
}

async function createOnline({ userId, startAt, guestCount, phone, note }) {
  if (!(startAt instanceof Date) || isNaN(startAt)) throw new HttpError(400, 'startAt không hợp lệ');
  if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > cfg.MAX_GUESTS)
    throw new HttpError(400, `guestCount phải từ 1 đến ${cfg.MAX_GUESTS}`);
  if (!phone) throw new HttpError(400, 'Thiếu số điện thoại');
  if (!isAligned(startAt)) throw new HttpError(400, `startAt phải tròn ${cfg.SLOT_MIN} phút`);
  if (startAt <= new Date()) throw new HttpError(400, 'Không thể đặt giờ đã qua');
  const [open, close] = openingWindow(vnDateOf(startAt));
  const endAt = new Date(startAt.getTime() + cfg.durationMin(guestCount) * MIN);
  // Giờ nhận bàn cuối = đóng cửa - thời lượng (VD 22:00 - 120' = 20:00)
  if (startAt < open || endAt > close) throw new HttpError(400, 'Ngoài giờ nhận đặt bàn');
  return book({ userId, guestCount, startAt, phone, note });
}

async function createWalkIn({ guestCount, phone, note, tableId }) {
  if (!Number.isInteger(guestCount) || guestCount < 1) throw new HttpError(400, 'guestCount không hợp lệ');
  const now = new Date();
  // Kiểm tra lượt kế tiếp qua overlapFilter + slot lock để không đè lịch đã giữ.
  return book({ guestCount, startAt: floorToSlot(now), phone, note, tableId, source: 'walk_in', status: 'seated', checkedInAt: now });
}

const TRANSITIONS = {
  pending: ['confirmed', 'rejected', 'cancelled'],
  confirmed: ['seated', 'cancelled'],
  seated: ['completed'],
};
const RELEASE = ['rejected', 'cancelled', 'completed'];

// Đổi trạng thái + (nếu cần) nhả slot lock trong cùng transaction.
async function transition(filter, next, { actualGuests, guard } = {}) {
  const session = await mongoose.startSession();
  try {
    let out;
    await session.withTransaction(async () => {
      const r = await Reservation.findOne(filter).session(session);
      if (!r) throw new HttpError(404, 'Không tìm thấy lượt đặt');
      if (!(TRANSITIONS[r.status] || []).includes(next))
        throw new HttpError(409, `Không thể chuyển ${r.status} → ${next}`);
      if (guard) guard(r);
      if (next === 'seated') {
        const occupied = await Reservation.exists({ tableId: r.tableId, status: 'seated', _id: { $ne: r._id } }).session(session);
        if (occupied) throw new HttpError(409, 'Bàn vẫn đang có khách, hãy trả bàn trước');
        r.checkedInAt = new Date();
        if (actualGuests != null) r.actualGuests = actualGuests;
      }
      if (next === 'completed') r.checkedOutAt = new Date();
      r.status = next;
      await r.save({ session });
      if (RELEASE.includes(next)) await TableSlotLock.deleteMany({ reservationId: r._id }, { session });
      out = r;
    });
    return out;
  } finally {
    await session.endSession();
  }
}

const cancelByUser = (id, userId) =>
  transition({ _id: id, userId }, 'cancelled', {
    guard: (r) => {
      if (r.status === 'seated') throw new HttpError(409, 'Đã nhận bàn, không thể hủy');
      if (r.startAt.getTime() - cfg.cancelBeforeMin(r.guestCount) * MIN < Date.now())
        throw new HttpError(409, `Chỉ được hủy trước giờ đến ${cfg.cancelBeforeMin(r.guestCount)} phút`);
    },
  });

async function availability(date, guests) {
  if (!Number.isInteger(guests) || guests < 1 || guests > cfg.MAX_GUESTS) throw new HttpError(400, 'guests không hợp lệ');
  const [open, close] = openingWindow(date);
  const [from, to] = dayRange(date);
  const dur = cfg.durationMin(guests) * MIN;
  const tables = await Table.find({ active: true, capacity: { $gte: guests } }).select('_id').lean();
  const ids = tables.map((t) => t._id);
  const rs = await Reservation.find({
    tableId: { $in: ids },
    $or: [{ status: { $in: cfg.ACTIVE }, startAt: { $lt: to }, endAt: { $gt: from } }, { status: 'seated' }],
  }).select('tableId startAt endAt status').lean();

  const now = Date.now();
  const out = [];
  for (let t = open.getTime(); t + dur <= close.getTime(); t += cfg.SLOT_MIN * MIN) {
    const s = t, e = t + dur;
    const free = ids.filter((id) =>
      !rs.some((r) => String(r.tableId) === String(id) &&
        ((r.startAt < e && r.endAt > s) || (r.status === 'seated' && r.startAt < e)))
    );
    out.push({ startAt: new Date(s), endAt: new Date(e), available: s > now && free.length > 0 });
  }
  return out;
}

async function tableSummary(date) {
  const [from, to] = dayRange(date);
  const now = new Date();
  const total = await Table.countDocuments({ active: true });
  const seated = await Reservation.distinct('tableId', { status: 'seated' });
  const held = await Reservation.distinct('tableId', {
    status: { $in: ['pending', 'confirmed'] }, startAt: { $lte: now }, endAt: { $gt: now },
  });
  const heldOnly = held.filter((id) => !seated.some((s) => String(s) === String(id)));
  const [agg] = await Reservation.aggregate([
    { $match: { startAt: { $gte: from, $lt: to }, status: { $in: ['confirmed', 'seated', 'completed'] } } },
    { $group: { _id: null, guests: { $sum: '$guestCount' }, count: { $sum: 1 } } },
  ]);
  return {
    date, totalTables: total,
    inService: seated.length, held: heldOnly.length,
    free: Math.max(total - seated.length - heldOnly.length, 0),
    confirmedGuests: agg?.guests || 0, confirmedReservations: agg?.count || 0,
  };
}

module.exports = { createOnline, createWalkIn, transition, cancelByUser, availability, tableSummary };

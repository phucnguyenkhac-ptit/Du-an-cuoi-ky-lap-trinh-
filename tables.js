const router = require('express').Router();
const Table = require('../models/Table');
const Reservation = require('../models/Reservation');
const { requireUser, requireManager } = require('../middleware/auth');
const { wrap, HttpError } = require('../utils/errors');

router.use(requireUser, requireManager);
const pick = ({ code, capacity, area, active }) => ({ code, capacity, area, active });

router.get('/', wrap(async (req, res) => res.json(await Table.find().sort({ code: 1 }))));

router.post('/', wrap(async (req, res) => res.status(201).json(await Table.create(pick(req.body)))));

router.patch('/:id', wrap(async (req, res) => {
  const body = Object.fromEntries(Object.entries(pick(req.body)).filter(([, v]) => v !== undefined));
  const t = await Table.findByIdAndUpdate(req.params.id, body, { new: true, runValidators: true });
  if (!t) throw new HttpError(404, 'Không tìm thấy bàn');
  res.json(t);
}));

router.delete('/:id', wrap(async (req, res) => {
  if (await Reservation.exists({ tableId: req.params.id }))
    throw new HttpError(409, 'Bàn đã có lịch sử, hãy tắt active thay vì xóa');
  const t = await Table.findByIdAndDelete(req.params.id);
  if (!t) throw new HttpError(404, 'Không tìm thấy bàn');
  res.status(204).end();
}));

module.exports = router;

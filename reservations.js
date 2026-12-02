const router = require('express').Router();
const Reservation = require('../models/Reservation');
const svc = require('../services/reservationService');
const { requireUser } = require('../middleware/auth');
const { wrap } = require('../utils/errors');

router.get('/availability', wrap(async (req, res) => {
  res.json(await svc.availability(req.query.date, parseInt(req.query.guests, 10)));
}));

router.use(requireUser);

router.post('/', wrap(async (req, res) => {
  const { startAt, guestCount, phone, note } = req.body;
  const doc = await svc.createOnline({ userId: req.user._id, startAt: new Date(startAt), guestCount, phone, note });
  res.status(201).json(doc);
}));

router.get('/me', wrap(async (req, res) => {
  res.json(await Reservation.find({ userId: req.user._id }).populate('tableId', 'code area').sort({ startAt: -1 }));
}));

router.patch('/:id/cancel', wrap(async (req, res) => {
  res.json(await svc.cancelByUser(req.params.id, req.user._id));
}));

module.exports = router;

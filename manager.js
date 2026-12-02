const router = require('express').Router();
const Reservation = require('../models/Reservation');
const svc = require('../services/reservationService');
const { requireUser, requireManager } = require('../middleware/auth');
const { wrap } = require('../utils/errors');
const { dayRange } = require('../utils/time');

router.use(requireUser, requireManager);

router.get('/reservations', wrap(async (req, res) => {
  const [from, to] = dayRange(req.query.date);
  res.json(await Reservation.find({ startAt: { $gte: from, $lt: to } })
    .populate('tableId', 'code capacity area').sort({ startAt: 1 }));
}));

router.patch('/reservations/:id/status', wrap(async (req, res) => {
  const { status, actualGuests } = req.body;
  res.json(await svc.transition({ _id: req.params.id }, status, { actualGuests }));
}));

router.post('/walk-ins', wrap(async (req, res) => {
  res.status(201).json(await svc.createWalkIn(req.body));
}));

router.get('/table-summary', wrap(async (req, res) => {
  res.json(await svc.tableSummary(req.query.date));
}));

module.exports = router;

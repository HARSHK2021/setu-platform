const router = require('express').Router();
const { User, Notification, Transaction, Review, Project } = require('../models');
const { asyncHandler, httpError, debit, credit, notify } = require('../utils');

/* ----- Notifications ----- */
router.get(
  '/notifications',
  asyncHandler(async (req, res) => {
    const items = await Notification.find({ user: req.user._id }).sort('-createdAt').limit(100);
    res.json({ items, unread: items.filter((n) => !n.read).length });
  })
);
router.put(
  '/notifications/read-all',
  asyncHandler(async (req, res) => {
    await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
    res.json({ message: 'All marked as read' });
  })
);
router.put(
  '/notifications/:id/read',
  asyncHandler(async (req, res) => {
    await Notification.updateOne({ _id: req.params.id, user: req.user._id }, { read: true });
    res.json({ message: 'Marked as read' });
  })
);

/* ----- Wallet ----- */
router.get(
  '/wallet',
  asyncHandler(async (req, res) => {
    const uid = req.user._id;
    const txs = await Transaction.find({ $or: [{ from: uid }, { to: uid }] })
      .sort('-createdAt')
      .limit(100)
      .populate('from to', 'name company role');
    const items = txs.map((t) => {
      const out = t.from && String(t.from._id) === String(uid);
      return { ...t.toObject(), direction: out ? 'out' : 'in', value: out ? -t.amount : t.net };
    });
    const me = await User.findById(uid).select('wallet');
    const inflow = items.filter((i) => i.direction === 'in' && i.type !== 'topup').reduce((s, i) => s + i.value, 0);
    const outflow = items.filter((i) => i.direction === 'out' && i.type !== 'withdrawal').reduce((s, i) => s - i.value, 0);
    res.json({ balance: me.wallet, inflow, outflow, items });
  })
);
router.post(
  '/wallet/topup',
  asyncHandler(async (req, res) => {
    const amount = Number(req.body.amount);
    if (!(amount > 0) || amount > 1000000) throw httpError(400, 'Enter an amount between 1 and 10,00,000');
    await credit(req.user._id, amount);
    await Transaction.create({ type: 'topup', amount, net: amount, to: req.user._id, description: 'Wallet top-up (demo payment gateway)' });
    res.json({ message: 'Wallet topped up' });
  })
);
router.post(
  '/wallet/withdraw',
  asyncHandler(async (req, res) => {
    const amount = Number(req.body.amount);
    if (!(amount > 0)) throw httpError(400, 'Enter a valid amount');
    await debit(req.user._id, amount);
    await Transaction.create({ type: 'withdrawal', amount, net: amount, from: req.user._id, description: 'Withdrawal to bank account (demo)' });
    res.json({ message: 'Withdrawal initiated' });
  })
);

/* ----- Reviews ----- */
router.post(
  '/reviews',
  asyncHandler(async (req, res) => {
    const { to, project, rating, comment } = req.body;
    const r = Number(rating);
    if (!to || !(r >= 1 && r <= 5)) throw httpError(400, 'A user and a rating from 1 to 5 are required');
    if (String(to) === String(req.user._id)) throw httpError(400, 'You cannot review yourself');
    if (project) {
      const p = await Project.findById(project);
      if (!p || p.status !== 'completed') throw httpError(400, 'Only completed projects can be reviewed');
      const involved = [String(p.client), String(p.assignedTo)];
      if (!involved.includes(String(req.user._id)) || !involved.includes(String(to))) throw httpError(403, 'You were not part of this project');
      if (await Review.findOne({ from: req.user._id, project })) throw httpError(409, 'You already reviewed this project');
    }
    const review = await Review.create({ from: req.user._id, to, project, rating: r, comment });
    const agg = await Review.aggregate([{ $match: { to: review.to } }, { $group: { _id: '$to', avg: { $avg: '$rating' }, n: { $sum: 1 } } }]);
    await User.findByIdAndUpdate(to, { rating: Math.round(agg[0].avg * 10) / 10, ratingCount: agg[0].n });
    notify(to, 'New review', `${req.user.name} rated you ${r}/5`, 'review');
    res.status(201).json(review);
  })
);
router.get(
  '/reviews/:userId',
  asyncHandler(async (req, res) => {
    res.json(await Review.find({ to: req.params.userId }).sort('-createdAt').limit(20).populate('from', 'name role company'));
  })
);

/* ----- Public profile ----- */
router.get(
  '/users/:id',
  asyncHandler(async (req, res) => {
    const u = await User.findById(req.params.id)
      .populate('college', 'name city')
      .select('name role headline bio location skills portfolio rating ratingCount college branch year company industry website expertise experience currentEmployer vetted avatarColor');
    if (!u) throw httpError(404, 'User not found');
    res.json(u);
  })
);

module.exports = router;

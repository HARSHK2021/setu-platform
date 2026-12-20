const router = require('express').Router();
const { User, College, Project, Transaction, Job, Application, Batch } = require('../models');
const { asyncHandler, httpError, getSettings, notify } = require('../utils');

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const [users, colleges, projects, jobs, apps, batches, txs, pendingTrainers, pendingColleges, recentUsers] = await Promise.all([
      User.aggregate([{ $group: { _id: '$role', n: { $sum: 1 } } }]),
      College.countDocuments(),
      Project.find().select('status escrowStatus escrowAmount budget'),
      Job.countDocuments(),
      Application.find().select('status'),
      Batch.countDocuments(),
      Transaction.find({ type: { $ne: 'topup' } }).select('type amount fee createdAt'),
      User.find({ role: 'trainer', vetted: false }).select('name email expertise experience currentEmployer createdAt'),
      College.find({ verified: false }).select('name city createdAt'),
      User.find({ role: { $ne: 'admin' } }).sort('-createdAt').limit(6).select('name role email createdAt avatarColor'),
    ]);
    const byRole = {};
    users.forEach((u) => (byRole[u._id] = u.n));
    const revenue = txs.reduce((s, t) => s + (t.fee || 0), 0);
    const gmv = txs.filter((t) => ['escrow_release', 'training_fee', 'referral_fee'].includes(t.type)).reduce((s, t) => s + t.amount, 0);
    const monthly = {};
    txs.forEach((t) => {
      const k = new Date(t.createdAt).toLocaleString('en-IN', { month: 'short', year: '2-digit' });
      monthly[k] = (monthly[k] || 0) + (t.fee || 0);
    });
    res.json({
      stats: {
        students: byRole.student || 0,
        trainers: byRole.trainer || 0,
        companies: byRole.company || 0,
        colleges,
        projects: projects.length,
        completedProjects: projects.filter((p) => p.status === 'completed').length,
        escrowHeld: projects.filter((p) => p.escrowStatus === 'funded').reduce((s, p) => s + p.escrowAmount, 0),
        jobs,
        hires: apps.filter((a) => a.status === 'hired').length,
        batches,
        revenue,
        gmv,
      },
      revenueByType: ['escrow_release', 'training_fee', 'referral_fee'].map((t) => ({ label: t.replace('_', ' '), value: txs.filter((x) => x.type === t).reduce((s, x) => s + (x.fee || 0), 0) })),
      revenueByMonth: Object.entries(monthly).map(([label, value]) => ({ label, value })),
      pendingTrainers,
      pendingColleges,
      recentUsers,
    });
  })
);

router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const q = {};
    if (req.query.role) q.role = req.query.role;
    if (req.query.q) q.$or = [{ name: new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }, { email: new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }];
    res.json(await User.find(q).sort('-createdAt').limit(200).populate('college', 'name').select('-skills -portfolio'));
  })
);
router.put(
  '/users/:id/toggle',
  asyncHandler(async (req, res) => {
    const u = await User.findById(req.params.id);
    if (!u) throw httpError(404, 'User not found');
    if (u.role === 'admin') throw httpError(400, 'Admin accounts cannot be disabled');
    u.active = !u.active;
    await u.save();
    res.json({ _id: u._id, active: u.active });
  })
);
router.put(
  '/users/:id/vet',
  asyncHandler(async (req, res) => {
    const u = await User.findOne({ _id: req.params.id, role: 'trainer' });
    if (!u) throw httpError(404, 'Trainer not found');
    u.vetted = req.body.vetted !== undefined ? !!req.body.vetted : !u.vetted;
    await u.save();
    notify(u._id, u.vetted ? 'You are vetted! ✅' : 'Vetting removed', u.vetted ? 'Your trainer profile is approved. You can now create batches and refer students.' : 'Your vetted status was removed by admin.', 'account');
    res.json({ _id: u._id, vetted: u.vetted });
  })
);

router.get(
  '/colleges',
  asyncHandler(async (req, res) => {
    const colleges = await College.find().sort('-createdAt');
    const counts = await User.aggregate([{ $match: { role: 'student', college: { $ne: null } } }, { $group: { _id: '$college', n: { $sum: 1 } } }]);
    res.json(colleges.map((c) => ({ ...c.toObject(), students: (counts.find((x) => String(x._id) === String(c._id)) || {}).n || 0 })));
  })
);
router.put(
  '/colleges/:id/verify',
  asyncHandler(async (req, res) => {
    const c = await College.findById(req.params.id);
    if (!c) throw httpError(404, 'College not found');
    c.verified = req.body.verified !== undefined ? !!req.body.verified : !c.verified;
    await c.save();
    const admins = await User.find({ role: 'college', college: c._id });
    admins.forEach((a) => notify(a._id, c.verified ? 'College verified ✅' : 'Verification removed', c.verified ? 'Your college is now a verified Setu partner.' : 'Your verified status was removed.', 'account'));
    res.json(c);
  })
);

router.get(
  '/transactions',
  asyncHandler(async (req, res) => {
    const q = req.query.type ? { type: req.query.type } : {};
    res.json(await Transaction.find(q).sort('-createdAt').limit(200).populate('from to', 'name company role'));
  })
);

router.get(
  '/settings',
  asyncHandler(async (req, res) => res.json(await getSettings()))
);
router.put(
  '/settings',
  asyncHandler(async (req, res) => {
    const s = await getSettings();
    const { commissionPct, referralFee, trainerSharePct } = req.body;
    if (commissionPct !== undefined) {
      if (!(Number(commissionPct) >= 0 && Number(commissionPct) <= 50)) throw httpError(400, 'Commission must be between 0 and 50');
      s.commissionPct = Number(commissionPct);
    }
    if (referralFee !== undefined) {
      if (!(Number(referralFee) >= 0)) throw httpError(400, 'Invalid referral fee');
      s.referralFee = Number(referralFee);
    }
    if (trainerSharePct !== undefined) {
      if (!(Number(trainerSharePct) >= 0 && Number(trainerSharePct) <= 100)) throw httpError(400, 'Trainer share must be between 0 and 100');
      s.trainerSharePct = Number(trainerSharePct);
    }
    await s.save();
    res.json(s);
  })
);

module.exports = router;

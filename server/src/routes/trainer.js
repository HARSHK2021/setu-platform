const router = require('express').Router();
const { User, Batch, Job, Application, Referral, Transaction } = require('../models');
const { asyncHandler, httpError, notify } = require('../utils');

const requireVetted = (req, res, next) => {
  if (!req.user.vetted) return res.status(403).json({ message: 'Your trainer profile is awaiting vetting by Setu admin. You can use this once approved.' });
  next();
};

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const uid = req.user._id;
    const [batches, referrals, txs] = await Promise.all([
      Batch.find({ trainer: uid }).populate('students', 'name'),
      Referral.find({ trainer: uid }).populate('student', 'name').populate({ path: 'job', select: 'title company', populate: { path: 'company', select: 'company name' } }).sort('-createdAt'),
      Transaction.find({ to: uid, type: { $in: ['training_fee', 'referral_fee'] } }),
    ]);
    const sum = (type) => txs.filter((t) => t.type === type).reduce((s, t) => s + t.net, 0);
    const sessions = [];
    batches.forEach((b) =>
      b.sessions.forEach((s) => {
        if (!s.done && s.date && new Date(s.date) >= new Date(Date.now() - 864e5)) sessions.push({ batch: b.title, topic: s.topic, date: s.date, link: s.link });
      })
    );
    sessions.sort((a, b) => new Date(a.date) - new Date(b.date));
    const monthly = {};
    txs.forEach((t) => {
      const k = new Date(t.createdAt).toLocaleString('en-IN', { month: 'short' });
      monthly[k] = (monthly[k] || 0) + t.net;
    });
    res.json({
      stats: {
        batches: batches.length,
        activeBatches: batches.filter((b) => b.status !== 'completed').length,
        students: new Set(batches.flatMap((b) => b.students.map((s) => String(s._id)))).size,
        trainingEarnings: sum('training_fee'),
        referralEarnings: sum('referral_fee'),
        referrals: referrals.length,
        hired: referrals.filter((r) => r.status === 'hired').length,
        wallet: req.user.wallet,
        rating: req.user.rating,
        vetted: req.user.vetted,
      },
      earningsByMonth: Object.entries(monthly).map(([label, value]) => ({ label, value })),
      sessions: sessions.slice(0, 5),
      referrals: referrals.slice(0, 5),
      batches: batches.map((b) => ({ _id: b._id, title: b.title, status: b.status, students: b.students.length, maxStudents: b.maxStudents })),
    });
  })
);

/* ----- Batches ----- */
router.get(
  '/batches',
  asyncHandler(async (req, res) => {
    res.json(await Batch.find({ trainer: req.user._id }).sort('-createdAt').populate('students', 'name email avatarColor').populate('college', 'name'));
  })
);
router.post(
  '/batches',
  requireVetted,
  asyncHandler(async (req, res) => {
    const b = req.body;
    if (!b.title) throw httpError(400, 'Batch title is required');
    const batch = await Batch.create({
      title: b.title,
      skill: b.skill,
      description: b.description,
      trainer: req.user._id,
      fee: Number(b.fee) || 0,
      weeks: Number(b.weeks) || 8,
      startDate: b.startDate || undefined,
      schedule: b.schedule,
      maxStudents: Number(b.maxStudents) || 30,
      status: 'upcoming',
    });
    res.status(201).json(batch);
  })
);
router.put(
  '/batches/:id',
  asyncHandler(async (req, res) => {
    const batch = await Batch.findOne({ _id: req.params.id, trainer: req.user._id });
    if (!batch) throw httpError(404, 'Batch not found');
    ['title', 'skill', 'description', 'schedule', 'status'].forEach((k) => {
      if (req.body[k] !== undefined) batch[k] = req.body[k];
    });
    ['fee', 'weeks', 'maxStudents'].forEach((k) => {
      if (req.body[k] !== undefined) batch[k] = Number(req.body[k]);
    });
    await batch.save();
    if (req.body.status) batch.students.forEach((s) => notify(s, 'Batch update', `"${batch.title}" is now ${batch.status}`, 'batch'));
    res.json(batch);
  })
);
router.post(
  '/batches/:id/sessions',
  asyncHandler(async (req, res) => {
    const batch = await Batch.findOne({ _id: req.params.id, trainer: req.user._id });
    if (!batch) throw httpError(404, 'Batch not found');
    if (!req.body.topic || !req.body.date) throw httpError(400, 'Topic and date are required');
    batch.sessions.push({ topic: req.body.topic, date: req.body.date, link: req.body.link });
    await batch.save();
    batch.students.forEach((s) => notify(s, 'New class scheduled', `${req.body.topic} - ${batch.title}`, 'batch'));
    res.status(201).json(batch);
  })
);
router.put(
  '/batches/:id/sessions/:sid',
  asyncHandler(async (req, res) => {
    const batch = await Batch.findOne({ _id: req.params.id, trainer: req.user._id });
    const s = batch && batch.sessions.id(req.params.sid);
    if (!s) throw httpError(404, 'Session not found');
    s.done = req.body.done !== undefined ? !!req.body.done : !s.done;
    await batch.save();
    res.json(batch);
  })
);

/* ----- Students in my batches (for referrals) ----- */
router.get(
  '/students',
  asyncHandler(async (req, res) => {
    const batches = await Batch.find({ trainer: req.user._id }).select('title students');
    const ids = [...new Set(batches.flatMap((b) => b.students.map(String)))];
    const students = await User.find({ _id: { $in: ids } }).populate('college', 'name').select('name email skills rating ratingCount college branch year headline avatarColor portfolio');
    const referred = await Referral.find({ trainer: req.user._id });
    res.json(
      students.map((s) => ({
        ...s.toObject(),
        batches: batches.filter((b) => b.students.some((x) => String(x) === String(s._id))).map((b) => b.title),
        referralCount: referred.filter((r) => String(r.student) === String(s._id)).length,
      }))
    );
  })
);

/* ----- Referrals ----- */
router.get(
  '/jobs',
  asyncHandler(async (req, res) => {
    res.json(await Job.find({ status: 'open' }).sort('-createdAt').populate('company', 'company name'));
  })
);
router.get(
  '/referrals',
  asyncHandler(async (req, res) => {
    res.json(
      await Referral.find({ trainer: req.user._id })
        .sort('-createdAt')
        .populate('student', 'name avatarColor')
        .populate({ path: 'job', select: 'title company', populate: { path: 'company', select: 'company name' } })
    );
  })
);
router.post(
  '/referrals',
  requireVetted,
  asyncHandler(async (req, res) => {
    const { studentId, jobId, note } = req.body;
    if (!studentId || !jobId) throw httpError(400, 'Select a student and a job');
    const mine = await Batch.findOne({ trainer: req.user._id, students: studentId });
    if (!mine) throw httpError(403, 'You can only refer students from your own batches');
    const job = await Job.findById(jobId);
    if (!job || job.status !== 'open') throw httpError(404, 'Job is not open');
    if (await Referral.findOne({ student: studentId, job: jobId })) throw httpError(409, 'This student is already referred / applied for this job');
    let app = await Application.findOne({ job: jobId, student: studentId });
    if (app) throw httpError(409, 'This student has already applied for this job');
    app = await Application.create({ job: jobId, student: studentId, referredBy: req.user._id, note: note || 'Referred by trainer' });
    const ref = await Referral.create({ trainer: req.user._id, student: studentId, job: jobId, application: app._id, note });
    const student = await User.findById(studentId).select('name');
    notify(job.company, 'New referral', `${req.user.name} referred ${student.name} for ${job.title}`, 'referral');
    notify(studentId, 'You were referred!', `${req.user.name} referred you for ${job.title}`, 'referral');
    res.status(201).json(ref);
  })
);

module.exports = router;

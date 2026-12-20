const router = require('express').Router();
const { User, College, Batch, Application, Transaction } = require('../models');
const { asyncHandler, httpError, debit, credit, notify, getSettings, money } = require('../utils');

const collegeId = (req) => {
  if (!req.user.college) throw httpError(400, 'Your account is not linked to a college');
  return req.user.college;
};

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const cid = collegeId(req);
    const [college, students, batches] = await Promise.all([
      College.findById(cid),
      User.find({ role: 'student', college: cid }).select('name rating skills'),
      Batch.find({ college: cid }),
    ]);
    const ids = students.map((s) => s._id);
    const apps = await Application.find({ student: { $in: ids } });
    const enrolled = new Set(batches.flatMap((b) => b.students.map(String)));
    res.json({
      college,
      stats: {
        students: students.length,
        enrolled: enrolled.size,
        batches: batches.length,
        activeBatches: batches.filter((b) => b.status !== 'completed').length,
        applications: apps.length,
        placed: apps.filter((a) => a.status === 'hired').length,
        placementRate: students.length ? Math.round((new Set(apps.filter((a) => a.status === 'hired').map((a) => String(a.student))).size / students.length) * 100) : 0,
        avgRating: students.length ? Math.round((students.reduce((s, x) => s + (x.rating || 0), 0) / students.length) * 10) / 10 : 0,
        wallet: req.user.wallet,
      },
      funnel: [
        { label: 'Students', value: students.length },
        { label: 'In training', value: enrolled.size },
        { label: 'Applied', value: new Set(apps.map((a) => String(a.student))).size },
        { label: 'Shortlisted', value: new Set(apps.filter((a) => ['shortlisted', 'interview', 'hired'].includes(a.status)).map((a) => String(a.student))).size },
        { label: 'Placed', value: new Set(apps.filter((a) => a.status === 'hired').map((a) => String(a.student))).size },
      ],
    });
  })
);

router.get(
  '/students',
  asyncHandler(async (req, res) => {
    const cid = collegeId(req);
    const [students, batches] = await Promise.all([
      User.find({ role: 'student', college: cid }).sort('name').select('name email branch year skills rating ratingCount avatarColor createdAt'),
      Batch.find({ college: cid }).select('title students'),
    ]);
    res.json(students.map((s) => ({ ...s.toObject(), batches: batches.filter((b) => b.students.some((x) => String(x) === String(s._id))).map((b) => b.title) })));
  })
);
// College adds a student account (default password: Student@123)
router.post(
  '/students',
  asyncHandler(async (req, res) => {
    const cid = collegeId(req);
    const { name, email, branch, year } = req.body;
    if (!name || !email) throw httpError(400, 'Name and email are required');
    if (await User.findOne({ email: String(email).toLowerCase() })) throw httpError(409, 'Email already registered');
    const s = await User.create({ name, email, password: 'Student@123', role: 'student', college: cid, branch, year, avatarColor: '#14a89a' });
    res.status(201).json({ _id: s._id, name: s.name, email: s.email, message: 'Student created. Default password: Student@123' });
  })
);

router.get(
  '/trainers',
  asyncHandler(async (req, res) => {
    res.json(await User.find({ role: 'trainer', vetted: true, active: true }).sort('-rating').select('name headline expertise experience currentEmployer rating ratingCount avatarColor'));
  })
);
router.get(
  '/batches',
  asyncHandler(async (req, res) => {
    res.json(await Batch.find({ college: collegeId(req) }).sort('-createdAt').populate('trainer', 'name currentEmployer avatarColor').populate('students', 'name'));
  })
);
router.post(
  '/batches',
  asyncHandler(async (req, res) => {
    const cid = collegeId(req);
    const b = req.body;
    if (!b.title || !b.trainer) throw httpError(400, 'Title and trainer are required');
    const trainer = await User.findOne({ _id: b.trainer, role: 'trainer', vetted: true });
    if (!trainer) throw httpError(404, 'Trainer not found or not vetted');
    const batch = await Batch.create({
      title: b.title,
      skill: b.skill,
      description: b.description,
      trainer: trainer._id,
      college: cid,
      fee: Number(b.fee) || 0,
      weeks: Number(b.weeks) || 8,
      startDate: b.startDate || undefined,
      schedule: b.schedule,
      maxStudents: Number(b.maxStudents) || 30,
    });
    notify(trainer._id, 'New campus batch', `${req.user.name} created "${batch.title}" and assigned you as trainer`, 'batch');
    res.status(201).json(batch);
  })
);
// College pays training fees for a list of its students
router.post(
  '/batches/:id/enroll',
  asyncHandler(async (req, res) => {
    const cid = collegeId(req);
    const batch = await Batch.findOne({ _id: req.params.id, college: cid });
    if (!batch) throw httpError(404, 'Batch not found');
    const ids = (req.body.studentIds || []).map(String);
    if (!ids.length) throw httpError(400, 'Select at least one student');
    const valid = await User.find({ _id: { $in: ids }, role: 'student', college: cid }).select('_id name');
    const fresh = valid.filter((s) => !batch.students.some((x) => String(x) === String(s._id)));
    if (!fresh.length) throw httpError(400, 'All selected students are already enrolled');
    if (batch.students.length + fresh.length > batch.maxStudents) throw httpError(400, `Only ${batch.maxStudents - batch.students.length} seats left in this batch`);
    const total = batch.fee * fresh.length;
    if (total > 0) {
      const s = await getSettings();
      const fee = money((total * s.commissionPct) / 100);
      await debit(req.user._id, total);
      await credit(batch.trainer, total - fee);
      await Transaction.create({ type: 'training_fee', amount: total, fee, net: total - fee, from: req.user._id, to: batch.trainer, batch: batch._id, description: `Campus training fee: ${batch.title} (${fresh.length} students)` });
    }
    fresh.forEach((s) => {
      batch.students.push(s._id);
      notify(s._id, 'Enrolled by your college', `You have been enrolled in "${batch.title}"`, 'batch');
    });
    await batch.save();
    notify(batch.trainer, 'Students enrolled', `${fresh.length} students joined "${batch.title}"`, 'batch');
    res.json({ message: `${fresh.length} students enrolled`, enrolled: fresh.length });
  })
);

router.get(
  '/placements',
  asyncHandler(async (req, res) => {
    const ids = (await User.find({ role: 'student', college: collegeId(req) }).select('_id')).map((s) => s._id);
    res.json(
      await Application.find({ student: { $in: ids }, status: { $in: ['shortlisted', 'interview', 'hired'] } })
        .sort('-updatedAt')
        .populate('student', 'name branch year avatarColor')
        .populate({ path: 'job', select: 'title salary company', populate: { path: 'company', select: 'company name' } })
        .populate('referredBy', 'name')
    );
  })
);

module.exports = router;

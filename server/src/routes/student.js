const router = require('express').Router();
const { User, Batch, Project, Job, Application, Referral, Transaction } = require('../models');
const { asyncHandler, httpError, debit, credit, notify, getSettings, money, toArr } = require('../utils');

/* ----- Dashboard ----- */
router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const uid = req.user._id;
    const [batches, projects, applications, earned, referrals] = await Promise.all([
      Batch.find({ students: uid }).populate('trainer', 'name avatarColor'),
      Project.find({ assignedTo: uid }).populate('client', 'name company').sort('-updatedAt'),
      Application.find({ student: uid }).sort('-createdAt').populate({ path: 'job', populate: { path: 'company', select: 'company name' } }),
      Transaction.find({ to: uid, type: 'escrow_release' }),
      Referral.countDocuments({ student: uid }),
    ]);
    const u = req.user;
    const strengthItems = [u.headline, u.bio, u.skills && u.skills.length, u.portfolio && u.portfolio.length, u.college, u.location];
    const profileStrength = Math.round((strengthItems.filter(Boolean).length / strengthItems.length) * 100);
    const sessions = [];
    batches.forEach((b) =>
      b.sessions.forEach((s) => {
        if (!s.done && s.date && new Date(s.date) >= new Date(Date.now() - 864e5)) {
          sessions.push({ batch: b.title, topic: s.topic, date: s.date, link: s.link });
        }
      })
    );
    sessions.sort((a, b) => new Date(a.date) - new Date(b.date));
    res.json({
      stats: {
        batches: batches.length,
        activeProjects: projects.filter((p) => ['in_progress', 'submitted'].includes(p.status)).length,
        completedProjects: projects.filter((p) => p.status === 'completed').length,
        earnings: earned.reduce((s, t) => s + t.net, 0),
        applications: applications.length,
        referrals,
        wallet: u.wallet,
        rating: u.rating,
        profileStrength,
      },
      batches,
      projects: projects.slice(0, 5),
      applications: applications.slice(0, 5),
      sessions: sessions.slice(0, 5),
    });
  })
);

/* ----- Training batches ----- */
router.get(
  '/batches',
  asyncHandler(async (req, res) => {
    const batches = await Batch.find({ status: { $in: ['upcoming', 'ongoing'] } })
      .sort('startDate')
      .populate('trainer', 'name headline currentEmployer rating ratingCount avatarColor vetted')
      .populate('college', 'name');
    res.json(
      batches
        .filter((b) => b.trainer && b.trainer.vetted)
        .filter((b) => !b.college || (req.user.college && String(b.college._id) === String(req.user.college)) || String(b.students).includes(String(req.user._id)))
        .map((b) => ({ ...b.toObject(), enrolled: b.students.some((s) => String(s) === String(req.user._id)), seatsLeft: b.maxStudents - b.students.length }))
    );
  })
);
router.get(
  '/my-batches',
  asyncHandler(async (req, res) => {
    res.json(await Batch.find({ students: req.user._id }).populate('trainer', 'name headline currentEmployer avatarColor').sort('-startDate'));
  })
);
router.post(
  '/batches/:id/enroll',
  asyncHandler(async (req, res) => {
    const b = await Batch.findById(req.params.id).populate('trainer');
    if (!b || !['upcoming', 'ongoing'].includes(b.status)) throw httpError(404, 'Batch not available');
    if (b.students.some((s) => String(s) === String(req.user._id))) throw httpError(400, 'You are already enrolled');
    if (b.students.length >= b.maxStudents) throw httpError(400, 'This batch is full');
    if (b.fee > 0) {
      const s = await getSettings();
      const fee = money((b.fee * s.commissionPct) / 100);
      await debit(req.user._id, b.fee);
      await credit(b.trainer._id, b.fee - fee);
      await Transaction.create({ type: 'training_fee', amount: b.fee, fee, net: b.fee - fee, from: req.user._id, to: b.trainer._id, batch: b._id, description: `Training fee: ${b.title}` });
    }
    b.students.push(req.user._id);
    await b.save();
    notify(b.trainer._id, 'New enrolment', `${req.user.name} joined "${b.title}"`, 'batch');
    res.json({ message: 'Enrolled successfully' });
  })
);

/* ----- Freelance / internship projects ----- */
router.get(
  '/projects',
  asyncHandler(async (req, res) => {
    const projects = await Project.find({ status: 'open' }).sort('-createdAt').populate('client', 'name company rating industry');
    res.json(
      projects.map((p) => {
        const mine = p.proposals.find((x) => String(x.student) === String(req.user._id));
        const o = p.toObject();
        o.proposalCount = p.proposals.length;
        o.myProposal = mine ? { bid: mine.bid, status: mine.status } : null;
        delete o.proposals;
        return o;
      })
    );
  })
);
router.post(
  '/projects/:id/proposals',
  asyncHandler(async (req, res) => {
    const p = await Project.findById(req.params.id);
    if (!p || p.status !== 'open') throw httpError(404, 'Project is not open');
    if (p.proposals.some((x) => String(x.student) === String(req.user._id))) throw httpError(400, 'You already sent a proposal');
    const bid = Number(req.body.bid);
    if (!(bid > 0)) throw httpError(400, 'Enter a valid bid amount');
    if (!req.body.coverLetter) throw httpError(400, 'Please write a short cover letter');
    p.proposals.push({ student: req.user._id, coverLetter: req.body.coverLetter, bid });
    await p.save();
    notify(p.client, 'New proposal', `${req.user.name} applied to "${p.title}"`, 'proposal');
    res.status(201).json({ message: 'Proposal sent' });
  })
);
router.get(
  '/my-projects',
  asyncHandler(async (req, res) => {
    const uid = req.user._id;
    const projects = await Project.find({ $or: [{ assignedTo: uid }, { 'proposals.student': uid }] })
      .sort('-updatedAt')
      .populate('client', 'name company');
    res.json(
      projects.map((p) => {
        const o = p.toObject();
        const mine = p.proposals.find((x) => String(x.student) === String(uid));
        o.myProposal = mine ? { bid: mine.bid, status: mine.status } : null;
        o.isMine = !!p.assignedTo && String(p.assignedTo) === String(uid);
        delete o.proposals;
        return o;
      })
    );
  })
);
router.post(
  '/projects/:id/submit',
  asyncHandler(async (req, res) => {
    const p = await Project.findOne({ _id: req.params.id, assignedTo: req.user._id });
    if (!p) throw httpError(404, 'Project not found');
    if (!['in_progress'].includes(p.status)) throw httpError(400, 'This project is not accepting submissions right now');
    if (!req.body.link) throw httpError(400, 'Please add a link to your work (GitHub, Drive, demo...)');
    p.submission = { link: req.body.link, note: req.body.note, submittedAt: new Date() };
    p.status = 'submitted';
    await p.save();
    notify(p.client, 'Work submitted', `${req.user.name} submitted "${p.title}" for approval`, 'project');
    res.json({ message: 'Submitted for approval. Payment is released from escrow once approved.' });
  })
);

/* ----- Jobs ----- */
router.get(
  '/jobs',
  asyncHandler(async (req, res) => {
    const [jobs, apps] = await Promise.all([
      Job.find({ status: 'open' }).sort('-createdAt').populate('company', 'company name industry rating'),
      Application.find({ student: req.user._id }),
    ]);
    res.json(jobs.map((j) => ({ ...j.toObject(), applied: apps.some((a) => String(a.job) === String(j._id)) })));
  })
);
router.post(
  '/jobs/:id/apply',
  asyncHandler(async (req, res) => {
    const job = await Job.findById(req.params.id);
    if (!job || job.status !== 'open') throw httpError(404, 'Job is closed');
    if (await Application.findOne({ job: job._id, student: req.user._id })) throw httpError(400, 'You already applied');
    await Application.create({ job: job._id, student: req.user._id, note: req.body.note });
    notify(job.company, 'New application', `${req.user.name} applied for ${job.title}`, 'job');
    res.status(201).json({ message: 'Application sent' });
  })
);
router.get(
  '/applications',
  asyncHandler(async (req, res) => {
    res.json(
      await Application.find({ student: req.user._id })
        .sort('-createdAt')
        .populate({ path: 'job', populate: { path: 'company', select: 'company name' } })
        .populate('referredBy', 'name')
    );
  })
);

router.get(
  '/referrals',
  asyncHandler(async (req, res) => {
    res.json(await Referral.find({ student: req.user._id }).sort('-createdAt').populate('trainer', 'name').populate({ path: 'job', populate: { path: 'company', select: 'company name' } }));
  })
);

module.exports = router;

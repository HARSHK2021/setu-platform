const router = require('express').Router();
const { User, Project, Job, Application, Referral, Transaction } = require('../models');
const { asyncHandler, httpError, debit, credit, notify, getSettings, money, toArr } = require('../utils');

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const uid = req.user._id;
    const [projects, jobs] = await Promise.all([Project.find({ client: uid }), Job.find({ company: uid })]);
    const apps = await Application.find({ job: { $in: jobs.map((j) => j._id) } }).populate('student', 'name avatarColor').populate('job', 'title').sort('-createdAt');
    const spent = await Transaction.aggregate([{ $match: { from: uid, type: { $in: ['escrow_release', 'referral_fee'] } } }, { $group: { _id: null, t: { $sum: '$amount' } } }]);
    res.json({
      stats: {
        openProjects: projects.filter((p) => p.status === 'open').length,
        activeProjects: projects.filter((p) => ['in_progress', 'submitted'].includes(p.status)).length,
        completedProjects: projects.filter((p) => p.status === 'completed').length,
        awaitingApproval: projects.filter((p) => p.status === 'submitted').length,
        escrowHeld: projects.filter((p) => p.escrowStatus === 'funded').reduce((s, p) => s + p.escrowAmount, 0),
        openJobs: jobs.filter((j) => j.status === 'open').length,
        applicants: apps.length,
        hired: apps.filter((a) => a.status === 'hired').length,
        totalSpent: spent[0] ? spent[0].t : 0,
        wallet: req.user.wallet,
      },
      pipeline: ['applied', 'shortlisted', 'interview', 'hired', 'rejected'].map((s) => ({ label: s, value: apps.filter((a) => a.status === s).length })),
      recentApplicants: apps.slice(0, 6),
      pendingApproval: projects.filter((p) => p.status === 'submitted').map((p) => ({ _id: p._id, title: p.title, escrowAmount: p.escrowAmount })),
    });
  })
);

/* ----- Projects ----- */
router.get(
  '/projects',
  asyncHandler(async (req, res) => {
    res.json(
      await Project.find({ client: req.user._id })
        .sort('-createdAt')
        .populate('proposals.student', 'name skills rating ratingCount avatarColor headline')
        .populate('assignedTo', 'name rating avatarColor')
    );
  })
);
router.post(
  '/projects',
  asyncHandler(async (req, res) => {
    const b = req.body;
    if (!b.title || !(Number(b.budget) > 0)) throw httpError(400, 'Title and a budget greater than 0 are required');
    const p = await Project.create({
      title: b.title,
      description: b.description,
      skills: toArr(b.skills),
      budget: Number(b.budget),
      deadline: b.deadline || undefined,
      type: b.type === 'internship' ? 'internship' : 'freelance',
      client: req.user._id,
    });
    res.status(201).json(p);
  })
);
router.put(
  '/projects/:id',
  asyncHandler(async (req, res) => {
    const p = await Project.findOne({ _id: req.params.id, client: req.user._id });
    if (!p) throw httpError(404, 'Project not found');
    if (p.status !== 'open') throw httpError(400, 'Only open projects can be edited');
    ['title', 'description'].forEach((k) => req.body[k] !== undefined && (p[k] = req.body[k]));
    if (req.body.budget !== undefined) p.budget = Number(req.body.budget);
    if (req.body.skills !== undefined) p.skills = toArr(req.body.skills);
    if (req.body.status === 'cancelled') p.status = 'cancelled';
    await p.save();
    res.json(p);
  })
);
// Accept a proposal and fund escrow
router.post(
  '/projects/:id/proposals/:pid/accept',
  asyncHandler(async (req, res) => {
    const p = await Project.findOne({ _id: req.params.id, client: req.user._id });
    if (!p) throw httpError(404, 'Project not found');
    if (p.status !== 'open') throw httpError(400, 'Project is not open');
    const prop = p.proposals.id(req.params.pid);
    if (!prop) throw httpError(404, 'Proposal not found');
    await debit(req.user._id, prop.bid);
    prop.status = 'accepted';
    p.proposals.forEach((x) => {
      if (String(x._id) !== String(prop._id) && x.status === 'pending') x.status = 'rejected';
    });
    p.assignedTo = prop.student;
    p.status = 'in_progress';
    p.escrowStatus = 'funded';
    p.escrowAmount = prop.bid;
    await p.save();
    await Transaction.create({ type: 'escrow_fund', amount: prop.bid, net: prop.bid, from: req.user._id, project: p._id, description: `Escrow funded: ${p.title}` });
    p.proposals.forEach((x) => {
      if (String(x._id) === String(prop._id)) notify(x.student, 'Proposal accepted! 🎉', `You got "${p.title}". Money is safely held in escrow.`, 'project');
      else notify(x.student, 'Proposal update', `"${p.title}" was awarded to another applicant`, 'project');
    });
    res.json(p);
  })
);
// Approve work and release escrow
router.post(
  '/projects/:id/approve',
  asyncHandler(async (req, res) => {
    const p = await Project.findOne({ _id: req.params.id, client: req.user._id });
    if (!p) throw httpError(404, 'Project not found');
    if (p.status !== 'submitted') throw httpError(400, 'Nothing to approve - the student has not submitted work yet');
    const s = await getSettings();
    const fee = money((p.escrowAmount * s.commissionPct) / 100);
    const net = money(p.escrowAmount - fee);
    await credit(p.assignedTo, net);
    p.status = 'completed';
    p.escrowStatus = 'released';
    await p.save();
    await Transaction.create({ type: 'escrow_release', amount: p.escrowAmount, fee, net, from: req.user._id, to: p.assignedTo, project: p._id, description: `Escrow released: ${p.title}` });
    notify(p.assignedTo, 'Payment released 💰', `₹${net} was added to your wallet for "${p.title}"`, 'payment');
    res.json(p);
  })
);
router.post(
  '/projects/:id/revision',
  asyncHandler(async (req, res) => {
    const p = await Project.findOne({ _id: req.params.id, client: req.user._id });
    if (!p || p.status !== 'submitted') throw httpError(400, 'No submitted work to send back');
    if (!req.body.feedback) throw httpError(400, 'Please explain what needs to change');
    p.status = 'in_progress';
    p.feedback = req.body.feedback;
    await p.save();
    notify(p.assignedTo, 'Revision requested', `${p.title}: ${req.body.feedback}`, 'project');
    res.json(p);
  })
);

/* ----- Jobs ----- */
router.get(
  '/jobs',
  asyncHandler(async (req, res) => {
    const jobs = await Job.find({ company: req.user._id }).sort('-createdAt');
    const counts = await Application.aggregate([{ $match: { job: { $in: jobs.map((j) => j._id) } } }, { $group: { _id: '$job', n: { $sum: 1 } } }]);
    res.json(jobs.map((j) => ({ ...j.toObject(), applicants: (counts.find((c) => String(c._id) === String(j._id)) || {}).n || 0 })));
  })
);
router.post(
  '/jobs',
  asyncHandler(async (req, res) => {
    const b = req.body;
    if (!b.title) throw httpError(400, 'Job title is required');
    const job = await Job.create({
      company: req.user._id,
      title: b.title,
      description: b.description,
      skills: toArr(b.skills),
      location: b.location,
      salary: b.salary,
      jobType: b.jobType || 'full-time',
      experience: b.experience || 'Fresher',
    });
    res.status(201).json(job);
  })
);
router.put(
  '/jobs/:id',
  asyncHandler(async (req, res) => {
    const job = await Job.findOne({ _id: req.params.id, company: req.user._id });
    if (!job) throw httpError(404, 'Job not found');
    if (req.body.status) job.status = req.body.status;
    ['title', 'description', 'location', 'salary'].forEach((k) => req.body[k] !== undefined && (job[k] = req.body[k]));
    await job.save();
    res.json(job);
  })
);
router.get(
  '/jobs/:id/applications',
  asyncHandler(async (req, res) => {
    const job = await Job.findOne({ _id: req.params.id, company: req.user._id });
    if (!job) throw httpError(404, 'Job not found');
    res.json(
      await Application.find({ job: job._id })
        .sort('-createdAt')
        .populate({ path: 'student', select: 'name email skills rating ratingCount branch year portfolio headline avatarColor college', populate: { path: 'college', select: 'name' } })
        .populate('referredBy', 'name')
    );
  })
);
const REF_STATUS = { applied: 'pending', shortlisted: 'accepted', interview: 'accepted', hired: 'hired', rejected: 'rejected' };
router.put(
  '/applications/:id',
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!REF_STATUS[status]) throw httpError(400, 'Invalid status');
    const app = await Application.findById(req.params.id).populate('job');
    if (!app || String(app.job.company) !== String(req.user._id)) throw httpError(404, 'Application not found');
    if (app.status === 'hired') throw httpError(400, 'This candidate is already hired');
    const referral = await Referral.findOne({ application: app._id });
    if (status === 'hired' && referral) {
      // hiring company pays the referral fee: trainer gets a share, Setu keeps the rest
      const s = await getSettings();
      const trainerCut = money((s.referralFee * s.trainerSharePct) / 100);
      await debit(req.user._id, s.referralFee);
      await credit(referral.trainer, trainerCut);
      await Transaction.create({
        type: 'referral_fee',
        amount: s.referralFee,
        fee: s.referralFee - trainerCut,
        net: trainerCut,
        from: req.user._id,
        to: referral.trainer,
        description: `Referral fee for hire: ${app.job.title}`,
      });
      referral.feePaid = trainerCut;
      notify(referral.trainer, 'Referral hired! 🎉', `Your referral was hired. ₹${trainerCut} added to your wallet.`, 'payment');
    }
    app.status = status;
    await app.save();
    if (referral) {
      referral.status = REF_STATUS[status];
      await referral.save();
    }
    notify(app.student, 'Application update', `Your application for ${app.job.title} is now: ${status}`, 'job');
    res.json(app);
  })
);

/* ----- Talent search ----- */
router.get(
  '/talent',
  asyncHandler(async (req, res) => {
    const q = { role: 'student', active: true };
    if (req.query.skill) q.skills = new RegExp(String(req.query.skill).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const students = await User.find(q).sort('-rating').limit(60).populate('college', 'name tier').select('name headline skills rating ratingCount college branch year portfolio avatarColor');
    const done = await Project.aggregate([{ $match: { status: 'completed' } }, { $group: { _id: '$assignedTo', n: { $sum: 1 } } }]);
    res.json(students.map((s) => ({ ...s.toObject(), completedProjects: (done.find((d) => String(d._id) === String(s._id)) || {}).n || 0 })));
  })
);

module.exports = router;

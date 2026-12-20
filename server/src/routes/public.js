const router = require('express').Router();
const { User, College, Project, Transaction, Job } = require('../models');
const { asyncHandler } = require('../utils');

router.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const [students, trainers, companies, colleges, completed, jobs, paid] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'trainer', vetted: true }),
      User.countDocuments({ role: 'company' }),
      College.countDocuments({ verified: true }),
      Project.countDocuments({ status: 'completed' }),
      Job.countDocuments({ status: 'open' }),
      Transaction.aggregate([{ $match: { type: 'escrow_release' } }, { $group: { _id: null, total: { $sum: '$net' } } }]),
    ]);
    res.json({ students, trainers, companies, colleges, completedProjects: completed, openJobs: jobs, paidToStudents: paid[0]?.total || 0 });
  })
);

// Used by the registration form
router.get(
  '/colleges',
  asyncHandler(async (req, res) => {
    res.json(await College.find().sort('name').select('name city state tier verified'));
  })
);

router.get(
  '/trainers',
  asyncHandler(async (req, res) => {
    res.json(
      await User.find({ role: 'trainer', vetted: true, active: true })
        .sort('-rating')
        .limit(8)
        .select('name headline expertise experience currentEmployer rating ratingCount avatarColor')
    );
  })
);

module.exports = router;

const router = require('express').Router();
const jwt = require('jsonwebtoken');
const { User, College } = require('../models');
const { asyncHandler, httpError, toArr } = require('../utils');
const { protect } = require('../middleware/auth');

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const colors = ['#2457a7', '#14a89a', '#4c4fb5', '#e07a5f', '#f2a541', '#16224b'];

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const b = req.body;
    if (!b.name || !b.email || !b.password || !b.role) throw httpError(400, 'Name, email, password and role are required');
    if (!['student', 'trainer', 'company', 'college'].includes(b.role)) throw httpError(400, 'Invalid role');
    if (String(b.password).length < 6) throw httpError(400, 'Password must be at least 6 characters');
    if (await User.findOne({ email: String(b.email).toLowerCase() })) throw httpError(409, 'Email already registered');

    const data = {
      name: b.name,
      email: b.email,
      password: b.password,
      role: b.role,
      phone: b.phone,
      location: b.city,
      avatarColor: colors[Math.floor(Math.random() * colors.length)],
    };
    if (b.role === 'student') {
      data.college = b.collegeId || undefined;
      data.branch = b.branch;
      data.year = b.year;
    }
    if (b.role === 'trainer') {
      data.expertise = toArr(b.expertise);
      data.experience = Number(b.experience) || 0;
      data.currentEmployer = b.currentEmployer;
    }
    if (b.role === 'company') {
      data.company = b.company || b.name;
      data.industry = b.industry;
    }
    if (b.role === 'college') {
      const col = await College.create({ name: b.collegeName || b.name, city: b.city, contactEmail: b.email });
      data.college = col._id;
    }
    const user = await User.create(data);
    const full = await User.findById(user._id).populate('college');
    res.status(201).json({ token: sign(user._id), user: full });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) throw httpError(400, 'Email and password are required');
    const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
    if (!user || !(await user.matchPassword(password))) throw httpError(401, 'Invalid email or password');
    if (!user.active) throw httpError(403, 'This account has been disabled');
    const full = await User.findById(user._id).populate('college');
    res.json({ token: sign(user._id), user: full });
  })
);

router.get(
  '/me',
  protect,
  asyncHandler(async (req, res) => {
    res.json(await User.findById(req.user._id).populate('college'));
  })
);

const EDITABLE = ['name', 'phone', 'headline', 'bio', 'location', 'branch', 'year', 'company', 'industry', 'website', 'currentEmployer', 'experience'];
router.put(
  '/me',
  protect,
  asyncHandler(async (req, res) => {
    const u = req.user;
    EDITABLE.forEach((k) => {
      if (req.body[k] !== undefined) u[k] = req.body[k];
    });
    if (req.body.skills !== undefined) u.skills = toArr(req.body.skills);
    if (req.body.expertise !== undefined && u.role === 'trainer') u.expertise = toArr(req.body.expertise);
    if (Array.isArray(req.body.portfolio)) {
      u.portfolio = req.body.portfolio.filter((p) => p && p.title).map((p) => ({ title: p.title, link: p.link }));
    }
    await u.save();
    res.json(await User.findById(u._id).populate('college'));
  })
);

router.put(
  '/password',
  protect,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) throw httpError(400, 'New password must be at least 6 characters');
    const u = await User.findById(req.user._id).select('+password');
    if (!(await u.matchPassword(currentPassword || ''))) throw httpError(400, 'Current password is incorrect');
    u.password = newPassword;
    await u.save();
    res.json({ message: 'Password updated' });
  })
);

module.exports = router;

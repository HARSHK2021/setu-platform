const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { Schema } = mongoose;
const ref = (m) => ({ type: Schema.Types.ObjectId, ref: m });

/* ---------- User (student | trainer | company | college | admin) ---------- */
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['student', 'college', 'trainer', 'company', 'admin'], required: true },
    phone: String,
    avatarColor: { type: String, default: '#2457a7' },
    headline: String,
    bio: String,
    location: String,
    skills: [String],
    // student
    college: ref('College'),
    branch: String,
    year: String,
    portfolio: [{ title: String, link: String }],
    // company
    company: String,
    industry: String,
    website: String,
    // trainer
    expertise: [String],
    experience: Number,
    currentEmployer: String,
    vetted: { type: Boolean, default: false },
    // shared
    rating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    wallet: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});
userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

/* ---------- College ---------- */
const collegeSchema = new Schema(
  {
    name: { type: String, required: true },
    city: String,
    state: String,
    tier: { type: String, default: 'Tier-3' },
    contactEmail: String,
    verified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

/* ---------- Training batch ---------- */
const sessionSchema = new Schema({
  topic: String,
  date: Date,
  link: String,
  done: { type: Boolean, default: false },
});
const batchSchema = new Schema(
  {
    title: { type: String, required: true },
    skill: String,
    description: String,
    trainer: { ...ref('User'), required: true },
    college: ref('College'),
    students: [ref('User')],
    fee: { type: Number, default: 0 },
    weeks: { type: Number, default: 8 },
    startDate: Date,
    schedule: String,
    maxStudents: { type: Number, default: 30 },
    status: { type: String, enum: ['upcoming', 'ongoing', 'completed'], default: 'upcoming' },
    sessions: [sessionSchema],
  },
  { timestamps: true }
);

/* ---------- Freelance / internship project with escrow ---------- */
const proposalSchema = new Schema(
  {
    student: ref('User'),
    coverLetter: String,
    bid: Number,
    status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
  },
  { timestamps: true }
);
const projectSchema = new Schema(
  {
    title: { type: String, required: true },
    description: String,
    skills: [String],
    budget: { type: Number, required: true },
    deadline: Date,
    type: { type: String, enum: ['freelance', 'internship'], default: 'freelance' },
    client: { ...ref('User'), required: true },
    status: { type: String, enum: ['open', 'in_progress', 'submitted', 'completed', 'cancelled'], default: 'open' },
    assignedTo: ref('User'),
    proposals: [proposalSchema],
    escrowStatus: { type: String, enum: ['none', 'funded', 'released'], default: 'none' },
    escrowAmount: { type: Number, default: 0 },
    submission: { link: String, note: String, submittedAt: Date },
    feedback: String,
  },
  { timestamps: true }
);

/* ---------- Money movements ---------- */
const transactionSchema = new Schema(
  {
    type: {
      type: String,
      enum: ['topup', 'withdrawal', 'escrow_fund', 'escrow_release', 'training_fee', 'referral_fee'],
      required: true,
    },
    amount: { type: Number, required: true }, // gross amount moved
    fee: { type: Number, default: 0 }, // Setu's cut
    net: { type: Number, default: 0 }, // what the receiver gets
    from: ref('User'),
    to: ref('User'),
    project: ref('Project'),
    batch: ref('Batch'),
    description: String,
    status: { type: String, default: 'success' },
  },
  { timestamps: true }
);

/* ---------- Jobs, applications, referrals ---------- */
const jobSchema = new Schema(
  {
    company: { ...ref('User'), required: true },
    title: { type: String, required: true },
    description: String,
    skills: [String],
    location: String,
    salary: String,
    jobType: { type: String, enum: ['full-time', 'part-time', 'internship', 'contract'], default: 'full-time' },
    experience: { type: String, default: 'Fresher' },
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
  },
  { timestamps: true }
);
const applicationSchema = new Schema(
  {
    job: { ...ref('Job'), required: true },
    student: { ...ref('User'), required: true },
    referredBy: ref('User'),
    status: { type: String, enum: ['applied', 'shortlisted', 'interview', 'hired', 'rejected'], default: 'applied' },
    note: String,
  },
  { timestamps: true }
);
applicationSchema.index({ job: 1, student: 1 }, { unique: true });

const referralSchema = new Schema(
  {
    trainer: { ...ref('User'), required: true },
    student: { ...ref('User'), required: true },
    job: { ...ref('Job'), required: true },
    application: ref('Application'),
    note: String,
    status: { type: String, enum: ['pending', 'accepted', 'hired', 'rejected'], default: 'pending' },
    feePaid: { type: Number, default: 0 },
  },
  { timestamps: true }
);

/* ---------- Reviews, notifications, settings ---------- */
const reviewSchema = new Schema(
  {
    from: { ...ref('User'), required: true },
    to: { ...ref('User'), required: true },
    project: ref('Project'),
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: String,
  },
  { timestamps: true }
);
const notificationSchema = new Schema(
  {
    user: { ...ref('User'), required: true },
    title: String,
    message: String,
    type: { type: String, default: 'info' },
    link: String,
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);
const settingSchema = new Schema({
  commissionPct: { type: Number, default: 10 }, // on projects & training fees
  referralFee: { type: Number, default: 5000 }, // paid by hiring company
  trainerSharePct: { type: Number, default: 80 }, // trainer's share of referral fee
});

module.exports = {
  User: mongoose.model('User', userSchema),
  College: mongoose.model('College', collegeSchema),
  Batch: mongoose.model('Batch', batchSchema),
  Project: mongoose.model('Project', projectSchema),
  Transaction: mongoose.model('Transaction', transactionSchema),
  Job: mongoose.model('Job', jobSchema),
  Application: mongoose.model('Application', applicationSchema),
  Referral: mongoose.model('Referral', referralSchema),
  Review: mongoose.model('Review', reviewSchema),
  Notification: mongoose.model('Notification', notificationSchema),
  Setting: mongoose.model('Setting', settingSchema),
};

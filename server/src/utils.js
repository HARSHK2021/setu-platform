const { User, Notification, Setting } = require('./models');

exports.asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

exports.httpError = (status, message) => {
  const e = new Error(message);
  e.status = status;
  return e;
};

exports.money = (n) => Math.round(Number(n) * 100) / 100;

exports.toArr = (v) => {
  if (Array.isArray(v)) return v.map((s) => String(s).trim()).filter(Boolean);
  if (typeof v === 'string') return v.split(',').map((s) => s.trim()).filter(Boolean);
  return [];
};

exports.notify = (user, title, message, type = 'info', link = '') =>
  Notification.create({ user, title, message, type, link }).catch(() => {});

exports.getSettings = async () => {
  let s = await Setting.findOne();
  if (!s) s = await Setting.create({});
  return s;
};

// Debit only succeeds when the balance is sufficient (atomic).
exports.debit = async (userId, amount) => {
  const u = await User.findOneAndUpdate(
    { _id: userId, wallet: { $gte: amount } },
    { $inc: { wallet: -amount } },
    { new: true }
  );
  if (!u) throw exports.httpError(400, 'Insufficient wallet balance. Please top up your wallet first.');
  return u;
};

exports.credit = (userId, amount) => User.findByIdAndUpdate(userId, { $inc: { wallet: amount } }, { new: true });

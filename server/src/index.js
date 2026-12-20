require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/error');
const { User } = require('./models');
const { protect, authorize } = require('./middleware/auth');

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'dev-secret-change-me';
  console.warn('JWT_SECRET not set - using an insecure development secret.');
}

const app = express();

// CORS: allow configured origins (comma-separated CLIENT_URL) or all origins in dev.
// vercel.json also sets CORS headers at the edge for production — Express handles local dev.
const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((o) => o.trim())
  : null;

app.use(
  cors({
    origin: allowedOrigins
      ? (origin, cb) => {
          if (!origin) return cb(null, true); // curl / Postman / server-to-server
          if (allowedOrigins.includes(origin)) return cb(null, true);
          cb(new Error(`CORS: origin ${origin} not allowed`));
        }
      : true,
    credentials: true,
  })
);

// Handle preflight for all routes explicitly
app.options('*', cors());

app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/public', require('./routes/public'));
app.use('/api/common', protect, require('./routes/common'));
app.use('/api/student', protect, authorize('student'), require('./routes/student'));
app.use('/api/trainer', protect, authorize('trainer'), require('./routes/trainer'));
app.use('/api/company', protect, authorize('company'), require('./routes/company'));
app.use('/api/college', protect, authorize('college'), require('./routes/college'));
app.use('/api/admin', protect, authorize('admin'), require('./routes/admin'));

app.use(notFound);
app.use(errorHandler);

let dbReady = false;

async function ensureDB() {
  if (!dbReady) {
    await connectDB();
    if (process.env.AUTO_SEED !== 'false' && (await User.countDocuments()) === 0) {
      console.log('Empty database - seeding demo data...');
      await require('./seed').seedData();
    }
    dbReady = true;
  }
}

// Serverless export (Vercel)
module.exports = async (req, res) => {
  try {
    await ensureDB();
  } catch (err) {
    console.error('DB connection failed:', err.message);
    return res.status(500).json({ message: 'Database connection failed' });
  }
  return app(req, res);
};

// Traditional server (local dev, Render, Railway, etc.)
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  ensureDB()
    .then(() => {
      app.listen(PORT, () => console.log(`Setu API running on http://localhost:${PORT}`));
    })
    .catch((err) => {
      console.error('Failed to start server:', err.message);
      process.exit(1);
    });
}

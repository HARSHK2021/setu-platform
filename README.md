# Setu: Bridging the Gap

**Learn. Work. Get hired.** One network for students, colleges, trainers and companies.

Setu is a full-stack MERN platform built from the Setu pitch deck. Students learn from vetted MNC trainers, do paid freelance/internship work protected by **escrow**, get **referred** by trainers and get **hired** by companies. Colleges bring students and trust, and everything runs on one profile, one place and one trusted payment system.

| Layer     | Tech                                                         |
| --------- | ------------------------------------------------------------ |
| Frontend  | React 18, Vite, React Router 6, Axios, hand-written responsive CSS |
| Backend   | Node.js, Express 4, JWT auth, bcrypt                         |
| Database  | MongoDB with Mongoose 8                                      |

---

## Quick start

### Prerequisites
- Node.js 18+ (20 or 22 recommended)
- MongoDB running locally (`mongodb://127.0.0.1:27017`) **or** a free MongoDB Atlas connection string

### 1. Install
```bash
cd setu-platform
npm install                # installs the root helper (concurrently)
npm run install-all        # installs server + client dependencies
```

### 2. Configure the server
```bash
cd server
cp .env.example .env       # then edit MONGO_URI / JWT_SECRET if needed
cd ..
```

### 3. Run everything
```bash
npm run dev
```
- API: http://localhost:5000 (health check: `/api/health`)
- App: http://localhost:5173

On first start with an empty database the server **automatically seeds demo data**. To reset the demo data at any time run `npm run seed`.

> Prefer two terminals? Run `npm run dev` inside `server/` and inside `client/`.

### Production build
```bash
npm run build                          # builds client/dist
cd server && npm start                 # API only; serve client/dist with any static host
```
Set `VITE_API_URL` (e.g. `https://api.example.com/api`) when building the client for a separate API domain, and set `CLIENT_URL` on the server for CORS.

---

## Demo accounts

Password for **all** demo accounts: `Password@123`

| Role    | Email                      | What you will see                                              |
| ------- | -------------------------- | -------------------------------------------------------------- |
| Student | `student@setu.demo`        | Anita Reddy: batches, an active escrow project, a referral     |
| Trainer | `trainer@setu.demo`        | Priya Sharma: batches, students, referrals and earnings        |
| Company | `company@setu.demo`        | TechNova: a project awaiting approval, jobs, applicants        |
| College | `college@setu.demo`        | SVIT Anantapur: students, campus batches, placements           |
| Admin   | `admin@setu.demo`          | Vetting queue, revenue, transactions, settings                 |

More seeded users: `rahul@student.setu.demo`, `sahil@student.setu.demo`, `arjun@trainer.setu.demo`, `sneha@trainer.setu.demo`, `karan@trainer.setu.demo` (unvetted, for admin to approve), `rohit@company.setu.demo`, `ananya@company.setu.demo`, `college2@setu.demo`, `college3@setu.demo` and more. Demo data includes 3 colleges, 12 students, 4 trainers, 3 companies, 5 batches, 6 projects, 6 jobs, applications, referrals, reviews, transactions and notifications.

The landing page has one-click login buttons for every role.

---

## Features by role

### Student
- Dashboard: batches, active projects, earnings, applications, upcoming classes, profile strength
- Browse and enrol in training batches (fee paid from wallet, seat limits enforced)
- Find freelance/internship projects and send proposals with a bid
- My Work: delivery status, **submit work**, see escrow status, rate the client
- Browse and apply for jobs; track applications and who referred you
- Profile with skills and portfolio

### Trainer
- Dashboard: earnings by month, batches, upcoming classes, referrals
- Create batches (only after admin **vetting**), schedule weekly classes, mark classes done, start/complete batches
- See students in your batches and **refer** them to open jobs
- **Earn twice**: training fees from Setu and a referral fee from the hiring company when a referred student is hired

### Company
- Post freelance/internship projects, review proposals, **accept and fund escrow**
- Approve submitted work to **release escrow**, or request changes
- Post jobs, manage a hiring pipeline (applied, shortlisted, interview, hired, rejected)
- Referred candidates are flagged; hiring one automatically pays the referral fee
- Talent search by skill, with ratings and delivered projects; rate students after completion

### College
- Dashboard: students, enrolment, placement rate, journey funnel
- Add student accounts, search the campus roster
- Create campus training batches by choosing a vetted trainer, and **bulk-enrol** students (paid from the college wallet)
- Placements view: shortlists, interviews and hires of your students

### Admin
- Platform revenue, GMV, escrow held, revenue by stream and month
- **Vet trainers**, verify colleges, enable/disable any account
- Full transaction ledger with filters
- Configure the revenue model: commission %, referral fee and trainer share

### Platform-wide
- JWT authentication with **role-protected routes** on both frontend and backend
- Wallet: top-up (demo gateway), withdraw, transaction history
- Escrow ledger: client pays into escrow, student gets paid on approval, Setu commission is recorded on each release
- Ratings and reviews (update user rating averages)
- In-app notifications with unread counts
- Responsive, mobile-friendly UI with sidebar navigation

---

## How the money flows

1. **Training fee**: student (or college) pays the batch fee; trainer receives fee minus Setu commission.
2. **Project escrow**: the company accepts a proposal, the bid is debited from the company wallet and held (`escrow_fund`). When the company approves, the student receives bid minus commission (`escrow_release`).
3. **Referral fee**: when a company marks a referred candidate as hired, the company pays the configured referral fee; the trainer gets their share and Setu keeps the rest (`referral_fee`).

Defaults (editable by admin): commission **10%**, referral fee **₹5,000**, trainer share **80%**. Payments use a simulated wallet. No real payment gateway is connected (see "Going to production").

---

## Project structure

```
setu-platform/
├── package.json            root scripts (dev, install-all, seed, build)
├── server/
│   ├── .env.example
│   └── src/
│       ├── index.js        Express app, route mounting, auto-seed
│       ├── models.js       User, College, Batch, Project, Transaction, Job,
│       │                   Application, Referral, Review, Notification, Setting
│       ├── seed.js         demo data (run with `npm run seed`)
│       ├── utils.js        wallet debit/credit, notifications, settings helpers
│       ├── middleware/     auth (JWT + role guard), error handler
│       └── routes/         auth, public, common, student, trainer,
│                           company, college, admin
└── client/
    ├── vite.config.js      dev proxy: /api -> http://localhost:5000
    └── src/
        ├── App.jsx         routes + protected role routes
        ├── context/        AuthContext
        ├── components/     Layout (sidebar/topbar), ui kit
        └── pages/          Landing, Auth, Shared (wallet/profile/notifications),
                            Student, Trainer, Company, College, Admin
```

---

## API overview

All endpoints are under `/api`. Protected routes need `Authorization: Bearer <token>`.

| Area      | Base path        | Access        | Highlights |
| --------- | ---------------- | ------------- | ---------- |
| Auth      | `/auth`          | public/any    | `POST /register`, `POST /login`, `GET/PUT /me`, `PUT /password` |
| Public    | `/public`        | public        | `GET /stats`, `/colleges`, `/trainers` |
| Common    | `/common`        | logged in     | notifications, `GET /wallet`, `POST /wallet/topup`, `/wallet/withdraw`, reviews, `GET /users/:id` |
| Student   | `/student`       | student       | `/dashboard`, `/batches`, `/batches/:id/enroll`, `/projects`, `/projects/:id/proposals`, `/my-projects`, `/projects/:id/submit`, `/jobs`, `/jobs/:id/apply`, `/applications`, `/referrals` |
| Trainer   | `/trainer`       | trainer       | `/dashboard`, `/batches` (+ sessions), `/students`, `/jobs`, `/referrals` |
| Company   | `/company`       | company       | `/dashboard`, `/projects` (+ `/proposals/:pid/accept`, `/approve`, `/revision`), `/jobs`, `/jobs/:id/applications`, `/applications/:id`, `/talent` |
| College   | `/college`       | college       | `/dashboard`, `/students`, `/trainers`, `/batches`, `/batches/:id/enroll`, `/placements` |
| Admin     | `/admin`         | admin         | `/dashboard`, `/users`, `/users/:id/vet`, `/users/:id/toggle`, `/colleges`, `/colleges/:id/verify`, `/transactions`, `/settings` |

Quick test:
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student@setu.demo","password":"Password@123"}'
```

---

## Try the full flow (5 minutes)

1. **Company** (`company@setu.demo`): open *Projects & Escrow* and approve the submitted "REST API for appointment booking" (releases ₹12,000 from escrow).
2. **Student** (`student@setu.demo`): *Find Projects*, send a proposal on a project.
3. **Company**: *Proposals*, then **Accept & fund escrow**.
4. **Student**: *My Work*, then **Submit work**.
5. **Company**: **Approve & release**. The student's wallet is credited minus commission.
6. **Trainer** (`trainer@setu.demo`): *Students*, then refer a student to a job.
7. **Company**: *Jobs & Hiring*, open applicants, click **Hire**. The trainer receives the referral fee.
8. **Admin** (`admin@setu.demo`): see revenue, vet `karan@trainer.setu.demo`, change commission.

---

## Going to production

This is a complete working application, but before real use you should:
- Replace the simulated wallet with a real payment gateway and escrow provider (Razorpay, Cashfree, Stripe Connect). `server/src/utils.js` and the escrow routes are the integration points.
- Set a strong `JWT_SECRET`, restrict `CLIENT_URL`, serve over HTTPS.
- Add rate limiting, email verification and password reset, and file uploads for deliverables/resumes.
- Add automated tests and a CI pipeline.

## Troubleshooting
- **`MongoServerSelectionError`**: MongoDB is not running or `MONGO_URI` is wrong.
- **Demo login fails**: the database was not seeded. Run `npm run seed`.
- **Port in use**: change `PORT` in `server/.env` and update the proxy target in `client/vite.config.js`.

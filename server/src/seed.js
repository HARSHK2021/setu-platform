require('dotenv').config();
const mongoose = require('mongoose');
const M = require('./models');

const PASSWORD = 'Password@123';
const day = (n) => new Date(Date.now() + n * 864e5);
const COLORS = ['#2457a7', '#14a89a', '#4c4fb5', '#e07a5f', '#f2a541', '#16224b'];
const col = (i) => COLORS[i % COLORS.length];

async function seedData() {
  await Promise.all(Object.values(M).map((m) => m.deleteMany({})));
  await M.Setting.create({});

  /* ---- Colleges ---- */
  const colleges = await M.College.create([
    { name: 'Sri Venkateswara Institute of Technology', city: 'Anantapur', state: 'Andhra Pradesh', tier: 'Tier-3', verified: true, contactEmail: 'placements@svit.edu' },
    { name: 'Lakshmi Narayan College of Engineering', city: 'Nagpur', state: 'Maharashtra', tier: 'Tier-3', verified: true, contactEmail: 'tpo@lncoe.edu' },
    { name: 'Greenfield Institute of Management', city: 'Indore', state: 'Madhya Pradesh', tier: 'Tier-2', verified: false, contactEmail: 'admin@greenfield.edu' },
  ]);

  /* ---- Users ---- */
  const mk = (o, i = 0) => ({ password: PASSWORD, avatarColor: col(i), ...o });
  const admin = await M.User.create(mk({ name: 'Setu Admin', email: 'admin@setu.demo', role: 'admin', headline: 'Platform administrator' }));

  const [t1, t2, t3, t4] = await M.User.create([
    mk({ name: 'Priya Sharma', email: 'trainer@setu.demo', role: 'trainer', headline: 'Senior Software Engineer | Full-stack mentor', bio: '11 years building web platforms at a global MNC. I love helping first-generation engineers get industry-ready.', expertise: ['React', 'Node.js', 'System Design'], experience: 11, currentEmployer: 'Accenture', vetted: true, rating: 4.8, ratingCount: 24, wallet: 18400, location: 'Bengaluru' }, 0),
    mk({ name: 'Arjun Mehta', email: 'arjun@trainer.setu.demo', role: 'trainer', headline: 'Data Analytics Lead', expertise: ['Python', 'SQL', 'Power BI'], experience: 8, currentEmployer: 'Deloitte', vetted: true, rating: 4.6, ratingCount: 15, wallet: 9200, location: 'Pune' }, 1),
    mk({ name: 'Sneha Iyer', email: 'sneha@trainer.setu.demo', role: 'trainer', headline: 'Product Designer', expertise: ['UI/UX', 'Figma', 'Design Systems'], experience: 7, currentEmployer: 'Adobe', vetted: true, rating: 4.9, ratingCount: 19, wallet: 6100, location: 'Hyderabad' }, 2),
    mk({ name: 'Karan Malhotra', email: 'karan@trainer.setu.demo', role: 'trainer', headline: 'Cloud & DevOps Engineer', expertise: ['AWS', 'Docker', 'CI/CD'], experience: 6, currentEmployer: 'Capgemini', vetted: false, location: 'Chennai' }, 3),
  ]);

  const [cu1, cu2, cu3] = await M.User.create([
    mk({ name: 'Dr. Ramesh Rao (TPO)', email: 'college@setu.demo', role: 'college', college: colleges[0]._id, headline: 'Training & Placement Officer', wallet: 120000 }, 0),
    mk({ name: 'Prof. Meena Kulkarni', email: 'college2@setu.demo', role: 'college', college: colleges[1]._id, wallet: 60000 }, 1),
    mk({ name: 'Mr. Vikas Jain', email: 'college3@setu.demo', role: 'college', college: colleges[2]._id, wallet: 25000 }, 2),
  ]);

  const [c1, c2, c3] = await M.User.create([
    mk({ name: 'Neha Kapoor', email: 'company@setu.demo', role: 'company', company: 'TechNova Solutions', industry: 'Software Services', website: 'https://technova.example', headline: 'Hiring manager', wallet: 450000, rating: 4.7, ratingCount: 6, location: 'Bengaluru' }, 0),
    mk({ name: 'Rohit Verma', email: 'rohit@company.setu.demo', role: 'company', company: 'BrightCart Retail', industry: 'E-commerce', headline: 'Founder', wallet: 150000, location: 'Mumbai' }, 1),
    mk({ name: 'Ananya Das', email: 'ananya@company.setu.demo', role: 'company', company: 'FinEdge Analytics', industry: 'FinTech', headline: 'Talent lead', wallet: 300000, location: 'Gurugram' }, 2),
  ]);

  const stu = (name, email, ci, branch, year, skills, extra = {}) => mk({ name, email, role: 'student', college: colleges[ci]._id, branch, year, skills, wallet: 4000, location: colleges[ci].city, ...extra }, ci + skills.length);
  const [anita, rahul, divya, imran, kavya, sahil, pooja, vivek, nisha, tarun, lata, manoj] = await M.User.create([
    stu('Anita Reddy', 'student@setu.demo', 0, 'Computer Science', '3rd year', ['React', 'JavaScript', 'HTML/CSS'], { wallet: 11800, headline: '3rd-year B.Tech | Aspiring full-stack developer', bio: 'First in my family to study engineering. Building real projects to prove my skills.', rating: 4.8, ratingCount: 3, portfolio: [{ title: 'Photographer portfolio website', link: 'https://github.com/example/photo-site' }, { title: 'Weather dashboard', link: 'https://github.com/example/weather' }] }),
    stu('Rahul Naik', 'rahul@student.setu.demo', 0, 'Information Technology', '3rd year', ['Node.js', 'MongoDB', 'Express'], { rating: 4.5, ratingCount: 1, headline: 'Backend enthusiast' }),
    stu('Divya Menon', 'divya@student.setu.demo', 0, 'Computer Science', '2nd year', ['Python', 'SQL'], { headline: 'Learning data analytics' }),
    stu('Imran Sheikh', 'imran@student.setu.demo', 0, 'Electronics', '4th year', ['Figma', 'UI/UX'], { rating: 4.2, ratingCount: 1, headline: 'Designer in the making' }),
    stu('Kavya Pillai', 'kavya@student.setu.demo', 0, 'Computer Science', '4th year', ['Java', 'Spring Boot', 'SQL'], { headline: 'Java developer' }),
    stu('Sahil Gupta', 'sahil@student.setu.demo', 1, 'Computer Science', '3rd year', ['React', 'Node.js'], { headline: 'MERN stack learner', rating: 4.4, ratingCount: 2 }),
    stu('Pooja Deshmukh', 'pooja@student.setu.demo', 1, 'Information Technology', '3rd year', ['Python', 'Power BI'], { headline: 'Analytics student' }),
    stu('Vivek Patil', 'vivek@student.setu.demo', 1, 'Mechanical', '4th year', ['AutoCAD', 'Excel'], {}),
    stu('Nisha Rathore', 'nisha@student.setu.demo', 1, 'Computer Science', '2nd year', ['HTML/CSS', 'JavaScript'], {}),
    stu('Tarun Joshi', 'tarun@student.setu.demo', 2, 'MBA - Marketing', '1st year', ['SEO', 'Content Writing'], {}),
    stu('Lata Pandey', 'lata@student.setu.demo', 2, 'MBA - Finance', '2nd year', ['Excel', 'Financial Modelling'], {}),
    stu('Manoj Kulkarni', 'manoj@student.setu.demo', 2, 'BBA', '3rd year', ['Canva', 'Social Media'], {}),
  ]);

  /* ---- Batches ---- */
  const sessions = (topics, startOffset, doneCount) =>
    topics.map((topic, i) => ({ topic, date: day(startOffset + i * 7), link: 'https://meet.example.com/setu-class', done: i < doneCount }));
  const [b1, b2, b3, b4, b5] = await M.Batch.create([
    { title: 'Full-Stack Web Development with React & Node', skill: 'Web Development', description: 'Build and deploy real MERN apps with an industry mentor. Weekly live class + project reviews.', trainer: t1._id, college: colleges[0]._id, fee: 3000, weeks: 8, startDate: day(-21), schedule: 'Saturdays, 10:00 AM - 12:00 PM', maxStudents: 30, status: 'ongoing', students: [anita._id, rahul._id, divya._id, kavya._id], sessions: sessions(['Modern JavaScript & Git', 'React fundamentals', 'State, hooks & routing', 'Node & Express APIs', 'MongoDB & auth', 'Capstone review'], -21, 3) },
    { title: 'Data Analytics with Python & SQL', skill: 'Data Analytics', description: 'From spreadsheets to dashboards: learn Pandas, SQL and Power BI with real datasets.', trainer: t2._id, fee: 2500, weeks: 6, startDate: day(10), schedule: 'Sundays, 4:00 PM - 6:00 PM', maxStudents: 40, status: 'upcoming', students: [pooja._id], sessions: sessions(['Python basics for analysts', 'Pandas deep dive', 'SQL joins & windows', 'Power BI dashboards'], 10, 0) },
    { title: 'UI/UX Design Fundamentals', skill: 'Design', description: 'Learn research, wireframing and Figma. Finish with a portfolio-ready case study.', trainer: t3._id, college: colleges[1]._id, fee: 2000, weeks: 6, startDate: day(-14), schedule: 'Fridays, 6:00 PM - 8:00 PM', maxStudents: 25, status: 'ongoing', students: [imran._id, sahil._id, nisha._id], sessions: sessions(['Design thinking', 'Wireframes in Figma', 'Design systems', 'Usability testing'], -14, 2) },
    { title: 'Java Programming Bootcamp', skill: 'Java', description: 'Core Java, OOP and data structures for placement prep.', trainer: t1._id, fee: 1500, weeks: 4, startDate: day(-70), schedule: 'Weekends', maxStudents: 30, status: 'completed', students: [kavya._id, rahul._id], sessions: sessions(['Core Java', 'OOP', 'Collections', 'Mock interview'], -70, 4) },
    { title: 'Digital Marketing & Content Basics', skill: 'Marketing', description: 'SEO, social media and content strategy for MBA students.', trainer: t2._id, college: colleges[2]._id, fee: 1800, weeks: 4, startDate: day(14), schedule: 'Saturdays, 2:00 PM', maxStudents: 35, status: 'upcoming', students: [tarun._id, manoj._id], sessions: sessions(['SEO basics', 'Content calendars'], 14, 0) },
  ]);

  /* ---- Projects with escrow ---- */
  const [p1, p2, p3, p4, p5, p6] = await M.Project.create([
    { title: 'Landing page for a local bakery', description: 'Responsive one-page website with menu, gallery and WhatsApp order button.', skills: ['HTML/CSS', 'JavaScript'], budget: 8000, deadline: day(14), client: c2._id, status: 'open', proposals: [{ student: nisha._id, coverLetter: 'I have built 3 landing pages in class and can deliver in a week.', bid: 7500 }, { student: sahil._id, coverLetter: 'Happy to build this with React + a clean design. Can share my demo.', bid: 8000 }] },
    { title: 'Inventory dashboard in React', description: 'Admin dashboard for tracking stock levels with charts and CSV export.', skills: ['React', 'JavaScript'], budget: 15000, deadline: day(18), client: c1._id, status: 'in_progress', assignedTo: anita._id, escrowStatus: 'funded', escrowAmount: 15000, proposals: [{ student: anita._id, coverLetter: 'I built a similar dashboard during my React batch.', bid: 15000, status: 'accepted' }] },
    { title: 'REST API for appointment booking', description: 'Node/Express API with MongoDB, JWT auth and slot management.', skills: ['Node.js', 'MongoDB', 'Express'], budget: 12000, deadline: day(7), client: c1._id, status: 'submitted', assignedTo: rahul._id, escrowStatus: 'funded', escrowAmount: 12000, submission: { link: 'https://github.com/example/booking-api', note: 'All endpoints documented in the README. Postman collection included.', submittedAt: day(-1) }, proposals: [{ student: rahul._id, coverLetter: 'Backend is my strength.', bid: 12000, status: 'accepted' }] },
    { title: 'Portfolio website for a photographer', description: 'Gallery-style portfolio with contact form.', skills: ['HTML/CSS', 'React'], budget: 6000, client: c2._id, status: 'completed', assignedTo: anita._id, escrowStatus: 'released', escrowAmount: 6000, proposals: [{ student: anita._id, coverLetter: 'I love visual design.', bid: 6000, status: 'accepted' }] },
    { title: 'Excel & Python data cleaning (internship)', description: 'Clean and standardise 20k rows of sales data. Great first task for analytics students.', skills: ['Python', 'Excel'], budget: 5000, deadline: day(10), type: 'internship', client: c3._id, status: 'open', proposals: [] },
    { title: 'Logo & brand kit for a startup', description: 'Logo, colour palette and social media templates.', skills: ['Figma', 'UI/UX'], budget: 7000, deadline: day(21), client: c3._id, status: 'open', proposals: [{ student: imran._id, coverLetter: 'Design is my passion. See my Figma portfolio.', bid: 6500 }] },
  ]);

  /* ---- Transactions ---- */
  await M.Transaction.create([
    { type: 'topup', amount: 500000, net: 500000, to: c1._id, description: 'Wallet top-up (demo payment gateway)', createdAt: day(-60) },
    { type: 'topup', amount: 150000, net: 150000, to: c2._id, description: 'Wallet top-up (demo payment gateway)', createdAt: day(-55) },
    { type: 'topup', amount: 20000, net: 20000, to: anita._id, description: 'Wallet top-up (demo payment gateway)', createdAt: day(-50) },
    { type: 'training_fee', amount: 3000, fee: 300, net: 2700, from: anita._id, to: t1._id, batch: b1._id, description: `Training fee: ${b1.title}`, createdAt: day(-24) },
    { type: 'training_fee', amount: 12000, fee: 1200, net: 10800, from: cu1._id, to: t1._id, batch: b1._id, description: `Campus training fee: ${b1.title} (4 students)`, createdAt: day(-23) },
    { type: 'training_fee', amount: 6000, fee: 600, net: 5400, from: cu2._id, to: t3._id, batch: b3._id, description: `Campus training fee: ${b3.title} (3 students)`, createdAt: day(-16) },
    { type: 'training_fee', amount: 2500, fee: 250, net: 2250, from: pooja._id, to: t2._id, batch: b2._id, description: `Training fee: ${b2.title}`, createdAt: day(-5) },
    { type: 'escrow_fund', amount: 15000, net: 15000, from: c1._id, project: p2._id, description: `Escrow funded: ${p2.title}`, createdAt: day(-6) },
    { type: 'escrow_fund', amount: 12000, net: 12000, from: c1._id, project: p3._id, description: `Escrow funded: ${p3.title}`, createdAt: day(-9) },
    { type: 'escrow_fund', amount: 6000, net: 6000, from: c2._id, project: p4._id, description: `Escrow funded: ${p4.title}`, createdAt: day(-34) },
    { type: 'escrow_release', amount: 6000, fee: 600, net: 5400, from: c2._id, to: anita._id, project: p4._id, description: `Escrow released: ${p4.title}`, createdAt: day(-28) },
    { type: 'withdrawal', amount: 3000, net: 3000, from: anita._id, description: 'Withdrawal to bank account (demo)', createdAt: day(-20) },
  ]);

  /* ---- Jobs, applications, referrals ---- */
  const [j1, j2, j3, j4, j5, j6] = await M.Job.create([
    { company: c1._id, title: 'Junior React Developer', description: 'Join our product team to build modern web apps. Mentorship provided.', skills: ['React', 'JavaScript'], location: 'Bengaluru (Hybrid)', salary: '₹4.5 - 6 LPA', jobType: 'full-time' },
    { company: c1._id, title: 'Backend Engineer (Node.js)', description: 'Design and build scalable REST APIs.', skills: ['Node.js', 'MongoDB'], location: 'Remote', salary: '₹5 - 7 LPA', jobType: 'full-time' },
    { company: c2._id, title: 'UI/UX Design Intern', description: '6-month paid internship with a chance of conversion.', skills: ['Figma', 'UI/UX'], location: 'Mumbai', salary: '₹15,000 / month', jobType: 'internship' },
    { company: c3._id, title: 'Data Analyst Trainee', description: 'Work on dashboards and reporting for fintech clients.', skills: ['Python', 'SQL', 'Power BI'], location: 'Gurugram', salary: '₹3.5 - 4.5 LPA', jobType: 'full-time' },
    { company: c2._id, title: 'Digital Marketing Executive', description: 'Run campaigns and grow our social presence.', skills: ['SEO', 'Social Media'], location: 'Mumbai', salary: '₹3 - 4 LPA', jobType: 'full-time' },
    { company: c3._id, title: 'Java Developer', description: 'Build banking microservices using Spring Boot.', skills: ['Java', 'Spring Boot'], location: 'Gurugram', salary: '₹5 - 6.5 LPA', jobType: 'full-time' },
  ]);

  const a1 = await M.Application.create({ job: j1._id, student: anita._id, referredBy: t1._id, status: 'shortlisted', note: 'Referred by trainer' });
  const a2 = await M.Application.create({ job: j2._id, student: rahul._id, referredBy: t1._id, status: 'interview', note: 'Referred by trainer' });
  const a3 = await M.Application.create({ job: j6._id, student: kavya._id, referredBy: t1._id, status: 'hired', note: 'Referred by trainer' });
  await M.Application.create([
    { job: j3._id, student: imran._id, status: 'applied' },
    { job: j4._id, student: pooja._id, status: 'applied' },
    { job: j1._id, student: sahil._id, status: 'applied' },
  ]);
  await M.Referral.create([
    { trainer: t1._id, student: anita._id, job: j1._id, application: a1._id, status: 'accepted', note: 'Strong React skills and great attitude' },
    { trainer: t1._id, student: rahul._id, job: j2._id, application: a2._id, status: 'accepted', note: 'Excellent backend fundamentals' },
    { trainer: t1._id, student: kavya._id, job: j6._id, application: a3._id, status: 'hired', feePaid: 4000, note: 'Top performer in the Java bootcamp' },
  ]);
  await M.Transaction.create({ type: 'referral_fee', amount: 5000, fee: 1000, net: 4000, from: c3._id, to: t1._id, description: `Referral fee for hire: ${j6.title}`, createdAt: day(-12) });

  /* ---- Reviews ---- */
  await M.Review.create([
    { from: c2._id, to: anita._id, project: p4._id, rating: 5, comment: 'Beautiful work, delivered early and communicated clearly.' },
    { from: anita._id, to: c2._id, project: p4._id, rating: 5, comment: 'Clear requirements and quick approval.' },
  ]);

  /* ---- Notifications ---- */
  await M.Notification.create([
    { user: anita._id, title: 'Welcome to Setu 👋', message: 'Complete your profile to get noticed by companies.', type: 'info', link: '/profile' },
    { user: anita._id, title: 'You were referred!', message: 'Priya Sharma referred you for Junior React Developer', type: 'referral', link: '/student/applications' },
    { user: anita._id, title: 'Revision requested', message: 'Inventory dashboard: please add CSV export.', type: 'project', link: '/student/work' },
    { user: t1._id, title: 'New enrolment', message: 'Divya Menon joined "Full-Stack Web Development with React & Node"', type: 'batch', link: '/trainer/batches' },
    { user: t1._id, title: 'Referral hired! 🎉', message: 'Kavya Pillai was hired. ₹4000 added to your wallet.', type: 'payment', link: '/wallet' },
    { user: c1._id, title: 'Work submitted', message: 'Rahul Naik submitted "REST API for appointment booking" for approval', type: 'project', link: '/company/projects' },
    { user: c1._id, title: 'New application', message: 'Sahil Gupta applied for Junior React Developer', type: 'job', link: '/company/jobs' },
    { user: cu1._id, title: 'Placement update', message: 'Kavya Pillai was hired at FinEdge Analytics', type: 'job', link: '/college/placements' },
    { user: admin._id, title: 'Trainer awaiting vetting', message: 'Karan Malhotra requested to join as a trainer', type: 'account', link: '/admin/users' },
  ]);

  console.log('Demo data seeded. Login with any demo email and the password: ' + PASSWORD);
  return true;
}

module.exports = { seedData, PASSWORD };

if (require.main === module) {
  (async () => {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/setu');
    await seedData();
    await mongoose.disconnect();
    process.exit(0);
  })().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

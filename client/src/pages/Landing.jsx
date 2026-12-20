import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useApi } from '../hooks';
import { useAuth } from '../context/AuthContext.jsx';
import { Logo, inr, useToast } from '../components/ui.jsx';
import { errMsg } from '../api';

export const DEMO = [
  { role: 'Student', email: 'student@setu.demo', icon: '🎓' },
  { role: 'Trainer', email: 'trainer@setu.demo', icon: '🧑‍🏫' },
  { role: 'Company', email: 'company@setu.demo', icon: '🏢' },
  { role: 'College', email: 'college@setu.demo', icon: '🏫' },
  { role: 'Admin', email: 'admin@setu.demo', icon: '🛡️' },
];

const SEGMENTS = [
  { icon: '🎓', t: 'Students', d: 'Learn skills, do paid work and get referred, all in one place.', c: 'teal' },
  { icon: '🏫', t: 'Colleges', d: 'Better skills and placements without extra effort.', c: 'blue' },
  { icon: '🧑‍🏫', t: 'Trainers', d: 'Teach, earn and refer, with payments handled for you.', c: 'purple' },
  { icon: '🏢', t: 'Companies', d: 'Hire trained, vetted talent without the hunt.', c: 'navy' },
];
const STEPS = [
  ['1', 'Learn', 'Weekly class with an MNC trainer'],
  ['2', 'Work', 'Freelance and internship projects'],
  ['3', 'Get paid safely', 'Escrow, released on approval'],
  ['4', 'Get referred', 'Trainers refer top performers'],
  ['5', 'Get hired', 'Companies hire proven talent'],
];

export default function Landing() {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const stats = useApi('/public/stats').data;
  const trainers = useApi('/public/trainers').data || [];
  const [busy, setBusy] = useState('');

  const demo = async (email) => {
    setBusy(email);
    try {
      const u = await login(email, 'Password@123');
      nav(`/${u.role}`);
    } catch (e) {
      toast(errMsg(e) + ' - is the server running and seeded?', 'error');
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="landing">
      <header className="l-nav">
        <Logo />
        <nav>
          <a href="#how">How it works</a>
          <a href="#network">Network</a>
          <a href="#trust">Trust</a>
          <a href="#demo">Demo</a>
        </nav>
        <div className="l-nav-cta">
          {user ? (
            <Link className="btn primary" to={`/${user.role}`}>Open dashboard</Link>
          ) : (
            <>
              <Link className="btn ghost" to="/login">Log in</Link>
              <Link className="btn primary" to="/register">Join Setu</Link>
            </>
          )}
        </div>
      </header>

      <section className="hero">
        <div className="hero-text">
          <span className="eyebrow">Bridging the gap</span>
          <h1>Learn. Work. <span className="grad">Get hired.</span></h1>
          <p>One network for students, colleges, trainers and companies. Learn from MNC mentors, earn through escrow-protected projects and get referred into real jobs.</p>
          <div className="hero-cta">
            <Link className="btn primary lg" to="/register">Get started free</Link>
            <a className="btn ghost lg" href="#demo">Try a demo account</a>
          </div>
          <div className="hero-stats">
            <div><b>{stats ? stats.students : '—'}</b><span>Students</span></div>
            <div><b>{stats ? stats.trainers : '—'}</b><span>Vetted trainers</span></div>
            <div><b>{stats ? stats.openJobs : '—'}</b><span>Open jobs</span></div>
            <div><b>{stats ? inr(stats.paidToStudents) : '—'}</b><span>Paid to students</span></div>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="temple">
            <div className="roof"><span>SETU</span></div>
            <div className="pillars">
              <div className="pillar p-teal"><b>Students</b><small>Learn, earn and get hired</small></div>
              <div className="pillar p-blue"><b>Colleges</b><small>Bring students and trust</small></div>
              <div className="pillar p-purple"><b>Trainers</b><small>Teach, guide and refer</small></div>
              <div className="pillar p-navy"><b>Companies</b><small>Hire proven talent</small></div>
            </div>
            <div className="base">Trust foundation: escrow payments, vetted trainers, ratings</div>
          </div>
        </div>
      </section>

      <section className="l-section" id="network">
        <span className="eyebrow">The main idea</span>
        <h2>One platform that connects everyone</h2>
        <div className="grid four">
          {SEGMENTS.map((s) => (
            <div key={s.t} className={`seg-card ${s.c}`}>
              <div className="seg-icon">{s.icon}</div>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
            </div>
          ))}
        </div>
        <div className="banner">Four segments, one seamless flow: one profile, one place, one trusted payment system.</div>
      </section>

      <section className="l-section alt" id="how">
        <span className="eyebrow">How it works</span>
        <h2>From classroom to career, step by step</h2>
        <div className="steps">
          {STEPS.map(([n, t, d]) => (
            <div className="step" key={n}>
              <span className="step-n">{n}</span>
              <h4>{t}</h4>
              <p>{d}</p>
            </div>
          ))}
        </div>
        <div className="banner">Trainers earn twice: from Setu, and from the hiring company on a successful referral.</div>
      </section>

      <section className="l-section" id="trust">
        <span className="eyebrow">The problem today</span>
        <h2>Nobody wants to pay or work first</h2>
        <div className="grid three">
          <div className="prob"><h4>Client pays first</h4><p>The freelancer may deliver poor work, or disappear.</p></div>
          <div className="prob"><h4>Freelancer works first</h4><p>The client may never pay for finished work.</p></div>
          <div className="prob"><h4>The skill gap</h4><p>Students lack industry guidance, proof of skill and referrals.</p></div>
        </div>
        <div className="banner">Setu holds the money until the work is approved, and builds the skills first.</div>
      </section>

      {trainers.length > 0 && (
        <section className="l-section alt">
          <span className="eyebrow">Mentors</span>
          <h2>Learn from people who work at top companies</h2>
          <div className="grid four">
            {trainers.slice(0, 4).map((t) => (
              <div className="trainer-card" key={t._id}>
                <span className="avatar big" style={{ background: t.avatarColor }}>{t.name.split(' ').map((x) => x[0]).join('').slice(0, 2)}</span>
                <h4>{t.name}</h4>
                <p>{t.headline}</p>
                <small>{t.currentEmployer} · {t.experience} yrs · ★ {t.rating || 'New'}</small>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="l-section" id="demo">
        <span className="eyebrow">Explore the platform</span>
        <h2>One click into any dashboard</h2>
        <p className="center muted">Demo data is pre-loaded. Pick a role to log in instantly (password for all demo accounts: <code>Password@123</code>).</p>
        <div className="demo-grid">
          {DEMO.map((d) => (
            <button key={d.email} className="demo-card" disabled={!!busy} onClick={() => demo(d.email)}>
              <span>{d.icon}</span>
              <b>{busy === d.email ? 'Signing in…' : `${d.role} dashboard`}</b>
              <small>{d.email}</small>
            </button>
          ))}
        </div>
      </section>

      <footer className="l-foot">
        <Logo light size={26} />
        <span>Bridging the gap · Learn. Work. Get hired.</span>
      </footer>
    </div>
  );
}

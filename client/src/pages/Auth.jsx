import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi, useForm } from '../hooks';
import { errMsg } from '../api';
import { Logo, Field, ErrorText } from '../components/ui.jsx';
import { DEMO } from './Landing.jsx';

function AuthShell({ title, sub, children }) {
  return (
    <div className="auth">
      <div className="auth-side">
        <Link to="/"><Logo light size={38} /></Link>
        <h2>Learn. Work. Get hired.</h2>
        <p>One network for students, colleges, trainers and companies.</p>
        <ul>
          <li>🔒 Escrow-protected payments</li>
          <li>🎓 Training by vetted MNC trainers</li>
          <li>🤝 Referrals into real jobs</li>
        </ul>
      </div>
      <div className="auth-main">
        <div className="auth-box">
          <h1>{title}</h1>
          <p className="muted">{sub}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [f, on, setF] = useForm({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e, creds = f) => {
    e && e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const u = await login(creds.email, creds.password);
      const from = loc.state && loc.state.from;
      nav(from && from.startsWith(`/${u.role}`) ? from : `/${u.role}`);
    } catch (e2) {
      setErr(errMsg(e2));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Welcome back" sub="Log in to your Setu workspace">
      <form onSubmit={submit} className="form">
        <Field label="Email"><input name="email" type="email" value={f.email} onChange={on} placeholder="you@example.com" required /></Field>
        <Field label="Password"><input name="password" type="password" value={f.password} onChange={on} placeholder="••••••••" required /></Field>
        <ErrorText>{err}</ErrorText>
        <button className="btn primary block" disabled={busy}>{busy ? 'Signing in…' : 'Log in'}</button>
      </form>
      <div className="divider"><span>or use a demo account</span></div>
      <div className="demo-mini">
        {DEMO.map((d) => (
          <button key={d.email} className="btn sm" onClick={() => { setF({ email: d.email, password: 'Password@123' }); submit(null, { email: d.email, password: 'Password@123' }); }}>
            {d.icon} {d.role}
          </button>
        ))}
      </div>
      <p className="center muted">New to Setu? <Link to="/register">Create an account</Link></p>
    </AuthShell>
  );
}

const ROLES = [
  ['student', '🎓', 'Student', 'Learn, earn and get hired'],
  ['trainer', '🧑‍🏫', 'Trainer', 'Teach, guide and refer'],
  ['company', '🏢', 'Company', 'Hire proven talent'],
  ['college', '🏫', 'College', 'Bring students and trust'],
];

export function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const colleges = useApi('/public/colleges').data || [];
  const [role, setRole] = useState('student');
  const [f, on] = useForm({ name: '', email: '', password: '', phone: '', collegeId: '', branch: '', year: '', expertise: '', experience: '', currentEmployer: '', company: '', industry: '', collegeName: '', city: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const u = await register({ ...f, role });
      nav(`/${u.role}`);
    } catch (e2) {
      setErr(errMsg(e2));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Join Setu" sub="Choose how you want to use the platform">
      <div className="role-pick">
        {ROLES.map(([k, icon, t, d]) => (
          <button type="button" key={k} className={`role-tile ${role === k ? 'on' : ''}`} onClick={() => setRole(k)}>
            <span>{icon}</span><b>{t}</b><small>{d}</small>
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="form">
        <div className="two-col">
          <Field label={role === 'company' ? 'Your name' : role === 'college' ? 'Contact person' : 'Full name'}><input name="name" value={f.name} onChange={on} required /></Field>
          <Field label="Phone"><input name="phone" value={f.phone} onChange={on} /></Field>
        </div>
        <div className="two-col">
          <Field label="Email"><input name="email" type="email" value={f.email} onChange={on} required /></Field>
          <Field label="Password" hint="At least 6 characters"><input name="password" type="password" value={f.password} onChange={on} minLength={6} required /></Field>
        </div>

        {role === 'student' && (
          <>
            <Field label="Your college">
              <select name="collegeId" value={f.collegeId} onChange={on}>
                <option value="">Not listed / independent</option>
                {colleges.map((c) => <option key={c._id} value={c._id}>{c.name} - {c.city}</option>)}
              </select>
            </Field>
            <div className="two-col">
              <Field label="Branch / course"><input name="branch" value={f.branch} onChange={on} placeholder="Computer Science" /></Field>
              <Field label="Year"><input name="year" value={f.year} onChange={on} placeholder="3rd year" /></Field>
            </div>
          </>
        )}
        {role === 'trainer' && (
          <>
            <Field label="Expertise" hint="Comma separated"><input name="expertise" value={f.expertise} onChange={on} placeholder="React, Node.js, System Design" /></Field>
            <div className="two-col">
              <Field label="Years of experience"><input name="experience" type="number" min="0" value={f.experience} onChange={on} /></Field>
              <Field label="Current employer"><input name="currentEmployer" value={f.currentEmployer} onChange={on} placeholder="Your MNC" /></Field>
            </div>
            <p className="note">Trainer profiles are reviewed and vetted by Setu before you can create batches.</p>
          </>
        )}
        {role === 'company' && (
          <div className="two-col">
            <Field label="Company name"><input name="company" value={f.company} onChange={on} required /></Field>
            <Field label="Industry"><input name="industry" value={f.industry} onChange={on} placeholder="Software Services" /></Field>
          </div>
        )}
        {role === 'college' && (
          <div className="two-col">
            <Field label="College name"><input name="collegeName" value={f.collegeName} onChange={on} required /></Field>
            <Field label="City"><input name="city" value={f.city} onChange={on} /></Field>
          </div>
        )}
        <ErrorText>{err}</ErrorText>
        <button className="btn primary block" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="center muted">Already have an account? <Link to="/login">Log in</Link></p>
    </AuthShell>
  );
}

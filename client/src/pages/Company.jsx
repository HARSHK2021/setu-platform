import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useApi, useAct, useForm } from '../hooks';
import { PageHeader, Card, StatCard, Gate, Badge, Empty, Field, Modal, Tabs, Chips, Stars, Avatar, Funnel, inr, dt } from '../components/ui.jsx';
import { ReviewModal } from './Student.jsx';

/* ---------------- Dashboard ---------------- */
export function CompanyDashboard() {
  const q = useApi('/company/dashboard');
  return (
    <>
      <PageHeader title="Company dashboard" sub="Hire trained, vetted talent without the hunt" />
      <Gate q={q}>
        {(d) => (
          <>
            <div className="grid stats">
              <StatCard icon="🔒" label="Held in escrow" value={inr(d.stats.escrowHeld)} hint={`${d.stats.activeProjects} active projects`} tone="blue" />
              <StatCard icon="✅" label="Awaiting your approval" value={d.stats.awaitingApproval} hint={`${d.stats.completedProjects} completed`} tone="teal" />
              <StatCard icon="🚀" label="Open jobs" value={d.stats.openJobs} hint={`${d.stats.applicants} applicants`} tone="purple" />
              <StatCard icon="🎉" label="Hired through Setu" value={d.stats.hired} hint={`Spent ${inr(d.stats.totalSpent)}`} tone="navy" />
            </div>
            {d.pendingApproval.length > 0 && (
              <div className="note warn">⏳ {d.pendingApproval.length} project(s) waiting for your review: {d.pendingApproval.map((p) => p.title).join(', ')}. <Link className="link" to="/company/projects">Review now →</Link></div>
            )}
            <div className="grid two">
              <Card title="Hiring pipeline"><Funnel data={d.pipeline} /></Card>
              <Card title="Recent applicants" action={<Link className="link" to="/company/jobs">All →</Link>}>
                {d.recentApplicants.length === 0 ? <Empty icon="📨" title="No applicants yet" /> : d.recentApplicants.map((a) => (
                  <div className="list-row" key={a._id}>
                    <div className="row gap"><Avatar name={a.student.name} color={a.student.avatarColor} size={30} /><div><b>{a.student.name}</b><small>{a.job && a.job.title}{a.referredBy ? ' · 🤝 referred' : ''}</small></div></div>
                    <Badge>{a.status}</Badge>
                  </div>
                ))}
              </Card>
            </div>
          </>
        )}
      </Gate>
    </>
  );
}

/* ---------------- Projects & escrow ---------------- */
const emptyProject = { title: '', description: '', skills: '', budget: '', deadline: '', type: 'freelance' };
export function CompanyProjects() {
  const q = useApi('/company/projects');
  const { run, busy } = useAct();
  const [tab, setTab] = useState('all');
  const [create, setCreate] = useState(false);
  const [f, on, setF] = useForm(emptyProject);
  const [view, setView] = useState(null); // project whose proposals are shown
  const [revise, setRevise] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [rev, setRev] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    const r = await run(() => api.post('/company/projects', f), 'Project posted');
    if (r) { setCreate(false); setF(emptyProject); q.reload(); }
  };
  const accept = async (p, prop) => {
    if (!window.confirm(`Accept ${prop.student.name}'s proposal and fund escrow with ${inr(prop.bid)} from your wallet?`)) return;
    const r = await run(() => api.post(`/company/projects/${p._id}/proposals/${prop._id}/accept`), 'Proposal accepted. Escrow funded 🔒');
    if (r) { setView(null); q.reload(); }
  };
  const approve = async (p) => {
    if (!window.confirm(`Approve this work and release ${inr(p.escrowAmount)} from escrow?`)) return;
    const r = await run(() => api.post(`/company/projects/${p._id}/approve`), 'Work approved. Payment released 💰');
    if (r) q.reload();
  };
  const sendRevision = async (e) => {
    e.preventDefault();
    const r = await run(() => api.post(`/company/projects/${revise._id}/revision`, { feedback }), 'Revision requested');
    if (r) { setRevise(null); setFeedback(''); q.reload(); }
  };
  const cancel = async (p) => {
    if (!window.confirm('Cancel this project?')) return;
    const r = await run(() => api.put(`/company/projects/${p._id}`, { status: 'cancelled' }), 'Project cancelled');
    if (r) q.reload();
  };

  return (
    <>
      <PageHeader title="Projects & escrow" sub="Post work, choose a student, fund escrow and release payment on approval" action={<button className="btn primary" onClick={() => setCreate(true)}>+ Post project</button>} />
      <Tabs value={tab} onChange={setTab} items={[['all', 'All'], ['open', 'Open'], ['in_progress', 'In progress'], ['submitted', 'To review'], ['completed', 'Completed']]} />
      <Gate q={q}>
        {(list) => {
          const items = list.filter((p) => tab === 'all' || p.status === tab);
          return items.length === 0 ? <Card><Empty icon="💼" title="Nothing here yet" /></Card> : (
            <div className="stack">
              {items.map((p) => (
                <Card key={p._id}>
                  <div className="row between wrap">
                    <div>
                      <h3 className="m0">{p.title}</h3>
                      <p className="muted m0">{inr(p.budget)} · {p.type} · due {dt(p.deadline)}</p>
                    </div>
                    <div className="row gap wrap"><Badge>{p.status}</Badge>{p.escrowStatus !== 'none' && <Badge tone={p.escrowStatus === 'released' ? 'good' : 'info'}>{`escrow ${p.escrowStatus}`}</Badge>}</div>
                  </div>
                  <p className="muted">{p.description}</p>
                  <Chips items={p.skills} />
                  {p.assignedTo && <p className="m0">Assigned to <b>{p.assignedTo.name}</b> <Stars value={p.assignedTo.rating} /></p>}
                  {p.status === 'submitted' && p.submission && (
                    <div className="note">📦 Submitted <a className="link" href={p.submission.link} target="_blank" rel="noreferrer">{p.submission.link}</a>{p.submission.note ? ` - "${p.submission.note}"` : ''}</div>
                  )}
                  <div className="row gap wrap">
                    {p.status === 'open' && <button className="btn primary sm" onClick={() => setView(p)}>Proposals ({p.proposals.length})</button>}
                    {p.status === 'open' && <button className="btn sm" onClick={() => cancel(p)}>Cancel</button>}
                    {p.status === 'submitted' && <><button className="btn primary sm" disabled={busy} onClick={() => approve(p)}>✅ Approve & release {inr(p.escrowAmount)}</button><button className="btn sm" onClick={() => setRevise(p)}>Request changes</button></>}
                    {p.status === 'completed' && p.assignedTo && <button className="btn sm" onClick={() => setRev(p)}>⭐ Rate student</button>}
                  </div>
                </Card>
              ))}
            </div>
          );
        }}
      </Gate>

      <Modal open={create} onClose={() => setCreate(false)} title="Post a project" wide>
        <form className="form" onSubmit={submit}>
          <Field label="Title"><input name="title" value={f.title} onChange={on} required /></Field>
          <Field label="Description"><textarea name="description" rows="3" value={f.description} onChange={on} /></Field>
          <div className="two-col">
            <Field label="Budget (₹)"><input name="budget" type="number" min="1" value={f.budget} onChange={on} required /></Field>
            <Field label="Deadline"><input name="deadline" type="date" value={f.deadline} onChange={on} /></Field>
          </div>
          <div className="two-col">
            <Field label="Skills" hint="Comma separated"><input name="skills" value={f.skills} onChange={on} placeholder="React, Node.js" /></Field>
            <Field label="Type"><select name="type" value={f.type} onChange={on}><option value="freelance">Freelance</option><option value="internship">Internship</option></select></Field>
          </div>
          <button className="btn primary block" disabled={busy}>Post project</button>
        </form>
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} title={view ? `Proposals: ${view.title}` : ''} wide>
        {view && (view.proposals.length === 0 ? <Empty icon="📨" title="No proposals yet" text="Students will start sending proposals soon." /> : view.proposals.map((pr) => (
          <div className="proposal" key={pr._id}>
            <div className="row between wrap">
              <div className="row gap"><Avatar name={pr.student.name} color={pr.student.avatarColor} /><div><b>{pr.student.name}</b><small>{pr.student.headline}</small></div></div>
              <div className="row gap"><Stars value={pr.student.rating} count={pr.student.ratingCount} /><b className="price sm">{inr(pr.bid)}</b></div>
            </div>
            <p>{pr.coverLetter}</p>
            <Chips items={pr.student.skills} />
            <div className="row gap"><Badge>{pr.status}</Badge>{pr.status === 'pending' && <button className="btn primary sm" disabled={busy} onClick={() => accept(view, pr)}>Accept & fund escrow</button>}</div>
          </div>
        )))}
      </Modal>

      <Modal open={!!revise} onClose={() => setRevise(null)} title="Request changes">
        <form className="form" onSubmit={sendRevision}>
          <Field label="What needs to change?"><textarea rows="4" value={feedback} onChange={(e) => setFeedback(e.target.value)} required /></Field>
          <button className="btn primary block" disabled={busy}>Send feedback</button>
        </form>
      </Modal>
      {rev && <ReviewModal open onClose={() => setRev(null)} to={rev.assignedTo._id} toName={rev.assignedTo.name} project={rev._id} />}
    </>
  );
}

/* ---------------- Jobs & hiring ---------------- */
const emptyJob = { title: '', description: '', skills: '', location: '', salary: '', jobType: 'full-time', experience: 'Fresher' };
const STATUSES = ['applied', 'shortlisted', 'interview', 'hired', 'rejected'];
export function CompanyJobs() {
  const q = useApi('/company/jobs');
  const { run, busy } = useAct();
  const [create, setCreate] = useState(false);
  const [f, on, setF] = useForm(emptyJob);
  const [job, setJob] = useState(null);
  const [apps, setApps] = useState([]);
  const [loadingApps, setLoadingApps] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const r = await run(() => api.post('/company/jobs', f), 'Job posted');
    if (r) { setCreate(false); setF(emptyJob); q.reload(); }
  };
  const loadApps = async (j) => {
    setJob(j);
    setLoadingApps(true);
    try { setApps((await api.get(`/company/jobs/${j._id}/applications`)).data); } finally { setLoadingApps(false); }
  };
  const setStatus = async (a, status) => {
    const r = await run(() => api.put(`/company/applications/${a._id}`, { status }), `Marked ${status}`);
    if (r) { loadApps(job); q.reload(); }
  };
  const toggleJob = async (j) => {
    const r = await run(() => api.put(`/company/jobs/${j._id}`, { status: j.status === 'open' ? 'closed' : 'open' }));
    if (r) q.reload();
  };

  return (
    <>
      <PageHeader title="Jobs & hiring" sub="Post roles and move trained, referred candidates through your pipeline" action={<button className="btn primary" onClick={() => setCreate(true)}>+ Post job</button>} />
      <Gate q={q}>
        {(list) => list.length === 0 ? <Card><Empty icon="🚀" title="No jobs posted" /></Card> : (
          <div className="grid cards">
            {list.map((j) => (
              <div className="item-card" key={j._id}>
                <div className="row between"><Badge>{j.status}</Badge><Badge tone="info">{j.jobType}</Badge></div>
                <h3>{j.title}</h3>
                <p className="muted m0">📍 {j.location} · {j.salary}</p>
                <p className="muted clamp">{j.description}</p>
                <Chips items={j.skills} />
                <div className="row gap">
                  <button className="btn primary sm" onClick={() => loadApps(j)}>Applicants ({j.applicants})</button>
                  <button className="btn sm" onClick={() => toggleJob(j)}>{j.status === 'open' ? 'Close' : 'Reopen'}</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Gate>

      <Modal open={create} onClose={() => setCreate(false)} title="Post a job" wide>
        <form className="form" onSubmit={submit}>
          <Field label="Job title"><input name="title" value={f.title} onChange={on} required /></Field>
          <Field label="Description"><textarea name="description" rows="3" value={f.description} onChange={on} /></Field>
          <div className="two-col">
            <Field label="Location"><input name="location" value={f.location} onChange={on} /></Field>
            <Field label="Salary"><input name="salary" value={f.salary} onChange={on} placeholder="₹4 - 6 LPA" /></Field>
          </div>
          <div className="two-col">
            <Field label="Skills" hint="Comma separated"><input name="skills" value={f.skills} onChange={on} /></Field>
            <Field label="Type"><select name="jobType" value={f.jobType} onChange={on}><option value="full-time">Full-time</option><option value="part-time">Part-time</option><option value="internship">Internship</option><option value="contract">Contract</option></select></Field>
          </div>
          <button className="btn primary block" disabled={busy}>Post job</button>
        </form>
      </Modal>

      <Modal open={!!job} onClose={() => setJob(null)} title={job ? `Applicants: ${job.title}` : ''} wide>
        {loadingApps ? <p className="muted">Loading…</p> : apps.length === 0 ? <Empty icon="📨" title="No applicants yet" /> : apps.map((a) => (
          <div className="proposal" key={a._id}>
            <div className="row between wrap">
              <div className="row gap"><Avatar name={a.student.name} color={a.student.avatarColor} /><div><b>{a.student.name}</b><small>{a.student.college && a.student.college.name} · {a.student.branch} {a.student.year}</small></div></div>
              <div className="row gap"><Stars value={a.student.rating} count={a.student.ratingCount} /><Badge>{a.status}</Badge></div>
            </div>
            {a.referredBy && <p className="note">🤝 Referred by trainer <b>{a.referredBy.name}</b>{a.note ? ` - "${a.note}"` : ''}. A referral fee applies on hire.</p>}
            <Chips items={a.student.skills} />
            {(a.student.portfolio || []).length > 0 && <p className="m0">{a.student.portfolio.map((p) => <a key={p.title} className="link mr" href={p.link} target="_blank" rel="noreferrer">{p.title}</a>)}</p>}
            {a.status !== 'hired' && (
              <div className="row gap wrap">
                {STATUSES.filter((s) => s !== a.status && s !== 'applied').map((s) => (
                  <button key={s} className={`btn sm ${s === 'hired' ? 'primary' : ''}`} disabled={busy} onClick={() => setStatus(a, s)}>{s === 'hired' ? '🎉 Hire' : s[0].toUpperCase() + s.slice(1)}</button>
                ))}
              </div>
            )}
          </div>
        ))}
      </Modal>
    </>
  );
}

/* ---------------- Talent search ---------------- */
export function CompanyTalent() {
  const [skill, setSkill] = useState('');
  const [debounced, setDebounced] = useState('');
  const q = useApi(`/company/talent?skill=${encodeURIComponent(debounced)}`);
  return (
    <>
      <PageHeader title="Find talent" sub="Students trained on Setu, with ratings and delivered projects" />
      <form onSubmit={(e) => { e.preventDefault(); setDebounced(skill); }} className="row gap">
        <input className="search" style={{ marginBottom: 0 }} placeholder="Filter by skill, e.g. React" value={skill} onChange={(e) => setSkill(e.target.value)} />
        <button className="btn primary">Search</button>
      </form>
      <Gate q={q}>
        {(list) => list.length === 0 ? <Card><Empty icon="🔎" title="No matching students" /></Card> : (
          <div className="grid cards" style={{ marginTop: 16 }}>
            {list.map((s) => (
              <div className="item-card" key={s._id}>
                <div className="trainer-line"><Avatar name={s.name} color={s.avatarColor} /><div><b>{s.name}</b><small>{s.college && s.college.name}</small></div><Stars value={s.rating} count={s.ratingCount} /></div>
                <p className="muted m0">{s.headline || `${s.branch || ''} ${s.year || ''}`}</p>
                <Chips items={s.skills} />
                <div className="meta"><span>✅ {s.completedProjects} projects delivered</span></div>
                {(s.portfolio || []).length > 0 && <p className="m0">{s.portfolio.map((p) => <a key={p.title} className="link mr" href={p.link} target="_blank" rel="noreferrer">{p.title}</a>)}</p>}
              </div>
            ))}
          </div>
        )}
      </Gate>
    </>
  );
}

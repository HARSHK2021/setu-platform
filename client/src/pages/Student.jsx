import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useApi, useAct, useForm } from '../hooks';
import { useAuth } from '../context/AuthContext.jsx';
import { PageHeader, Card, StatCard, Gate, Badge, Empty, Field, Modal, Tabs, Progress, Chips, Stars, Avatar, inr, dt, dtTime } from '../components/ui.jsx';

/* ReviewModal is shared by student & company project screens */
export function ReviewModal({ open, onClose, to, toName, project, onDone }) {
  const { run, busy } = useAct();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    const r = await run(() => api.post('/common/reviews', { to, project, rating, comment }), 'Review submitted');
    if (r) { onClose(); onDone && onDone(); }
  };
  return (
    <Modal open={open} onClose={onClose} title={`Rate ${toName || 'this user'}`}>
      <form className="form" onSubmit={submit}>
        <div className="star-pick">
          {[1, 2, 3, 4, 5].map((n) => (
            <button type="button" key={n} className={n <= rating ? 'on' : ''} onClick={() => setRating(n)}>★</button>
          ))}
        </div>
        <Field label="Comment"><textarea rows="3" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="How was the experience?" /></Field>
        <button className="btn primary block" disabled={busy}>Submit review</button>
      </form>
    </Modal>
  );
}

/* ---------------- Dashboard ---------------- */
export function StudentDashboard() {
  const q = useApi('/student/dashboard');
  const { user } = useAuth();
  return (
    <>
      <PageHeader title={`Welcome back, ${user.name.split(' ')[0]} 👋`} sub="Your learning-to-earning journey at a glance" />
      <Gate q={q}>
        {(d) => (
          <>
            <div className="grid stats">
              <StatCard icon="🎓" label="Batches joined" value={d.stats.batches} tone="blue" />
              <StatCard icon="🛠️" label="Active projects" value={d.stats.activeProjects} hint={`${d.stats.completedProjects} completed`} tone="teal" />
              <StatCard icon="💰" label="Total earned" value={inr(d.stats.earnings)} hint={`Wallet ${inr(d.stats.wallet)}`} tone="purple" />
              <StatCard icon="🚀" label="Job applications" value={d.stats.applications} hint={`${d.stats.referrals} referrals`} tone="navy" />
            </div>
            <div className="grid two">
              <Card title="Upcoming classes" action={<Link to="/student/batches" className="link">Browse training →</Link>}>
                {d.sessions.length === 0 ? <Empty icon="📅" title="No upcoming classes" text="Join a batch to see your schedule here." /> : d.sessions.map((s, i) => (
                  <div className="list-row" key={i}>
                    <div><b>{s.topic}</b><small>{s.batch}</small></div>
                    <div className="r"><span>{dtTime(s.date)}</span>{s.link && <a className="link" href={s.link} target="_blank" rel="noreferrer">Join</a>}</div>
                  </div>
                ))}
              </Card>
              <Card title="Profile strength" action={<Link to="/profile" className="link">Improve →</Link>}>
                <Progress value={d.stats.profileStrength} />
                <p className="muted">{d.stats.profileStrength}% complete · Rating <Stars value={d.stats.rating} /></p>
                <p className="muted">Add skills, a headline and portfolio links so companies and trainers can find and refer you.</p>
              </Card>
            </div>
            <div className="grid two">
              <Card title="My projects" action={<Link to="/student/work" className="link">All work →</Link>}>
                {d.projects.length === 0 ? <Empty icon="💼" title="No projects yet" text="Send proposals to get your first paid project." action={<Link to="/student/projects" className="btn primary sm">Find projects</Link>} /> : d.projects.map((p) => (
                  <div className="list-row" key={p._id}>
                    <div><b>{p.title}</b><small>{p.client && (p.client.company || p.client.name)} · {inr(p.escrowAmount)}</small></div>
                    <Badge>{p.status}</Badge>
                  </div>
                ))}
              </Card>
              <Card title="Recent applications" action={<Link to="/student/applications" className="link">All →</Link>}>
                {d.applications.length === 0 ? <Empty icon="🚀" title="No applications yet" action={<Link to="/student/jobs" className="btn primary sm">Browse jobs</Link>} /> : d.applications.map((a) => (
                  <div className="list-row" key={a._id}>
                    <div><b>{a.job && a.job.title}</b><small>{a.job && a.job.company && (a.job.company.company || a.job.company.name)}</small></div>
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

/* ---------------- Training ---------------- */
export function StudentBatches() {
  const q = useApi('/student/batches');
  const mine = useApi('/student/my-batches');
  const { run } = useAct();
  const [tab, setTab] = useState('browse');
  const [search, setSearch] = useState('');

  const enroll = async (b) => {
    if (!window.confirm(`Enroll in "${b.title}"${b.fee ? ` for ${inr(b.fee)} from your wallet` : ''}?`)) return;
    const r = await run(() => api.post(`/student/batches/${b._id}/enroll`), 'Enrolled! See you in class 🎓');
    if (r) { q.reload(); mine.reload(); }
  };

  return (
    <>
      <PageHeader title="Training" sub="Weekly live classes with vetted MNC trainers" />
      <Tabs value={tab} onChange={setTab} items={[['browse', 'Browse batches'], ['mine', 'My batches']]} />
      {tab === 'browse' ? (
        <Gate q={q}>
          {(list) => {
            const items = list.filter((b) => (b.title + b.skill).toLowerCase().includes(search.toLowerCase()));
            return (
              <>
                <input className="search" placeholder="Search by skill or title…" value={search} onChange={(e) => setSearch(e.target.value)} />
                {items.length === 0 ? <Card><Empty icon="🎓" title="No batches found" /></Card> : (
                  <div className="grid cards">
                    {items.map((b) => (
                      <div className="item-card" key={b._id}>
                        <div className="row between"><Badge>{b.status}</Badge><b className="price">{b.fee ? inr(b.fee) : 'Free'}</b></div>
                        <h3>{b.title}</h3>
                        <p className="muted clamp">{b.description}</p>
                        <div className="meta"><span>🗓️ {b.weeks} weeks</span><span>🕑 {b.schedule || 'TBA'}</span><span>💺 {b.seatsLeft} seats left</span></div>
                        <div className="trainer-line">
                          <Avatar name={b.trainer.name} color={b.trainer.avatarColor} size={30} />
                          <div><b>{b.trainer.name}</b><small>{b.trainer.currentEmployer}</small></div>
                          <Stars value={b.trainer.rating} count={b.trainer.ratingCount} />
                        </div>
                        {b.enrolled ? <button className="btn block" disabled>✓ Enrolled</button> : <button className="btn primary block" disabled={b.seatsLeft <= 0} onClick={() => enroll(b)}>{b.seatsLeft <= 0 ? 'Batch full' : 'Enroll now'}</button>}
                      </div>
                    ))}
                  </div>
                )}
              </>
            );
          }}
        </Gate>
      ) : (
        <Gate q={mine}>
          {(list) => list.length === 0 ? <Card><Empty icon="🎓" title="You haven't joined a batch yet" /></Card> : list.map((b) => (
            <Card key={b._id} title={b.title} action={<Badge>{b.status}</Badge>}>
              <p className="muted">Trainer: <b>{b.trainer.name}</b> · {b.trainer.currentEmployer} · {b.schedule}</p>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Class</th><th>Date</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {b.sessions.map((s) => (
                      <tr key={s._id}><td>{s.topic}</td><td>{dtTime(s.date)}</td><td><Badge tone={s.done ? 'good' : 'warn'}>{s.done ? 'completed' : 'upcoming'}</Badge></td><td>{!s.done && s.link && <a className="link" href={s.link} target="_blank" rel="noreferrer">Join</a>}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ))}
        </Gate>
      )}
    </>
  );
}

/* ---------------- Find projects ---------------- */
export function StudentProjects() {
  const q = useApi('/student/projects');
  const { run, busy } = useAct();
  const [sel, setSel] = useState(null);
  const [f, on, setF] = useForm({ coverLetter: '', bid: '' });
  const [type, setType] = useState('all');

  const open = (p) => { setSel(p); setF({ coverLetter: '', bid: p.budget }); };
  const submit = async (e) => {
    e.preventDefault();
    const r = await run(() => api.post(`/student/projects/${sel._id}/proposals`, f), 'Proposal sent');
    if (r) { setSel(null); q.reload(); }
  };

  return (
    <>
      <PageHeader title="Find projects" sub="Paid freelance and internship work. Payments are protected by escrow." />
      <Tabs value={type} onChange={setType} items={[['all', 'All'], ['freelance', 'Freelance'], ['internship', 'Internship']]} />
      <Gate q={q}>
        {(list) => {
          const items = list.filter((p) => type === 'all' || p.type === type);
          return items.length === 0 ? <Card><Empty icon="💼" title="No open projects right now" /></Card> : (
            <div className="grid cards">
              {items.map((p) => (
                <div className="item-card" key={p._id}>
                  <div className="row between"><Badge>{p.type}</Badge><b className="price">{inr(p.budget)}</b></div>
                  <h3>{p.title}</h3>
                  <p className="muted clamp">{p.description}</p>
                  <Chips items={p.skills} />
                  <div className="meta"><span>🏢 {p.client && (p.client.company || p.client.name)}</span><span>📅 {dt(p.deadline)}</span><span>📨 {p.proposalCount} proposals</span></div>
                  {p.myProposal ? <button className="btn block" disabled>Proposal {p.myProposal.status} · {inr(p.myProposal.bid)}</button> : <button className="btn primary block" onClick={() => open(p)}>Send proposal</button>}
                </div>
              ))}
            </div>
          );
        }}
      </Gate>
      <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? `Propose: ${sel.title}` : ''}>
        <form className="form" onSubmit={submit}>
          <Field label="Your bid (₹)" hint={sel ? `Client budget: ${inr(sel.budget)}` : ''}><input type="number" name="bid" min="1" value={f.bid} onChange={on} required /></Field>
          <Field label="Cover letter"><textarea name="coverLetter" rows="4" value={f.coverLetter} onChange={on} placeholder="Why are you a good fit? Mention similar work you have done." required /></Field>
          <p className="note">🔒 If accepted, the client funds escrow first. You get paid when your work is approved.</p>
          <button className="btn primary block" disabled={busy}>Send proposal</button>
        </form>
      </Modal>
    </>
  );
}

/* ---------------- My work ---------------- */
export function StudentWork() {
  const q = useApi('/student/my-projects');
  const { run, busy } = useAct();
  const [sel, setSel] = useState(null);
  const [rev, setRev] = useState(null);
  const [f, on, setF] = useForm({ link: '', note: '' });

  const submit = async (e) => {
    e.preventDefault();
    const r = await run(() => api.post(`/student/projects/${sel._id}/submit`, f), 'Work submitted for approval');
    if (r) { setSel(null); setF({ link: '', note: '' }); q.reload(); }
  };

  return (
    <>
      <PageHeader title="My work" sub="Track proposals, deliver work and get paid from escrow" />
      <Gate q={q}>
        {(list) => list.length === 0 ? <Card><Empty icon="🛠️" title="No work yet" text="Send proposals to start earning." action={<Link className="btn primary sm" to="/student/projects">Find projects</Link>} /></Card> : (
          <div className="stack">
            {list.map((p) => (
              <Card key={p._id}>
                <div className="row between wrap">
                  <div>
                    <h3 className="m0">{p.title}</h3>
                    <p className="muted m0">{p.client && (p.client.company || p.client.name)} · Budget {inr(p.budget)}</p>
                  </div>
                  <div className="row gap wrap">
                    {p.isMine ? <><Badge>{p.status}</Badge><Badge tone={p.escrowStatus === 'released' ? 'good' : p.escrowStatus === 'funded' ? 'info' : 'muted'}>{`escrow ${p.escrowStatus}`}</Badge></> : <Badge>{p.myProposal ? p.myProposal.status : p.status}</Badge>}
                  </div>
                </div>
                {p.isMine && p.escrowStatus === 'funded' && <p className="note">🔒 {inr(p.escrowAmount)} is held safely in escrow. It is released to your wallet once the client approves your work.</p>}
                {p.isMine && p.feedback && p.status === 'in_progress' && <p className="note warn">Client feedback: {p.feedback}</p>}
                {p.isMine && p.submission && p.submission.link && <p className="muted">Submitted: <a className="link" href={p.submission.link} target="_blank" rel="noreferrer">{p.submission.link}</a></p>}
                <div className="row gap">
                  {p.isMine && p.status === 'in_progress' && <button className="btn primary sm" onClick={() => setSel(p)}>Submit work</button>}
                  {p.isMine && p.status === 'completed' && <button className="btn sm" onClick={() => setRev(p)}>⭐ Rate client</button>}
                  {!p.isMine && p.myProposal && <span className="muted">Your bid: {inr(p.myProposal.bid)}</span>}
                </div>
              </Card>
            ))}
          </div>
        )}
      </Gate>
      <Modal open={!!sel} onClose={() => setSel(null)} title="Submit your work">
        <form className="form" onSubmit={submit}>
          <Field label="Link to work" hint="GitHub, Google Drive, live demo…"><input name="link" value={f.link} onChange={on} placeholder="https://" required /></Field>
          <Field label="Note to client"><textarea name="note" rows="3" value={f.note} onChange={on} /></Field>
          <button className="btn primary block" disabled={busy}>Submit for approval</button>
        </form>
      </Modal>
      {rev && <ReviewModal open onClose={() => setRev(null)} to={rev.client._id} toName={rev.client.company || rev.client.name} project={rev._id} />}
    </>
  );
}

/* ---------------- Jobs ---------------- */
export function StudentJobs() {
  const q = useApi('/student/jobs');
  const { run } = useAct();
  const [search, setSearch] = useState('');
  const apply = async (j) => {
    const r = await run(() => api.post(`/student/jobs/${j._id}/apply`, {}), 'Application sent. Good luck! 🚀');
    if (r) q.reload();
  };
  return (
    <>
      <PageHeader title="Jobs" sub="Roles from companies that hire through Setu" />
      <input className="search" placeholder="Search jobs or skills…" value={search} onChange={(e) => setSearch(e.target.value)} />
      <Gate q={q}>
        {(list) => {
          const items = list.filter((j) => (j.title + j.skills.join(' ')).toLowerCase().includes(search.toLowerCase()));
          return items.length === 0 ? <Card><Empty icon="🚀" title="No jobs found" /></Card> : (
            <div className="grid cards">
              {items.map((j) => (
                <div className="item-card" key={j._id}>
                  <div className="row between"><Badge tone="info">{j.jobType}</Badge><b className="price sm">{j.salary}</b></div>
                  <h3>{j.title}</h3>
                  <p className="muted m0">{j.company && (j.company.company || j.company.name)} · 📍 {j.location}</p>
                  <p className="muted clamp">{j.description}</p>
                  <Chips items={j.skills} />
                  {j.applied ? <button className="btn block" disabled>✓ Applied</button> : <button className="btn primary block" onClick={() => apply(j)}>Apply now</button>}
                </div>
              ))}
            </div>
          );
        }}
      </Gate>
    </>
  );
}

/* ---------------- Applications ---------------- */
export function StudentApplications() {
  const q = useApi('/student/applications');
  const refs = useApi('/student/referrals');
  return (
    <>
      <PageHeader title="Applications & referrals" sub="Track every job you applied for and who referred you" />
      <Gate q={q}>
        {(list) => (
          <Card title="Applications">
            {list.length === 0 ? <Empty icon="📄" title="No applications yet" action={<Link to="/student/jobs" className="btn primary sm">Browse jobs</Link>} /> : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Job</th><th>Company</th><th>Applied</th><th>Referred by</th><th>Status</th></tr></thead>
                  <tbody>
                    {list.map((a) => (
                      <tr key={a._id}>
                        <td><b>{a.job && a.job.title}</b></td>
                        <td>{a.job && a.job.company && (a.job.company.company || a.job.company.name)}</td>
                        <td>{dt(a.createdAt)}</td>
                        <td>{a.referredBy ? `🤝 ${a.referredBy.name}` : '—'}</td>
                        <td><Badge>{a.status}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}
      </Gate>
      <Gate q={refs}>
        {(list) => list.length > 0 && (
          <Card title="Trainer referrals">
            {list.map((r) => (
              <div className="list-row" key={r._id}>
                <div><b>{r.job && r.job.title}</b><small>Referred by {r.trainer && r.trainer.name}{r.note ? ` · "${r.note}"` : ''}</small></div>
                <Badge>{r.status}</Badge>
              </div>
            ))}
          </Card>
        )}
      </Gate>
    </>
  );
}

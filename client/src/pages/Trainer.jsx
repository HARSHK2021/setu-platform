import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useApi, useAct, useForm } from '../hooks';
import { PageHeader, Card, StatCard, Gate, Badge, Empty, Field, Modal, Chips, Stars, Avatar, Bars, inr, dt, dtTime } from '../components/ui.jsx';

const VetBanner = ({ vetted }) =>
  vetted ? null : <div className="note warn">⏳ Your trainer profile is awaiting vetting by Setu admin. You will be able to create batches and refer students once approved.</div>;

/* ---------------- Dashboard ---------------- */
export function TrainerDashboard() {
  const q = useApi('/trainer/dashboard');
  return (
    <>
      <PageHeader title="Trainer dashboard" sub="Teach, guide and refer. You earn twice." />
      <Gate q={q}>
        {(d) => (
          <>
            <VetBanner vetted={d.stats.vetted} />
            <div className="grid stats">
              <StatCard icon="🎓" label="Active batches" value={d.stats.activeBatches} hint={`${d.stats.batches} total`} tone="blue" />
              <StatCard icon="👥" label="Students taught" value={d.stats.students} tone="teal" />
              <StatCard icon="💵" label="Training earnings" value={inr(d.stats.trainingEarnings)} tone="purple" />
              <StatCard icon="🤝" label="Referral earnings" value={inr(d.stats.referralEarnings)} hint={`${d.stats.hired} hired of ${d.stats.referrals}`} tone="navy" />
            </div>
            <div className="grid two">
              <Card title="Earnings by month"><Bars data={d.earningsByMonth} format={inr} tone="teal" /></Card>
              <Card title="Upcoming classes" action={<Link className="link" to="/trainer/batches">Manage →</Link>}>
                {d.sessions.length === 0 ? <Empty icon="📅" title="No upcoming classes" text="Add sessions to your batches." /> : d.sessions.map((s, i) => (
                  <div className="list-row" key={i}><div><b>{s.topic}</b><small>{s.batch}</small></div><span>{dtTime(s.date)}</span></div>
                ))}
              </Card>
            </div>
            <div className="grid two">
              <Card title="My batches">
                {d.batches.length === 0 ? <Empty icon="🎓" title="No batches yet" /> : d.batches.map((b) => (
                  <div className="list-row" key={b._id}><div><b>{b.title}</b><small>{b.students}/{b.maxStudents} students</small></div><Badge>{b.status}</Badge></div>
                ))}
              </Card>
              <Card title="Recent referrals" action={<Link className="link" to="/trainer/referrals">All →</Link>}>
                {d.referrals.length === 0 ? <Empty icon="🤝" title="No referrals yet" /> : d.referrals.map((r) => (
                  <div className="list-row" key={r._id}><div><b>{r.student && r.student.name}</b><small>{r.job && r.job.title}</small></div><Badge>{r.status}</Badge></div>
                ))}
              </Card>
            </div>
          </>
        )}
      </Gate>
    </>
  );
}

/* ---------------- Batches ---------------- */
const emptyBatch = { title: '', skill: '', description: '', fee: '', weeks: 8, startDate: '', schedule: '', maxStudents: 30 };
export function TrainerBatches() {
  const q = useApi('/trainer/batches');
  const { run, busy } = useAct();
  const [create, setCreate] = useState(false);
  const [f, on, setF] = useForm(emptyBatch);
  const [manage, setManage] = useState(null);
  const [s, onS, setS] = useForm({ topic: '', date: '', link: '' });

  const submit = async (e) => {
    e.preventDefault();
    const r = await run(() => api.post('/trainer/batches', f), 'Batch created');
    if (r) { setCreate(false); setF(emptyBatch); q.reload(); }
  };
  const addSession = async (e) => {
    e.preventDefault();
    const r = await run(() => api.post(`/trainer/batches/${manage._id}/sessions`, s), 'Class scheduled');
    if (r && r.data) { setManage(r.data); setS({ topic: '', date: '', link: '' }); q.reload(); }
  };
  const toggle = async (sess) => {
    const r = await run(() => api.put(`/trainer/batches/${manage._id}/sessions/${sess._id}`, {}));
    if (r && r.data) { setManage(r.data); q.reload(); }
  };
  const setStatus = async (b, status) => {
    const r = await run(() => api.put(`/trainer/batches/${b._id}`, { status }), `Batch marked ${status}`);
    if (r) q.reload();
  };

  return (
    <>
      <PageHeader title="My batches" sub="Create batches, schedule weekly classes and track your students" action={<button className="btn primary" onClick={() => setCreate(true)}>+ New batch</button>} />
      <Gate q={q}>
        {(list) => list.length === 0 ? <Card><Empty icon="🎓" title="No batches yet" text="Create your first batch to start teaching." /></Card> : (
          <div className="grid cards">
            {list.map((b) => (
              <div className="item-card" key={b._id}>
                <div className="row between"><Badge>{b.status}</Badge><b className="price">{b.fee ? inr(b.fee) : 'Free'}</b></div>
                <h3>{b.title}</h3>
                <p className="muted clamp">{b.description}</p>
                <div className="meta"><span>👥 {b.students.length}/{b.maxStudents}</span><span>🗓️ {b.weeks} wks</span><span>🕑 {b.schedule || 'TBA'}</span></div>
                {b.college && <p className="muted m0">🏫 {b.college.name}</p>}
                <div className="avatar-stack">{b.students.slice(0, 6).map((st) => <Avatar key={st._id} name={st.name} color={st.avatarColor} size={28} />)}</div>
                <div className="row gap">
                  <button className="btn primary sm" onClick={() => setManage(b)}>Classes ({b.sessions.length})</button>
                  {b.status === 'upcoming' && <button className="btn sm" onClick={() => setStatus(b, 'ongoing')}>Start</button>}
                  {b.status === 'ongoing' && <button className="btn sm" onClick={() => setStatus(b, 'completed')}>Complete</button>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Gate>

      <Modal open={create} onClose={() => setCreate(false)} title="Create a training batch" wide>
        <form className="form" onSubmit={submit}>
          <Field label="Title"><input name="title" value={f.title} onChange={on} required placeholder="Full-Stack Web Development with React & Node" /></Field>
          <div className="two-col">
            <Field label="Skill"><input name="skill" value={f.skill} onChange={on} placeholder="Web Development" /></Field>
            <Field label="Fee per student (₹)"><input name="fee" type="number" min="0" value={f.fee} onChange={on} /></Field>
          </div>
          <Field label="Description"><textarea name="description" rows="3" value={f.description} onChange={on} /></Field>
          <div className="two-col">
            <Field label="Start date"><input name="startDate" type="date" value={f.startDate} onChange={on} /></Field>
            <Field label="Weekly schedule"><input name="schedule" value={f.schedule} onChange={on} placeholder="Saturdays, 10 AM - 12 PM" /></Field>
          </div>
          <div className="two-col">
            <Field label="Duration (weeks)"><input name="weeks" type="number" min="1" value={f.weeks} onChange={on} /></Field>
            <Field label="Max students"><input name="maxStudents" type="number" min="1" value={f.maxStudents} onChange={on} /></Field>
          </div>
          <button className="btn primary block" disabled={busy}>Create batch</button>
        </form>
      </Modal>

      <Modal open={!!manage} onClose={() => setManage(null)} title={manage ? `Classes: ${manage.title}` : ''} wide>
        {manage && (
          <>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Topic</th><th>Date</th><th>Status</th><th /></tr></thead>
                <tbody>
                  {manage.sessions.length === 0 && <tr><td colSpan="4" className="muted">No classes scheduled yet</td></tr>}
                  {manage.sessions.map((x) => (
                    <tr key={x._id}>
                      <td>{x.topic}</td><td>{dtTime(x.date)}</td>
                      <td><Badge tone={x.done ? 'good' : 'warn'}>{x.done ? 'completed' : 'upcoming'}</Badge></td>
                      <td><button className="btn sm" onClick={() => toggle(x)}>{x.done ? 'Reopen' : 'Mark done'}</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h4>Schedule a class</h4>
            <form className="form" onSubmit={addSession}>
              <div className="two-col">
                <Field label="Topic"><input name="topic" value={s.topic} onChange={onS} required /></Field>
                <Field label="Date & time"><input name="date" type="datetime-local" value={s.date} onChange={onS} required /></Field>
              </div>
              <Field label="Meeting link"><input name="link" value={s.link} onChange={onS} placeholder="https://meet..." /></Field>
              <button className="btn primary" disabled={busy}>Add class</button>
            </form>
          </>
        )}
      </Modal>
    </>
  );
}

/* ---------------- Students & refer ---------------- */
export function TrainerStudents() {
  const q = useApi('/trainer/students');
  const jobs = useApi('/trainer/jobs');
  const { run, busy } = useAct();
  const [sel, setSel] = useState(null);
  const [f, on, setF] = useForm({ jobId: '', note: '' });

  const submit = async (e) => {
    e.preventDefault();
    const r = await run(() => api.post('/trainer/referrals', { studentId: sel._id, ...f }), 'Referral sent to the company 🤝');
    if (r) { setSel(null); setF({ jobId: '', note: '' }); q.reload(); }
  };

  return (
    <>
      <PageHeader title="My students" sub="Refer your top performers to hiring companies and earn a referral fee on hire" />
      <Gate q={q}>
        {(list) => list.length === 0 ? <Card><Empty icon="👥" title="No students yet" text="Students appear here once they join your batches." /></Card> : (
          <div className="grid cards">
            {list.map((s) => (
              <div className="item-card" key={s._id}>
                <div className="trainer-line"><Avatar name={s.name} color={s.avatarColor} /><div><b>{s.name}</b><small>{s.college && s.college.name}</small></div><Stars value={s.rating} count={s.ratingCount} /></div>
                <p className="muted m0">{s.headline || `${s.branch || ''} ${s.year || ''}`}</p>
                <Chips items={s.skills} />
                <p className="muted m0">Batches: {s.batches.join(', ')}</p>
                {(s.portfolio || []).length > 0 && <p className="m0">{s.portfolio.map((p) => <a key={p.title} className="link mr" href={p.link} target="_blank" rel="noreferrer">{p.title}</a>)}</p>}
                <button className="btn primary block" onClick={() => setSel(s)}>🤝 Refer to a job {s.referralCount ? `(${s.referralCount} sent)` : ''}</button>
              </div>
            ))}
          </div>
        )}
      </Gate>
      <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? `Refer ${sel.name}` : ''}>
        <form className="form" onSubmit={submit}>
          <Field label="Job">
            <select name="jobId" value={f.jobId} onChange={on} required>
              <option value="">Select an open job…</option>
              {(jobs.data || []).map((j) => <option key={j._id} value={j._id}>{j.title} - {j.company && (j.company.company || j.company.name)}</option>)}
            </select>
          </Field>
          <Field label="Why do you recommend them?"><textarea name="note" rows="3" value={f.note} onChange={on} /></Field>
          <p className="note">💡 If hired, the company pays a referral fee and you receive your share in your wallet.</p>
          <button className="btn primary block" disabled={busy}>Send referral</button>
        </form>
      </Modal>
    </>
  );
}

/* ---------------- Referrals ---------------- */
export function TrainerReferrals() {
  const q = useApi('/trainer/referrals');
  return (
    <>
      <PageHeader title="Referrals" sub="Track every student you referred and your referral earnings" />
      <Gate q={q}>
        {(list) => (
          <Card>
            {list.length === 0 ? <Empty icon="🤝" title="No referrals yet" action={<Link to="/trainer/students" className="btn primary sm">Refer a student</Link>} /> : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Student</th><th>Job</th><th>Company</th><th>Sent</th><th>Status</th><th className="r">Fee earned</th></tr></thead>
                  <tbody>
                    {list.map((r) => (
                      <tr key={r._id}>
                        <td><b>{r.student && r.student.name}</b></td>
                        <td>{r.job && r.job.title}</td>
                        <td>{r.job && r.job.company && (r.job.company.company || r.job.company.name)}</td>
                        <td>{dt(r.createdAt)}</td>
                        <td><Badge>{r.status}</Badge></td>
                        <td className="r">{r.feePaid ? inr(r.feePaid) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}
      </Gate>
    </>
  );
}

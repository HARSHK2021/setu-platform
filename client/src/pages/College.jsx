import { useState } from 'react';
import api from '../api';
import { useApi, useAct, useForm } from '../hooks';
import { PageHeader, Card, StatCard, Gate, Badge, Empty, Field, Modal, Chips, Stars, Avatar, Funnel, Progress, inr, dt } from '../components/ui.jsx';

/* ---------------- Dashboard ---------------- */
export function CollegeDashboard() {
  const q = useApi('/college/dashboard');
  return (
    <>
      <Gate q={q}>
        {(d) => (
          <>
            <PageHeader title={d.college ? d.college.name : 'College dashboard'} sub={d.college ? `${d.college.city || ''}${d.college.state ? ', ' + d.college.state : ''} · ${d.college.tier}` : ''} action={d.college && <Badge tone={d.college.verified ? 'good' : 'warn'}>{d.college.verified ? 'Verified partner' : 'Verification pending'}</Badge>} />
            <div className="grid stats">
              <StatCard icon="👥" label="Students on Setu" value={d.stats.students} hint={`${d.stats.enrolled} in training`} tone="blue" />
              <StatCard icon="🎓" label="Active batches" value={d.stats.activeBatches} hint={`${d.stats.batches} total`} tone="teal" />
              <StatCard icon="🏆" label="Students placed" value={d.stats.placed} hint={`${d.stats.placementRate}% placement rate`} tone="purple" />
              <StatCard icon="⭐" label="Avg. student rating" value={d.stats.avgRating || '—'} hint={`Wallet ${inr(d.stats.wallet)}`} tone="navy" />
            </div>
            <div className="grid two">
              <Card title="Student journey funnel"><Funnel data={d.funnel} /></Card>
              <Card title="Placement rate"><Progress value={d.stats.placementRate} tone="teal" /><p className="muted">{d.stats.placementRate}% of your students have been hired through Setu referrals and applications. Better skills and placements, without extra effort.</p></Card>
            </div>
          </>
        )}
      </Gate>
    </>
  );
}

/* ---------------- Students ---------------- */
export function CollegeStudents() {
  const q = useApi('/college/students');
  const { run, busy } = useAct();
  const [add, setAdd] = useState(false);
  const [f, on, setF] = useForm({ name: '', email: '', branch: '', year: '' });
  const [search, setSearch] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    const r = await run(() => api.post('/college/students', f), 'Student account created (password: Student@123)');
    if (r) { setAdd(false); setF({ name: '', email: '', branch: '', year: '' }); q.reload(); }
  };

  return (
    <>
      <PageHeader title="Students" sub="Everyone from your campus on Setu" action={<button className="btn primary" onClick={() => setAdd(true)}>+ Add student</button>} />
      <input className="search" placeholder="Search students…" value={search} onChange={(e) => setSearch(e.target.value)} />
      <Gate q={q}>
        {(list) => {
          const items = list.filter((s) => (s.name + s.email + (s.branch || '')).toLowerCase().includes(search.toLowerCase()));
          return (
            <Card>
              {items.length === 0 ? <Empty icon="👥" title="No students found" /> : (
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Student</th><th>Course</th><th>Skills</th><th>Training</th><th>Rating</th></tr></thead>
                    <tbody>
                      {items.map((s) => (
                        <tr key={s._id}>
                          <td><div className="row gap"><Avatar name={s.name} color={s.avatarColor} size={30} /><div><b>{s.name}</b><small>{s.email}</small></div></div></td>
                          <td>{s.branch} {s.year}</td>
                          <td><Chips items={s.skills} /></td>
                          <td>{s.batches.length ? s.batches.join(', ') : <span className="muted">Not enrolled</span>}</td>
                          <td><Stars value={s.rating} count={s.ratingCount} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          );
        }}
      </Gate>
      <Modal open={add} onClose={() => setAdd(false)} title="Add a student">
        <form className="form" onSubmit={submit}>
          <Field label="Full name"><input name="name" value={f.name} onChange={on} required /></Field>
          <Field label="Email"><input name="email" type="email" value={f.email} onChange={on} required /></Field>
          <div className="two-col">
            <Field label="Branch"><input name="branch" value={f.branch} onChange={on} /></Field>
            <Field label="Year"><input name="year" value={f.year} onChange={on} /></Field>
          </div>
          <p className="note">The student can log in with the default password <b>Student@123</b> and change it from their profile.</p>
          <button className="btn primary block" disabled={busy}>Create account</button>
        </form>
      </Modal>
    </>
  );
}

/* ---------------- Batches ---------------- */
const emptyBatch = { title: '', skill: '', description: '', trainer: '', fee: '', weeks: 8, startDate: '', schedule: '', maxStudents: 30 };
export function CollegeBatches() {
  const q = useApi('/college/batches');
  const trainers = useApi('/college/trainers');
  const students = useApi('/college/students');
  const { run, busy } = useAct();
  const [create, setCreate] = useState(false);
  const [f, on, setF] = useForm(emptyBatch);
  const [enroll, setEnroll] = useState(null);
  const [picked, setPicked] = useState([]);

  const submit = async (e) => {
    e.preventDefault();
    const r = await run(() => api.post('/college/batches', f), 'Batch created and trainer notified');
    if (r) { setCreate(false); setF(emptyBatch); q.reload(); }
  };
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const doEnroll = async () => {
    const r = await run(() => api.post(`/college/batches/${enroll._id}/enroll`, { studentIds: picked }), `Enrolled ${picked.length} students (fees paid from college wallet)`);
    if (r) { setEnroll(null); setPicked([]); q.reload(); students.reload(); }
  };

  const eligible = enroll && (students.data || []).filter((s) => !enroll.students.some((x) => x._id === s._id));

  return (
    <>
      <PageHeader title="Training batches" sub="Bring a vetted MNC trainer to campus and enrol students in bulk" action={<button className="btn primary" onClick={() => setCreate(true)}>+ New campus batch</button>} />
      <Gate q={q}>
        {(list) => list.length === 0 ? <Card><Empty icon="🎓" title="No campus batches yet" text="Create a batch and assign a vetted trainer." /></Card> : (
          <div className="grid cards">
            {list.map((b) => (
              <div className="item-card" key={b._id}>
                <div className="row between"><Badge>{b.status}</Badge><b className="price">{b.fee ? `${inr(b.fee)}/student` : 'Free'}</b></div>
                <h3>{b.title}</h3>
                <p className="muted m0">Trainer: <b>{b.trainer && b.trainer.name}</b> · {b.trainer && b.trainer.currentEmployer}</p>
                <div className="meta"><span>👥 {b.students.length}/{b.maxStudents}</span><span>🗓️ {b.weeks} wks</span><span>🕑 {b.schedule || 'TBA'}</span></div>
                <Progress value={(b.students.length / b.maxStudents) * 100} />
                <button className="btn primary block" disabled={b.status === 'completed'} onClick={() => { setEnroll(b); setPicked([]); }}>Enrol students</button>
              </div>
            ))}
          </div>
        )}
      </Gate>

      <Modal open={create} onClose={() => setCreate(false)} title="Create a campus batch" wide>
        <form className="form" onSubmit={submit}>
          <Field label="Trainer">
            <select name="trainer" value={f.trainer} onChange={on} required>
              <option value="">Select a vetted trainer…</option>
              {(trainers.data || []).map((t) => <option key={t._id} value={t._id}>{t.name} - {t.currentEmployer} ({(t.expertise || []).join(', ')}) ★{t.rating || 'New'}</option>)}
            </select>
          </Field>
          <Field label="Title"><input name="title" value={f.title} onChange={on} required /></Field>
          <div className="two-col">
            <Field label="Skill"><input name="skill" value={f.skill} onChange={on} /></Field>
            <Field label="Fee per student (₹)"><input name="fee" type="number" min="0" value={f.fee} onChange={on} /></Field>
          </div>
          <Field label="Description"><textarea name="description" rows="2" value={f.description} onChange={on} /></Field>
          <div className="two-col">
            <Field label="Start date"><input name="startDate" type="date" value={f.startDate} onChange={on} /></Field>
            <Field label="Schedule"><input name="schedule" value={f.schedule} onChange={on} placeholder="Saturdays 10 AM" /></Field>
          </div>
          <div className="two-col">
            <Field label="Weeks"><input name="weeks" type="number" min="1" value={f.weeks} onChange={on} /></Field>
            <Field label="Max students"><input name="maxStudents" type="number" min="1" value={f.maxStudents} onChange={on} /></Field>
          </div>
          <button className="btn primary block" disabled={busy}>Create batch</button>
        </form>
      </Modal>

      <Modal open={!!enroll} onClose={() => setEnroll(null)} title={enroll ? `Enrol students: ${enroll.title}` : ''} wide>
        {enroll && (
          <>
            <p className="muted">Fee {inr(enroll.fee)} per student will be paid from your college wallet. Selected: <b>{picked.length}</b> · Total <b>{inr(enroll.fee * picked.length)}</b></p>
            <div className="pick-list">
              {eligible.length === 0 ? <p className="muted">All your students are already enrolled.</p> : eligible.map((s) => (
                <label key={s._id} className={`pick ${picked.includes(s._id) ? 'on' : ''}`}>
                  <input type="checkbox" checked={picked.includes(s._id)} onChange={() => toggle(s._id)} />
                  <Avatar name={s.name} color={s.avatarColor} size={28} /><span>{s.name}<small>{s.branch} {s.year}</small></span>
                </label>
              ))}
            </div>
            <button className="btn primary block" disabled={busy || !picked.length} onClick={doEnroll}>Enrol {picked.length} students</button>
          </>
        )}
      </Modal>
    </>
  );
}

/* ---------------- Placements ---------------- */
export function CollegePlacements() {
  const q = useApi('/college/placements');
  return (
    <>
      <PageHeader title="Placements" sub="Shortlists, interviews and hires of your students" />
      <Gate q={q}>
        {(list) => (
          <Card>
            {list.length === 0 ? <Empty icon="🏆" title="No placement activity yet" /> : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Student</th><th>Role</th><th>Company</th><th>Package</th><th>Referred by</th><th>Updated</th><th>Status</th></tr></thead>
                  <tbody>
                    {list.map((a) => (
                      <tr key={a._id}>
                        <td><b>{a.student && a.student.name}</b><small>{a.student && a.student.branch}</small></td>
                        <td>{a.job && a.job.title}</td>
                        <td>{a.job && a.job.company && (a.job.company.company || a.job.company.name)}</td>
                        <td>{a.job && a.job.salary}</td>
                        <td>{a.referredBy ? a.referredBy.name : '—'}</td>
                        <td>{dt(a.updatedAt)}</td>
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
    </>
  );
}

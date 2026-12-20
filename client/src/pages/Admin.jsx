import { useState, useEffect } from 'react';
import api from '../api';
import { useApi, useAct, useForm } from '../hooks';
import { PageHeader, Card, StatCard, Gate, Badge, Empty, Field, Tabs, Avatar, Bars, inr, dt } from '../components/ui.jsx';

/* ---------------- Dashboard ---------------- */
export function AdminDashboard() {
  const q = useApi('/admin/dashboard');
  const { run } = useAct();
  const vet = async (u) => { const r = await run(() => api.put(`/admin/users/${u._id}/vet`, { vetted: true }), `${u.name} is now vetted`); if (r) q.reload(); };
  const verify = async (c) => { const r = await run(() => api.put(`/admin/colleges/${c._id}/verify`, { verified: true }), `${c.name} verified`); if (r) q.reload(); };
  return (
    <>
      <PageHeader title="Admin dashboard" sub="Trust foundation: escrow payments, vetted trainers, ratings" />
      <Gate q={q}>
        {(d) => (
          <>
            <div className="grid stats">
              <StatCard icon="💸" label="Platform revenue" value={inr(d.stats.revenue)} hint={`GMV ${inr(d.stats.gmv)}`} tone="teal" />
              <StatCard icon="🔒" label="Held in escrow" value={inr(d.stats.escrowHeld)} hint={`${d.stats.projects} projects`} tone="blue" />
              <StatCard icon="👥" label="Students" value={d.stats.students} hint={`${d.stats.colleges} colleges`} tone="purple" />
              <StatCard icon="🧑‍🏫" label="Trainers" value={d.stats.trainers} hint={`${d.stats.companies} companies`} tone="navy" />
            </div>
            <div className="grid stats">
              <StatCard icon="✅" label="Projects completed" value={d.stats.completedProjects} tone="teal" />
              <StatCard icon="🎓" label="Training batches" value={d.stats.batches} tone="blue" />
              <StatCard icon="🚀" label="Jobs posted" value={d.stats.jobs} tone="purple" />
              <StatCard icon="🎉" label="Total hires" value={d.stats.hires} tone="navy" />
            </div>
            <div className="grid two">
              <Card title="Revenue by stream"><Bars data={d.revenueByType} format={inr} tone="teal" /></Card>
              <Card title="Revenue by month"><Bars data={d.revenueByMonth} format={inr} tone="blue" /></Card>
            </div>
            <div className="grid two">
              <Card title="Trainers awaiting vetting">
                {d.pendingTrainers.length === 0 ? <Empty icon="🧑‍🏫" title="No pending trainers" /> : d.pendingTrainers.map((t) => (
                  <div className="list-row" key={t._id}>
                    <div><b>{t.name}</b><small>{t.currentEmployer} · {t.experience} yrs · {(t.expertise || []).join(', ')}</small></div>
                    <button className="btn primary sm" onClick={() => vet(t)}>Approve</button>
                  </div>
                ))}
              </Card>
              <Card title="Colleges awaiting verification">
                {d.pendingColleges.length === 0 ? <Empty icon="🏫" title="No pending colleges" /> : d.pendingColleges.map((c) => (
                  <div className="list-row" key={c._id}>
                    <div><b>{c.name}</b><small>{c.city}</small></div>
                    <button className="btn primary sm" onClick={() => verify(c)}>Verify</button>
                  </div>
                ))}
              </Card>
            </div>
            <Card title="Newest members">
              {d.recentUsers.map((u) => (
                <div className="list-row" key={u._id}>
                  <div className="row gap"><Avatar name={u.name} color={u.avatarColor} size={30} /><div><b>{u.name}</b><small>{u.email}</small></div></div>
                  <div className="row gap"><Badge tone="info">{u.role}</Badge><small>{dt(u.createdAt)}</small></div>
                </div>
              ))}
            </Card>
          </>
        )}
      </Gate>
    </>
  );
}

/* ---------------- Users ---------------- */
export function AdminUsers() {
  const [role, setRole] = useState('');
  const [text, setText] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => { const t = setTimeout(() => setDebounced(text), 300); return () => clearTimeout(t); }, [text]);
  const q = useApi(`/admin/users?role=${role}&q=${encodeURIComponent(debounced)}`);
  const { run } = useAct();
  const toggle = async (u) => { const r = await run(() => api.put(`/admin/users/${u._id}/toggle`), u.active ? 'Account disabled' : 'Account enabled'); if (r) q.reload(); };
  const vet = async (u) => { const r = await run(() => api.put(`/admin/users/${u._id}/vet`, { vetted: !u.vetted }), u.vetted ? 'Vetting removed' : 'Trainer vetted'); if (r) q.reload(); };
  return (
    <>
      <PageHeader title="Users & vetting" sub="Manage every account, vet trainers and keep the network trustworthy" />
      <Tabs value={role} onChange={setRole} items={[['', 'All'], ['student', 'Students'], ['trainer', 'Trainers'], ['company', 'Companies'], ['college', 'Colleges'], ['admin', 'Admins']]} />
      <input className="search" placeholder="Search by name or email…" value={text} onChange={(e) => setText(e.target.value)} />
      <Gate q={q}>
        {(list) => (
          <Card>
            <div className="table-wrap">
              <table>
                <thead><tr><th>User</th><th>Role</th><th>College / company</th><th>Joined</th><th>Rating</th><th>Status</th><th /></tr></thead>
                <tbody>
                  {list.length === 0 && <tr><td colSpan="7" className="muted">No users found</td></tr>}
                  {list.map((u) => (
                    <tr key={u._id}>
                      <td><div className="row gap"><Avatar name={u.name} color={u.avatarColor} size={30} /><div><b>{u.name}</b><small>{u.email}</small></div></div></td>
                      <td><Badge tone="info">{u.role}</Badge></td>
                      <td>{u.company || (u.college && u.college.name) || u.currentEmployer || '—'}</td>
                      <td>{dt(u.createdAt)}</td>
                      <td>{u.rating ? `★ ${u.rating}` : '—'}</td>
                      <td><div className="row gap wrap"><Badge tone={u.active ? 'good' : 'bad'}>{u.active ? 'active' : 'disabled'}</Badge>{u.role === 'trainer' && <Badge tone={u.vetted ? 'good' : 'warn'}>{u.vetted ? 'vetted' : 'unvetted'}</Badge>}</div></td>
                      <td>
                        <div className="row gap">
                          {u.role === 'trainer' && <button className="btn sm" onClick={() => vet(u)}>{u.vetted ? 'Remove vetting' : 'Vet'}</button>}
                          {u.role !== 'admin' && <button className="btn sm" onClick={() => toggle(u)}>{u.active ? 'Disable' : 'Enable'}</button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </Gate>
    </>
  );
}

/* ---------------- Colleges ---------------- */
export function AdminColleges() {
  const q = useApi('/admin/colleges');
  const { run } = useAct();
  const toggle = async (c) => { const r = await run(() => api.put(`/admin/colleges/${c._id}/verify`, { verified: !c.verified }), c.verified ? 'Verification removed' : 'College verified'); if (r) q.reload(); };
  return (
    <>
      <PageHeader title="Colleges" sub="Verify partner colleges that bring students and trust" />
      <Gate q={q}>
        {(list) => (
          <Card>
            <div className="table-wrap">
              <table>
                <thead><tr><th>College</th><th>Location</th><th>Tier</th><th>Students</th><th>Status</th><th /></tr></thead>
                <tbody>
                  {list.map((c) => (
                    <tr key={c._id}>
                      <td><b>{c.name}</b><small>{c.contactEmail}</small></td>
                      <td>{c.city}{c.state ? `, ${c.state}` : ''}</td>
                      <td>{c.tier}</td>
                      <td>{c.students}</td>
                      <td><Badge tone={c.verified ? 'good' : 'warn'}>{c.verified ? 'verified' : 'unverified'}</Badge></td>
                      <td><button className="btn sm" onClick={() => toggle(c)}>{c.verified ? 'Unverify' : 'Verify'}</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </Gate>
    </>
  );
}

/* ---------------- Transactions ---------------- */
const TYPES = [['', 'All'], ['escrow_fund', 'Escrow funded'], ['escrow_release', 'Escrow released'], ['training_fee', 'Training fees'], ['referral_fee', 'Referral fees'], ['topup', 'Top-ups'], ['withdrawal', 'Withdrawals']];
export function AdminTransactions() {
  const [type, setType] = useState('');
  const q = useApi(`/admin/transactions?type=${type}`);
  const name = (u) => (u ? u.company || u.name : 'Setu / bank');
  return (
    <>
      <PageHeader title="Transactions" sub="Every rupee moved across the platform" />
      <Tabs value={type} onChange={setType} items={TYPES} />
      <Gate q={q}>
        {(list) => (
          <Card>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>Type</th><th>From</th><th>To</th><th>Details</th><th className="r">Amount</th><th className="r">Setu fee</th></tr></thead>
                <tbody>
                  {list.length === 0 && <tr><td colSpan="7" className="muted">No transactions</td></tr>}
                  {list.map((t) => (
                    <tr key={t._id}>
                      <td>{dt(t.createdAt)}</td>
                      <td><Badge tone="info">{t.type.replace('_', ' ')}</Badge></td>
                      <td>{name(t.from)}</td><td>{name(t.to)}</td>
                      <td>{t.description}</td>
                      <td className="r">{inr(t.amount)}</td>
                      <td className="r">{t.fee ? inr(t.fee) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </Gate>
    </>
  );
}

/* ---------------- Settings ---------------- */
export function AdminSettings() {
  const q = useApi('/admin/settings');
  const { run, busy } = useAct();
  const [f, on, setF] = useForm({ commissionPct: '', referralFee: '', trainerSharePct: '' });
  useEffect(() => { if (q.data) setF({ commissionPct: q.data.commissionPct, referralFee: q.data.referralFee, trainerSharePct: q.data.trainerSharePct }); }, [q.data]); // eslint-disable-line
  const save = async (e) => { e.preventDefault(); const r = await run(() => api.put('/admin/settings', f), 'Settings saved'); if (r) q.reload(); };
  return (
    <>
      <PageHeader title="Platform settings" sub="Revenue model: how Setu earns on projects, training and referrals" />
      <Gate q={q}>
        {() => (
          <Card title="Revenue settings">
            <form className="form narrow" onSubmit={save}>
              <Field label="Commission on projects & training fees (%)" hint="Deducted from escrow releases and training fees"><input name="commissionPct" type="number" min="0" max="50" step="0.5" value={f.commissionPct} onChange={on} /></Field>
              <Field label="Referral fee per hire (₹)" hint="Paid by the hiring company when a referred student is hired"><input name="referralFee" type="number" min="0" value={f.referralFee} onChange={on} /></Field>
              <Field label="Trainer's share of the referral fee (%)" hint="Setu keeps the rest"><input name="trainerSharePct" type="number" min="0" max="100" value={f.trainerSharePct} onChange={on} /></Field>
              <button className="btn primary" disabled={busy}>Save settings</button>
            </form>
          </Card>
        )}
      </Gate>
    </>
  );
}

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useApi, useAct, useForm } from '../hooks';
import { useAuth } from '../context/AuthContext.jsx';
import { PageHeader, Card, Gate, Badge, Empty, Field, StatCard, Modal, Progress, Chips, inr, dt, dtTime } from '../components/ui.jsx';

const TYPE_LABEL = { topup: 'Wallet top-up', withdrawal: 'Withdrawal', escrow_fund: 'Escrow funded', escrow_release: 'Escrow released', training_fee: 'Training fee', referral_fee: 'Referral fee' };

/* ---------------- Wallet ---------------- */
export function Wallet() {
  const q = useApi('/common/wallet');
  const { run, busy } = useAct();
  const { refresh } = useAuth();
  const [modal, setModal] = useState(null); // 'topup' | 'withdraw'
  const [amount, setAmount] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    const r = await run(() => api.post(`/common/wallet/${modal}`, { amount }), modal === 'topup' ? 'Wallet topped up' : 'Withdrawal initiated');
    if (r) {
      setModal(null);
      setAmount('');
      q.reload();
      refresh();
    }
  };

  return (
    <>
      <PageHeader title="Wallet" sub="Your balance, escrow payments and earnings in one trusted place" />
      <Gate q={q}>
        {(d) => (
          <>
            <div className="grid stats">
              <StatCard icon="💰" label="Available balance" value={inr(d.balance)} tone="teal" />
              <StatCard icon="⬇️" label="Total received" value={inr(d.inflow)} tone="blue" />
              <StatCard icon="⬆️" label="Total paid out" value={inr(d.outflow)} tone="purple" />
            </div>
            <Card
              title="Transactions"
              action={
                <div className="row gap">
                  <button className="btn primary sm" onClick={() => setModal('topup')}>+ Add money</button>
                  <button className="btn sm" onClick={() => setModal('withdraw')}>Withdraw</button>
                </div>
              }
            >
              {d.items.length === 0 ? (
                <Empty icon="💳" title="No transactions yet" text="Add money to your wallet to get started." />
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr><th>Date</th><th>Type</th><th>Details</th><th>Setu fee</th><th className="r">Amount</th></tr>
                    </thead>
                    <tbody>
                      {d.items.map((t) => (
                        <tr key={t._id}>
                          <td>{dt(t.createdAt)}</td>
                          <td><Badge tone={t.direction === 'in' ? 'good' : 'bad'}>{TYPE_LABEL[t.type] || t.type}</Badge></td>
                          <td>{t.description}</td>
                          <td>{t.fee ? inr(t.fee) : '—'}</td>
                          <td className={`r ${t.value >= 0 ? 'pos' : 'neg'}`}>{t.value >= 0 ? '+' : '-'}{inr(Math.abs(t.value))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
            <Modal open={!!modal} onClose={() => setModal(null)} title={modal === 'topup' ? 'Add money to wallet' : 'Withdraw to bank'}>
              <form className="form" onSubmit={submit}>
                <Field label="Amount (₹)" hint={modal === 'topup' ? 'Demo payment gateway: no real money is charged.' : `Available: ${inr(d.balance)}`}>
                  <input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus />
                </Field>
                <div className="row gap">
                  {[1000, 5000, 10000].map((n) => <button type="button" key={n} className="btn sm" onClick={() => setAmount(String(n))}>{inr(n)}</button>)}
                </div>
                <button className="btn primary block" disabled={busy}>{modal === 'topup' ? 'Add money' : 'Withdraw'}</button>
              </form>
            </Modal>
          </>
        )}
      </Gate>
    </>
  );
}

/* ---------------- Notifications ---------------- */
export function Notifications() {
  const q = useApi('/common/notifications');
  const { run } = useAct();
  const ICON = { payment: '💰', project: '💼', job: '🚀', referral: '🤝', batch: '🎓', review: '⭐', account: '🛡️', proposal: '📨', info: '🔔' };
  const markAll = async () => { await run(() => api.put('/common/notifications/read-all')); q.reload(); };
  const markOne = async (n) => { if (!n.read) { await api.put(`/common/notifications/${n._id}/read`).catch(() => {}); q.reload(); } };

  return (
    <>
      <PageHeader title="Notifications" sub="Stay on top of proposals, payments, classes and hiring updates" action={<button className="btn sm" onClick={markAll}>Mark all as read</button>} />
      <Gate q={q}>
        {(d) =>
          d.items.length === 0 ? (
            <Card><Empty icon="🔔" title="You're all caught up" /></Card>
          ) : (
            <Card className="flush">
              {d.items.map((n) => (
                <div key={n._id} className={`notif ${n.read ? '' : 'unread'}`} onClick={() => markOne(n)}>
                  <span className="notif-icon">{ICON[n.type] || '🔔'}</span>
                  <div>
                    <b>{n.title}</b>
                    <p>{n.message}</p>
                    <small>{dtTime(n.createdAt)}</small>
                  </div>
                  {n.link && <Link className="btn sm" to={n.link}>View</Link>}
                </div>
              ))}
            </Card>
          )
        }
      </Gate>
    </>
  );
}

/* ---------------- Profile ---------------- */
export function Profile() {
  const { user, setUser } = useAuth();
  const { run, busy } = useAct();
  const portfolioText = (user.portfolio || []).map((p) => `${p.title} | ${p.link || ''}`).join('\n');
  const [f, on, setF] = useForm({
    name: user.name || '', phone: user.phone || '', headline: user.headline || '', bio: user.bio || '', location: user.location || '',
    skills: (user.skills || []).join(', '), branch: user.branch || '', year: user.year || '', portfolio: portfolioText,
    company: user.company || '', industry: user.industry || '', website: user.website || '',
    expertise: (user.expertise || []).join(', '), experience: user.experience || '', currentEmployer: user.currentEmployer || '',
  });
  const [pw, onPw, setPw] = useForm({ currentPassword: '', newPassword: '' });
  const reviews = useApi(`/common/reviews/${user._id}`);

  useEffect(() => { document.title = 'Profile · Setu'; }, []);

  const save = async (e) => {
    e.preventDefault();
    const body = { ...f, portfolio: f.portfolio.split('\n').map((l) => { const [title, link] = l.split('|').map((s) => s.trim()); return { title, link }; }).filter((p) => p.title) };
    const r = await run(() => api.put('/auth/me', body), 'Profile updated');
    if (r && r.data) setUser(r.data);
  };
  const changePw = async (e) => {
    e.preventDefault();
    const r = await run(() => api.put('/auth/password', pw), 'Password changed');
    if (r) setPw({ currentPassword: '', newPassword: '' });
  };

  const role = user.role;
  const strengthFields = [f.headline, f.bio, f.location, f.skills || f.expertise || f.industry, f.phone];
  const strength = Math.round((strengthFields.filter(Boolean).length / strengthFields.length) * 100);

  return (
    <>
      <PageHeader title="My profile" sub="One profile that follows you across learning, work and hiring" />
      <div className="grid two-wide">
        <Card title="Profile details">
          <form className="form" onSubmit={save}>
            <div className="two-col">
              <Field label={role === 'company' ? 'Contact name' : 'Name'}><input name="name" value={f.name} onChange={on} required /></Field>
              <Field label="Phone"><input name="phone" value={f.phone} onChange={on} /></Field>
            </div>
            <Field label="Headline"><input name="headline" value={f.headline} onChange={on} placeholder="e.g. 3rd-year B.Tech | Aspiring full-stack developer" /></Field>
            <Field label="About"><textarea name="bio" rows="3" value={f.bio} onChange={on} /></Field>
            <Field label="Location"><input name="location" value={f.location} onChange={on} /></Field>
            {role === 'student' && (
              <>
                <div className="two-col">
                  <Field label="Branch"><input name="branch" value={f.branch} onChange={on} /></Field>
                  <Field label="Year"><input name="year" value={f.year} onChange={on} /></Field>
                </div>
                <Field label="Skills" hint="Comma separated"><input name="skills" value={f.skills} onChange={on} placeholder="React, Node.js, SQL" /></Field>
                <Field label="Portfolio" hint="One per line: Title | link"><textarea name="portfolio" rows="3" value={f.portfolio} onChange={on} placeholder="My website | https://..." /></Field>
              </>
            )}
            {role === 'trainer' && (
              <>
                <Field label="Expertise" hint="Comma separated"><input name="expertise" value={f.expertise} onChange={on} /></Field>
                <div className="two-col">
                  <Field label="Years of experience"><input name="experience" type="number" value={f.experience} onChange={on} /></Field>
                  <Field label="Current employer"><input name="currentEmployer" value={f.currentEmployer} onChange={on} /></Field>
                </div>
              </>
            )}
            {role === 'company' && (
              <>
                <div className="two-col">
                  <Field label="Company"><input name="company" value={f.company} onChange={on} /></Field>
                  <Field label="Industry"><input name="industry" value={f.industry} onChange={on} /></Field>
                </div>
                <Field label="Website"><input name="website" value={f.website} onChange={on} /></Field>
              </>
            )}
            <button className="btn primary" disabled={busy}>Save changes</button>
          </form>
        </Card>
        <div className="stack">
          <Card title="Profile strength">
            <Progress value={strength} />
            <p className="muted">{strength}% complete. A complete profile gets noticed faster by trainers and companies.</p>
            <div className="row gap wrap">
              <Badge tone="info">{role}</Badge>
              {role === 'trainer' && <Badge tone={user.vetted ? 'good' : 'warn'}>{user.vetted ? 'Vetted' : 'Awaiting vetting'}</Badge>}
              {user.college && <Badge tone="muted">{user.college.name}</Badge>}
            </div>
            {(user.skills || []).length > 0 && <Chips items={user.skills} />}
          </Card>
          <Card title="Ratings & reviews">
            <Gate q={reviews}>
              {(r) =>
                r.length === 0 ? <p className="muted">No reviews yet. Complete projects to earn ratings.</p> : r.map((x) => (
                  <div className="review" key={x._id}>
                    <b>{'★'.repeat(x.rating)}<span className="dim">{'★'.repeat(5 - x.rating)}</span></b>
                    <p>{x.comment}</p>
                    <small>{x.from && (x.from.company || x.from.name)} · {dt(x.createdAt)}</small>
                  </div>
                ))
              }
            </Gate>
          </Card>
          <Card title="Change password">
            <form className="form" onSubmit={changePw}>
              <Field label="Current password"><input type="password" name="currentPassword" value={pw.currentPassword} onChange={onPw} required /></Field>
              <Field label="New password"><input type="password" name="newPassword" value={pw.newPassword} onChange={onPw} minLength={6} required /></Field>
              <button className="btn" disabled={busy}>Update password</button>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}

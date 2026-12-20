import { useState, useEffect } from 'react';
import { NavLink, Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../api';
import { Logo, Avatar, inr } from './ui.jsx';

const NAV = {
  student: [
    ['/student', 'Dashboard', '🏠', true],
    ['/student/batches', 'Training', '🎓'],
    ['/student/projects', 'Find Projects', '💼'],
    ['/student/work', 'My Work', '🛠️'],
    ['/student/jobs', 'Jobs', '🚀'],
    ['/student/applications', 'Applications', '📄'],
  ],
  trainer: [
    ['/trainer', 'Dashboard', '🏠', true],
    ['/trainer/batches', 'My Batches', '🎓'],
    ['/trainer/students', 'Students', '👥'],
    ['/trainer/referrals', 'Referrals', '🤝'],
  ],
  company: [
    ['/company', 'Dashboard', '🏠', true],
    ['/company/projects', 'Projects & Escrow', '💼'],
    ['/company/jobs', 'Jobs & Hiring', '🚀'],
    ['/company/talent', 'Find Talent', '🔎'],
  ],
  college: [
    ['/college', 'Dashboard', '🏠', true],
    ['/college/students', 'Students', '👥'],
    ['/college/batches', 'Training Batches', '🎓'],
    ['/college/placements', 'Placements', '🏆'],
  ],
  admin: [
    ['/admin', 'Dashboard', '🏠', true],
    ['/admin/users', 'Users & Vetting', '👥'],
    ['/admin/colleges', 'Colleges', '🏫'],
    ['/admin/transactions', 'Transactions', '💳'],
    ['/admin/settings', 'Platform Settings', '⚙️'],
  ],
};
const ROLE_LABEL = { student: 'Student', trainer: 'Trainer', company: 'Company', college: 'College', admin: 'Admin' };

export default function Layout() {
  const { user, logout, refresh } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    setOpen(false);
    refresh(); // keeps the wallet balance in the top bar fresh
  }, [loc.pathname, refresh]);
  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .get('/common/notifications')
        .then((r) => alive && setUnread(r.data.unread))
        .catch(() => {});
    load();
    const t = setInterval(load, 30000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [loc.pathname]);

  const items = NAV[user.role] || [];
  const displayName = user.role === 'company' ? user.company || user.name : user.name;

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <Link to="/" className="side-logo">
          <Logo light size={30} />
        </Link>
        <div className="side-role">{ROLE_LABEL[user.role]} workspace</div>
        <nav>
          {items.map(([to, label, icon, end]) => (
            <NavLink key={to} to={to} end={!!end} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span>{icon}</span> {label}
            </NavLink>
          ))}
          <div className="nav-sep" />
          <NavLink to="/wallet" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}><span>💰</span> Wallet</NavLink>
          <NavLink to="/notifications" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <span>🔔</span> Notifications {unread > 0 && <em className="dot">{unread}</em>}
          </NavLink>
          <NavLink to="/profile" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}><span>👤</span> Profile</NavLink>
        </nav>
        <div className="side-foot">
          <Avatar name={displayName} color={user.avatarColor} />
          <div className="side-user">
            <b>{displayName}</b>
            <small>{user.email}</small>
          </div>
          <button className="icon-btn light" title="Log out" onClick={() => { logout(); nav('/'); }}>⎋</button>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu" onClick={() => setOpen(true)} aria-label="Menu">☰</button>
          <div className="top-spacer" />
          <Link to="/wallet" className="wallet-chip">💰 {inr(user.wallet === undefined ? 0 : user.wallet)}</Link>
          <Link to="/notifications" className="icon-btn bell" aria-label="Notifications">
            🔔{unread > 0 && <em className="dot">{unread}</em>}
          </Link>
          <Link to="/profile"><Avatar name={displayName} color={user.avatarColor} size={34} /></Link>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

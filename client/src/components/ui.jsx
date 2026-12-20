import { createContext, useContext, useState, useCallback, useEffect } from 'react';

export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
export const dt = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const dtTime = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—');
export const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((s) => s[0]).join('').toUpperCase();

/* ---------- Toasts ---------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const toast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setItems((i) => [...i, { id, message, type }]);
    setTimeout(() => setItems((i) => i.filter((x) => x.id !== id)), 3800);
  }, []);
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="toasts">
        {items.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.type === 'error' ? '⚠️' : '✅'} {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- Logo ---------- */
export function Logo({ size = 34, light = false, text = true }) {
  const id = 'lg' + size + (light ? 'l' : 'd');
  return (
    <span className="logo" style={{ color: light ? '#fff' : 'var(--navy)' }}>
      <svg width={size * 1.3} height={size} viewBox="0 0 52 40" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" x2="1">
            <stop offset="0" stopColor="#2457a7" />
            <stop offset="1" stopColor="#14a89a" />
          </linearGradient>
        </defs>
        <path d="M4 36 Q26 -6 48 36" stroke={`url(#${id})`} strokeWidth="8" fill="none" strokeLinecap="round" />
        <path d="M4 36 L4 8 M48 36 L48 8" stroke={`url(#${id})`} strokeWidth="6" strokeLinecap="round" />
        <rect x="22" y="5" width="8" height="10" rx="1.5" fill={`url(#${id})`} />
      </svg>
      {text && <b>setu</b>}
    </span>
  );
}

/* ---------- Layout bits ---------- */
export const PageHeader = ({ title, sub, action }) => (
  <div className="page-header">
    <div>
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </div>
    {action && <div className="ph-action">{action}</div>}
  </div>
);

export const Card = ({ title, action, children, className = '' }) => (
  <section className={`card ${className}`}>
    {(title || action) && (
      <div className="card-head">
        <h3>{title}</h3>
        {action}
      </div>
    )}
    {children}
  </section>
);

export const StatCard = ({ icon, label, value, hint, tone = 'blue' }) => (
  <div className={`stat tone-${tone}`}>
    <div className="stat-icon">{icon}</div>
    <div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  </div>
);

const TONES = {
  completed: 'good', hired: 'good', accepted: 'good', released: 'good', ongoing: 'good', success: 'good', vetted: 'good', verified: 'good', active: 'good', in: 'good',
  pending: 'warn', submitted: 'warn', shortlisted: 'warn', upcoming: 'warn', interview: 'warn', awaiting: 'warn', unverified: 'warn',
  open: 'info', in_progress: 'info', applied: 'info', funded: 'info', none: 'muted', freelance: 'info', internship: 'purple',
  rejected: 'bad', cancelled: 'bad', closed: 'bad', disabled: 'bad', out: 'bad',
};
export const Badge = ({ children, tone }) => {
  const key = String(children).toLowerCase().replace(/\s+/g, '_');
  return <span className={`badge b-${tone || TONES[key] || 'muted'}`}>{String(children).replace(/_/g, ' ')}</span>;
};

export const Empty = ({ icon = '🗂️', title, text, action }) => (
  <div className="empty">
    <div className="empty-icon">{icon}</div>
    <h4>{title}</h4>
    {text && <p>{text}</p>}
    {action}
  </div>
);

export const Loader = () => (
  <div className="loader">
    <div className="spinner" />
  </div>
);

// Renders children(data) once data is loaded; shows a loader / retryable error otherwise
export function Gate({ q, children }) {
  if (q.loading && !q.data) return <Loader />;
  if (q.error && !q.data)
    return (
      <div className="card err">
        ⚠️ {q.error} <button className="btn sm" onClick={q.reload}>Retry</button>
      </div>
    );
  return children(q.data);
}

export const Avatar = ({ name, color = '#2457a7', size = 36 }) => (
  <span className="avatar" style={{ background: color, width: size, height: size, fontSize: size * 0.38 }}>
    {initials(name)}
  </span>
);

export const Stars = ({ value = 0, count }) => (
  <span className="stars" title={`${value} / 5`}>
    <span style={{ color: '#f2a541' }}>★</span> {value ? Number(value).toFixed(1) : 'New'}
    {count ? <small> ({count})</small> : null}
  </span>
);

export const Progress = ({ value, tone }) => (
  <div className="progress">
    <div className={`progress-bar ${tone || ''}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
  </div>
);

export const Chips = ({ items = [] }) => (
  <div className="chips">
    {items.map((s) => (
      <span key={s} className="chip">{s}</span>
    ))}
  </div>
);

export const Tabs = ({ value, onChange, items }) => (
  <div className="tabs">
    {items.map(([k, label]) => (
      <button key={k} className={`tab ${value === k ? 'on' : ''}`} onClick={() => onChange(k)}>
        {label}
      </button>
    ))}
  </div>
);

export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export const Field = ({ label, children, hint }) => (
  <label className="field">
    <span>{label}</span>
    {children}
    {hint && <small>{hint}</small>}
  </label>
);

// Simple CSS bar chart: data = [{label, value}]
export function Bars({ data = [], format = (v) => v, tone = 'blue' }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  if (!data.length) return <p className="muted">No data yet</p>;
  return (
    <div className="bars">
      {data.map((d) => (
        <div className="bar-col" key={d.label}>
          <span className="bar-val">{format(d.value)}</span>
          <div className="bar-track">
            <div className={`bar-fill ${tone}`} style={{ height: `${(d.value / max) * 100}%` }} />
          </div>
          <span className="bar-label">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

// Horizontal funnel / pipeline
export function Funnel({ data = [] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="funnel">
      {data.map((d) => (
        <div key={d.label} className="funnel-row">
          <span className="funnel-label">{d.label}</span>
          <div className="funnel-track">
            <div className="funnel-fill" style={{ width: `${Math.max(4, (d.value / max) * 100)}%` }} />
          </div>
          <b>{d.value}</b>
        </div>
      ))}
    </div>
  );
}

export const ErrorText = ({ children }) => (children ? <div className="form-error">{children}</div> : null);

export const ConfirmBtn = ({ onConfirm, children, message = 'Are you sure?', className = 'btn' }) => (
  <button className={className} onClick={() => window.confirm(message) && onConfirm()}>
    {children}
  </button>
);

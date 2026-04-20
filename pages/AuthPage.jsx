import { useState } from 'react';
import { login as apiLogin, register as apiRegister } from '../api/api.js';

// Workflow teaser nodes for the right panel
const FLOW_NODES = [
  { label: 'Start',        color: '#34d399', glow: 'rgba(52,211,153,.35)' },
  { label: 'Send Email',   color: '#c0c1ff', glow: 'rgba(192,193,255,.35)' },
  { label: 'Approval',     color: '#d0bcff', glow: 'rgba(208,188,255,.35)' },
  { label: 'End',          color: '#ffb4ab', glow: 'rgba(255,180,171,.3)'  },
];

const STATS = [
  { icon: '⚡', label: 'Real-time', sub: 'SSE streaming' },
  { icon: '🔒', label: 'JWT Auth',  sub: 'Bcrypt secured' },
  { icon: '🗄',  label: 'SQLite',   sub: 'Persistent data' },
];

export default function AuthPage({ onAuth }) {
  const [tab,   setTab]   = useState('login');
  const [name,  setName]  = useState('');
  const [email, setEmail] = useState('');
  const [pass,  setPass]  = useState('');
  const [show,  setShow]  = useState(false);
  const [err,   setErr]   = useState('');
  const [busy,  setBusy]  = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!email || !pass) { setErr('All fields are required'); return; }
    if (tab === 'register' && !name) { setErr('Name is required'); return; }
    setBusy(true);
    try {
      const res = tab === 'login'
        ? await apiLogin({ email, password: pass })
        : await apiRegister({ name, email, password: pass });
      localStorage.setItem('hrflow_token', res.token);
      localStorage.setItem('hrflow_user',  JSON.stringify(res.user));
      onAuth(res.user);
    } catch (e) {
      setErr(e.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex',
      background: 'var(--bg)',
      fontFamily: 'Inter, system-ui, sans-serif',
      position: 'relative', overflow: 'hidden',
    }}>
      {/* Ambient background blobs */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 }}>
        <div style={{ position: 'absolute', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,.09) 0%, transparent 70%)', top: '-10%', left: '-5%' }} />
        <div style={{ position: 'absolute', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,92,246,.06) 0%, transparent 70%)', bottom: '-5%', right: '45%' }} />
        <div style={{ position: 'absolute', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(208,188,255,.05) 0%, transparent 70%)', top: '20%', right: '10%' }} />
      </div>

      {/* ── LEFT PANEL (login card) ── */}
      <div style={{ flex: '0 0 480px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '48px 40px', position: 'relative', zIndex: 1 }}>
        {/* Logo */}
        <div style={{ marginBottom: 40, textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <span style={{ fontSize: '1.5rem', filter: 'drop-shadow(0 0 8px rgba(192,193,255,.6))' }}>⚙</span>
            <span style={{ fontSize: '1.3rem', fontWeight: 800, background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              HR Flow Studio
            </span>
            <span style={{ fontSize: '0.6rem', fontWeight: 700, background: 'rgba(192,193,255,.15)', border: '1px solid rgba(192,193,255,.25)', color: 'var(--accent)', padding: '2px 6px', borderRadius: 99, letterSpacing: '.08em' }}>BETA</span>
          </div>
        </div>

        {/* Glass card */}
        <div style={{
          width: '100%', maxWidth: 400,
          background: 'rgba(26,27,36,.8)',
          backdropFilter: 'blur(40px)',
          border: '1px solid rgba(192,193,255,.12)',
          borderRadius: 20,
          padding: '36px 32px',
          boxShadow: '0 24px 80px rgba(6,7,15,.7), 0 0 0 1px rgba(192,193,255,.06) inset',
        }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>
            {tab === 'login' ? 'Welcome back' : 'Create account'}
          </h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text3)', marginBottom: 24 }}>
            {tab === 'login' ? 'Sign in to your workspace' : 'Start automating HR workflows'}
          </p>

          {/* Tab switcher */}
          <div style={{ display: 'flex', background: 'var(--surface3)', borderRadius: 99, padding: 4, marginBottom: 24, gap: 4 }}>
            {[['login','Sign In'],['register','Register']].map(([t, label]) => (
              <button key={t} onClick={() => { setTab(t); setErr(''); }} style={{
                flex: 1, padding: '7px', borderRadius: 99, border: 'none', cursor: 'pointer',
                fontFamily: 'inherit', fontSize: '0.82rem', fontWeight: 600,
                background: tab === t ? 'linear-gradient(135deg, var(--accent) 0%, var(--accent-dim) 100%)' : 'transparent',
                color: tab === t ? '#07006c' : 'var(--text3)',
                boxShadow: tab === t ? '0 2px 12px rgba(192,193,255,.3), 0 0 20px rgba(192,193,255,.1)' : 'none',
                transition: 'all .2s',
              }}>{label}</button>
            ))}
          </div>

          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {tab === 'register' && (
              <AuthField label="Full Name" type="text" value={name} onChange={setName} placeholder="Jane Smith" autoComplete="name" />
            )}
            <AuthField label="Email" type="email" value={email} onChange={setEmail} placeholder="jane@company.com" autoComplete="email" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--text3)' }}>Password</label>
                {tab === 'login' && <span style={{ fontSize: '0.7rem', color: 'var(--accent)', cursor: 'pointer', opacity: .7 }}>Forgot?</span>}
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  type={show ? 'text' : 'password'}
                  value={pass} onChange={e => setPass(e.target.value)}
                  placeholder={tab === 'register' ? '6+ characters' : 'Your password'}
                  autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                  style={{
                    width: '100%', padding: '10px 40px 10px 13px',
                    background: 'var(--bg-void)', border: '1px solid var(--border)',
                    borderRadius: 10, color: 'var(--text)', fontFamily: 'inherit',
                    fontSize: '0.87rem', outline: 'none',
                  }}
                  onFocus={e => { e.target.style.borderColor = 'var(--accent)'; e.target.style.boxShadow = '0 0 0 3px rgba(192,193,255,.12)'; }}
                  onBlur={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.boxShadow = 'none'; }}
                />
                <button type="button" onClick={() => setShow(s => !s)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)', fontSize: '0.85rem', padding: 2 }}>
                  {show ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            {err && <div style={{ background: 'rgba(255,180,171,.08)', border: '1px solid rgba(255,180,171,.2)', color: 'var(--danger)', borderRadius: 8, padding: '8px 12px', fontSize: '0.79rem' }}>⚠ {err}</div>}

            <button type="submit" disabled={busy} style={{
              width: '100%', padding: '12px',
              background: busy ? 'var(--surface3)' : 'linear-gradient(135deg, var(--accent) 0%, var(--accent-dim) 100%)',
              border: '1px solid rgba(192,193,255,.2)',
              borderRadius: 99, cursor: busy ? 'not-allowed' : 'pointer',
              color: '#07006c', fontFamily: 'inherit', fontSize: '0.9rem', fontWeight: 700,
              boxShadow: busy ? 'none' : '0 4px 20px rgba(192,193,255,.25), 0 0 40px rgba(192,193,255,.08)',
              transition: 'all .2s', letterSpacing: '.02em',
            }}>
              {busy ? '⏳ Please wait…' : tab === 'login' ? 'Sign In →' : 'Create Account →'}
            </button>
          </form>

          <div style={{ marginTop: 20, textAlign: 'center', fontSize: '0.78rem', color: 'var(--text3)' }}>
            {tab === 'login'
              ? <span>New here? <span style={{ color: 'var(--accent)', cursor: 'pointer', fontWeight: 600 }} onClick={() => { setTab('register'); setErr(''); }}>Register →</span></span>
              : <span>Have an account? <span style={{ color: 'var(--accent)', cursor: 'pointer', fontWeight: 600 }} onClick={() => { setTab('login'); setErr(''); }}>Sign In →</span></span>}
          </div>
        </div>

        {/* Backend info pill */}
        <div style={{ marginTop: 28, display: 'flex', gap: 16, alignItems: 'center' }}>
          {STATS.map(s => (
            <div key={s.label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1rem' }}>{s.icon}</div>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text2)' }}>{s.label}</div>
              <div style={{ fontSize: '0.62rem', color: 'var(--text3)' }}>{s.sub}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── RIGHT PANEL (showcase) ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-void)', position: 'relative', zIndex: 1, overflow: 'hidden' }}>
        {/* Subtle grid */}
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(192,193,255,.06) 1px, transparent 1px)', backgroundSize: '28px 28px', pointerEvents: 'none' }} />

        {/* Workflow teaser */}
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0, padding: 20 }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.12em', color: 'var(--text3)', marginBottom: 28 }}>
            Sample Workflow
          </div>

          {FLOW_NODES.map((n, i) => (
            <div key={n.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
              <div style={{
                padding: '10px 24px', borderRadius: 12,
                background: 'rgba(26,27,36,.85)',
                border: `1px solid ${n.color}33`,
                boxShadow: `0 0 18px ${n.glow}, 0 4px 16px rgba(0,0,0,.4)`,
                color: n.color, fontWeight: 700, fontSize: '0.85rem',
                backdropFilter: 'blur(12px)',
                minWidth: 160, textAlign: 'center',
              }}>
                {n.label}
              </div>
              {i < FLOW_NODES.length - 1 && (
                <div style={{ width: 2, height: 32, background: `linear-gradient(to bottom, ${n.color}80, ${FLOW_NODES[i+1].color}40)` }} />
              )}
            </div>
          ))}

          {/* Output preview card */}
          <div style={{
            marginTop: 24, padding: '12px 18px',
            background: 'rgba(26,27,36,.9)',
            border: '1px solid rgba(52,211,153,.2)',
            borderRadius: 12, backdropFilter: 'blur(20px)',
            boxShadow: '0 0 20px rgba(52,211,153,.08)',
            fontSize: '0.75rem',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ color: '#34d399', fontWeight: 700 }}>✔ Execution complete</span>
              <span style={{ color: 'var(--text3)', fontSize: '0.67rem' }}>3.2s</span>
            </div>
            <div style={{ color: 'var(--accent)', textDecoration: 'underline', cursor: 'pointer', fontSize: '0.72rem' }}>📧 View Email Preview ↗</div>
          </div>
        </div>

        {/* Stats row */}
        <div style={{ position: 'absolute', bottom: 32, display: 'flex', gap: 24, fontSize: '0.72rem', color: 'var(--text3)', zIndex: 1 }}>
          {['247 workflows created', '99.9% uptime', '12ms avg latency'].map(s => (
            <span key={s}>{s}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function AuthField({ label, type, value, onChange, placeholder, autoComplete }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--text3)' }}>{label}</label>
      <input
        type={type} value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder} autoComplete={autoComplete}
        style={{
          background: 'var(--bg-void)', border: '1px solid var(--border)',
          borderRadius: 10, color: 'var(--text)', padding: '10px 13px',
          fontFamily: 'inherit', fontSize: '0.87rem', outline: 'none', width: '100%',
          transition: 'border-color .15s, box-shadow .15s',
        }}
        onFocus={e => { e.target.style.borderColor = 'var(--accent)'; e.target.style.boxShadow = '0 0 0 3px rgba(192,193,255,.12)'; }}
        onBlur={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.boxShadow = 'none'; }}
      />
    </div>
  );
}

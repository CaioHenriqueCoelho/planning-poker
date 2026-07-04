import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

const NAV_ITEMS = [
  { to: '/',               icon: '🏠', label: 'Dashboard',         exact: true  },
  { to: '/planning-poker', icon: '🃏', label: 'Planning Poker',     exact: false },
];


export default function Sidebar() {
  const { displayName, user, signOut } = useAuth();
  const navigate   = useNavigate();
  const [open, setOpen] = useState(false);

  const avatar = displayName?.[0]?.toUpperCase() || 'U';

  async function handleSignOut() {
    await signOut();
    navigate('/login');
  }

  return (
    <>
      {/* ── Mobile top bar ─────────────────────────────────────── */}
      <header style={S.mobileBar}>
        <div style={S.brandRow}>
          <img src="/nexti-logo.svg" alt="nexti" style={S.logoImg} />
          <div style={S.brandText}>Portal de Utilidades</div>
        </div>
        <button style={S.hamburger} onClick={() => setOpen(o => !o)} aria-label="Menu">
          {open ? '✕' : '☰'}
        </button>
      </header>

      {/* ── Overlay (mobile) ───────────────────────────────────── */}
      {open && (
        <div style={S.overlay} onClick={() => setOpen(false)} />
      )}

      {/* ── Sidebar panel ──────────────────────────────────────── */}
      <aside style={{ ...S.sidebar, ...(open ? S.sidebarOpen : {}) }}>

        {/* Brand */}
        <div style={S.brand}>
          <div style={S.brandLogoWrap}>
            <img src="/nexti-logo.svg" alt="nexti" style={S.logoImg} />
            <div style={S.brandSub}>Portal de Utilidades</div>
          </div>
        </div>

        <div style={S.divider} />

        {/* Primary nav */}
        <nav style={S.nav}>
          <div style={S.navSection}>MENU</div>
          {NAV_ITEMS.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              onClick={() => setOpen(false)}
              style={({ isActive }) => ({
                ...S.navItem,
                ...(isActive ? S.navItemActive : {}),
              })}
            >
              <span style={S.navIcon}>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Spacer */}
        <div style={{ flex: 1 }} />

        <div style={S.divider} />

        {/* User */}
        <div style={S.userBlock}>
          <div style={S.userAvatar}>{avatar}</div>
          <div style={S.userInfo}>
            <div style={S.userName}>{displayName}</div>
            <div style={S.userEmail}>{user?.email}</div>
          </div>
        </div>
        <button style={S.signOutBtn} onClick={handleSignOut}>
          ↩ Sair
        </button>

      </aside>
    </>
  );
}

const S = {
  /* Mobile bar */
  mobileBar: {
    display: 'none',
    position: 'fixed',
    top: 0, left: 0, right: 0,
    height: 56,
    background: 'var(--bg-card)',
    borderBottom: '1px solid var(--border)',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 16px',
    zIndex: 200,
    '@media(maxWidth:768px)': { display: 'flex' },
  },
  hamburger: {
    background: 'transparent',
    border: 'none',
    color: 'var(--text)',
    fontSize: '1.3rem',
    cursor: 'pointer',
    padding: '6px',
  },
  overlay: {
    display: 'none',
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.55)',
    zIndex: 199,
  },

  /* Sidebar */
  sidebar: {
    position: 'fixed',
    top: 0, left: 0, bottom: 0,
    width: 240,
    background: '#0b0f16',
    borderRight: '1px solid var(--border)',
    display: 'flex',
    flexDirection: 'column',
    zIndex: 200,
    overflowY: 'auto',
    transition: 'transform 0.25s ease',
  },
  sidebarOpen: {
    transform: 'translateX(0)',
  },

  /* Brand */
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '20px 20px 16px',
  },
  logoImg: { height: 24, width: 'auto', objectFit: 'contain', flexShrink: 0 },
  brandText: { fontSize: '0.85rem', fontWeight: 700, color: 'var(--text)' },
  brandTitle: { fontSize: '1rem', fontWeight: 900, color: 'var(--accent)', letterSpacing: '-0.01em' },
  brandSub:   { fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 1 },
  brandRow:   { display: 'flex', alignItems: 'center', gap: 10 },
  brandLogoWrap: { display: 'flex', flexDirection: 'column', gap: 2 },

  /* Divider */
  divider: {
    height: 1,
    background: 'var(--border)',
    margin: '4px 0',
  },

  /* Nav */
  nav: { padding: '8px 8px' },
  navSection: {
    fontSize: '0.68rem',
    fontWeight: 700,
    color: 'var(--text-dim)',
    letterSpacing: '0.08em',
    padding: '6px 12px 4px',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '9px 12px',
    borderRadius: 8,
    color: 'var(--text-muted)',
    textDecoration: 'none',
    fontSize: '0.88rem',
    fontWeight: 500,
    transition: 'all 0.15s',
    cursor: 'pointer',
    userSelect: 'none',
  },
  navItemActive: {
    background: 'var(--accent-light)',
    color: 'var(--accent)',
    fontWeight: 700,
  },
  navItemDisabled: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '9px 12px',
    borderRadius: 8,
    color: 'var(--text-dim)',
    fontSize: '0.88rem',
    fontWeight: 500,
    cursor: 'default',
    opacity: 0.7,
  },
  navIcon: { fontSize: '1rem', width: 20, textAlign: 'center', flexShrink: 0 },
  soon: {
    fontSize: '0.65rem',
    fontWeight: 700,
    padding: '2px 7px',
    background: 'rgba(240,75,35,0.10)',
    color: 'var(--accent)',
    borderRadius: 20,
    letterSpacing: '0.04em',
  },

  /* User block */
  userBlock: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '14px 16px 8px',
  },
  userAvatar: {
    width: 34, height: 34,
    borderRadius: '50%',
    background: 'linear-gradient(135deg, var(--accent), #D93D18)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '0.95rem', fontWeight: 900, color: '#fff',
    flexShrink: 0,
  },
  userInfo: { minWidth: 0 },
  userName: {
    fontSize: '0.83rem', fontWeight: 700, color: 'var(--text)',
    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
  },
  userEmail: {
    fontSize: '0.72rem', color: 'var(--text-dim)',
    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
  },
  signOutBtn: {
    margin: '4px 12px 16px',
    padding: '8px 14px',
    background: 'transparent',
    border: '1px solid var(--border)',
    borderRadius: 8,
    color: 'var(--text-muted)',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'all 0.15s',
  },
};

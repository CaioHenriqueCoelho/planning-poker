import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Login() {
  const { user, loading, error, renderGoogleButton } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const googleBtnRef = useRef(null);

  useEffect(() => {
    if (!loading && user) navigate(redirect, { replace: true });
  }, [user, loading, navigate, redirect]);

  // Renderiza o botão oficial do Google quando não há usuário logado.
  useEffect(() => {
    if (loading || user) return undefined;
    return renderGoogleButton(googleBtnRef.current);
  }, [loading, user, renderGoogleButton]);

  return (
    <div style={S.page}>
      <div style={S.bgOrb1} />
      <div style={S.bgOrb2} />

      <div style={S.card}>
        <div style={S.logoArea}>
          <img src="/nexti-logo.svg" alt="nexti" style={S.logoImg} />
          <div style={S.logoSub}>Portal de Utilidades</div>
        </div>

        <div style={S.divider} />

        <div style={S.welcome}>
          <h1 style={S.title}>Bem-vindo</h1>
          <p style={S.subtitle}>
            Acesse com sua conta corporativa <strong>@nexti.com</strong> para continuar.
          </p>
        </div>

        <div style={S.googleWrap}>
          <div ref={googleBtnRef} />
        </div>

        <div style={S.notice}>
          <span style={{ flexShrink: 0 }}>🔒</span>
          Acesso restrito a colaboradores <strong>@nexti.com</strong>
        </div>

        {error && (
          <div style={S.errorBox}>
            <span>⚠️</span> {error}
          </div>
        )}
      </div>

      <p style={S.footer}>nexti &copy; {new Date().getFullYear()} &middot; Todos os direitos reservados</p>
    </div>
  );
}

const S = {
  page: {
    minHeight: '100vh', display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    padding: '24px 16px', background: 'var(--bg)',
    position: 'relative', overflow: 'hidden',
  },
  bgOrb1: {
    position: 'absolute', top: '-10%', left: '-5%',
    width: 500, height: 500, borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(240,75,35,0.08) 0%, transparent 70%)',
    pointerEvents: 'none',
  },
  bgOrb2: {
    position: 'absolute', bottom: '-10%', right: '-5%',
    width: 400, height: 400, borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(240,75,35,0.06) 0%, transparent 70%)',
    pointerEvents: 'none',
  },
  card: {
    width: '100%', maxWidth: 400,
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 20, padding: '36px 32px',
    position: 'relative', zIndex: 1,
    boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
  },
  logoArea: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 6, marginBottom: 24 },
  logoImg: { height: 28, width: 'auto', objectFit: 'contain' },
  logoSub: { fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 3 },
  divider: { height: 1, background: 'var(--border)', marginBottom: 24 },
  welcome: { marginBottom: 24 },
  title: { fontSize: '1.4rem', fontWeight: 800, color: 'var(--text)', marginBottom: 8, letterSpacing: '-0.01em' },
  subtitle: { fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.6 },
  googleWrap: {
    display: 'flex', justifyContent: 'center',
    minHeight: 44, marginBottom: 16,
  },
  notice: {
    display: 'flex', alignItems: 'center', gap: 8,
    padding: '10px 14px', background: 'rgba(240,75,35,0.08)',
    border: '1px solid rgba(240,75,35,0.2)', borderRadius: 8,
    fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: 12,
  },
  errorBox: {
    display: 'flex', alignItems: 'flex-start', gap: 8,
    padding: '11px 14px', background: 'var(--danger-bg)',
    border: '1px solid rgba(248,81,73,0.3)', borderRadius: 8,
    color: 'var(--danger)', fontSize: '0.85rem', lineHeight: 1.5, marginTop: 8,
  },
  footer: {
    marginTop: 32, fontSize: '0.75rem', color: 'var(--text-dim)',
    textAlign: 'center', position: 'relative', zIndex: 1,
  },
};

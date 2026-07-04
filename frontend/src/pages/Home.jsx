import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { socket } from '../socket.js';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Home() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefillRoom = searchParams.get('room') || '';
  const { displayName } = useAuth();

  const [tab,     setTab]     = useState(prefillRoom ? 'join' : 'create');
  const [roomId,  setRoomId]  = useState(prefillRoom.toUpperCase());
  const [role,    setRole]    = useState('player');
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  useEffect(() => { if (prefillRoom) setTab('join'); }, [prefillRoom]);

  // Auto-join quando veio de um link compartilhado
  useEffect(() => {
    if (!prefillRoom || !displayName) return;
    if (!socket.connected) socket.connect();

    function doJoin() {
      setLoading(true);
      socket.emit('join-room', {
        name: displayName,
        roomId: prefillRoom.toUpperCase(),
        role: 'player',
      });
    }

    if (socket.connected) {
      doJoin();
    } else {
      socket.once('connect', doJoin);
      return () => socket.off('connect', doJoin);
    }
  }, [prefillRoom, displayName]);

  useEffect(() => {
    if (!socket.connected) socket.connect();

    socket.on('room-created', ({ roomId: id }) => {
      sessionStorage.setItem('pk_role', 'leader');
      sessionStorage.setItem('pk_name', displayName);
      navigate('/planning-poker/room/' + id);
    });
    socket.on('joined-room', ({ roomId: id }) => {
      sessionStorage.setItem('pk_role', role);
      sessionStorage.setItem('pk_name', displayName);
      navigate('/planning-poker/room/' + id);
    });
    socket.on('error', ({ message }) => { setError(message); setLoading(false); });

    return () => {
      socket.off('room-created');
      socket.off('joined-room');
      socket.off('error');
    };
  }, [displayName, role, navigate]);

  function handleCreate(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    socket.emit('create-room', { name: displayName });
  }

  function handleJoin(e) {
    e.preventDefault();
    if (!roomId.trim()) { setError('Digite o codigo da sala.'); return; }
    setError('');
    setLoading(true);
    socket.emit('join-room', { name: displayName, roomId: roomId.trim().toUpperCase(), role });
  }

  return (
    <div style={S.page}>
      <div style={S.pageHeader}>
        <div style={S.iconWrap}>🃏</div>
        <div>
          <h1 style={S.title}>Planning Poker</h1>
          <p style={S.subtitle}>Votacao colaborativa em tempo real para times ageis</p>
        </div>
      </div>

      <div style={S.joinedAs}>
        <div style={S.avatar}>{displayName?.[0]?.toUpperCase()}</div>
        <div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Participando como
          </div>
          <div style={{ fontWeight: 700, color: 'var(--text)', fontSize: '0.92rem' }}>{displayName}</div>
        </div>
      </div>

      <div>
        <div style={S.tabs}>
          <button style={{ ...S.tab, ...(tab === 'create' ? S.tabActive : {}) }}
            onClick={() => { setTab('create'); setError(''); }}>
            Criar Sala
          </button>
          <button style={{ ...S.tab, ...(tab === 'join' ? S.tabActive : {}) }}
            onClick={() => { setTab('join'); setError(''); }}>
            Entrar em Sala
          </button>
        </div>

        <div className="card" style={{ padding: 28 }}>
          {tab === 'create' ? (
            <form onSubmit={handleCreate} style={S.form}>
              <div style={S.formDesc}>Crie uma nova sala e compartilhe o link com seu time.</div>
              <div style={S.infoBox}>
                <span style={{ fontSize: '0.85rem', flexShrink: 0 }}>🎯</span>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Voce sera o <strong style={{ color: 'var(--text)' }}>Lider</strong> da sala e podera revelar os votos e iniciar novas rodadas.
                </div>
              </div>
              {error && <div style={S.errorBox}>{error}</div>}
              <button className="btn btn-primary btn-full mt-4" type="submit" disabled={loading}>
                {loading ? <><div className="loader" style={{ width: 18, height: 18, borderWidth: 2 }} /> Criando...</> : 'Criar Sala'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleJoin} style={S.form}>
              <div style={S.formDesc}>Entre em uma sala existente com o codigo ou link compartilhado.</div>
              <div className="mt-3">
                <label>Codigo da Sala</label>
                <input type="text" placeholder="Ex: A3F9K2" value={roomId}
                  onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                  maxLength={8} autoFocus
                  style={{ letterSpacing: '0.15em', fontWeight: 700, textTransform: 'uppercase' }} />
              </div>
              <div className="mt-3">
                <label>Entrar como</label>
                <div style={S.roleGrid}>
                  <RoleOption value="player" label="Player" desc="Vota nas rodadas" icon="👤"
                    selected={role === 'player'} onClick={() => setRole('player')} />
                  <RoleOption value="spectator" label="Spectator" desc="Apenas observa" icon="👁"
                    selected={role === 'spectator'} onClick={() => setRole('spectator')} />
                </div>
              </div>
              {error && <div style={S.errorBox}>{error}</div>}
              <button className="btn btn-primary btn-full mt-4" type="submit" disabled={loading}>
                {loading ? <><div className="loader" style={{ width: 18, height: 18, borderWidth: 2 }} /> Entrando...</> : 'Entrar na Sala'}
              </button>
            </form>
          )}
        </div>

        <div style={S.features}>
          {['Tempo real', 'Votos ocultos', 'Resultados', 'Reset de rodadas'].map(f => (
            <span key={f} style={S.pill}>{f}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function RoleOption({ label, desc, icon, selected, onClick }) {
  return (
    <button type="button" onClick={onClick}
      style={{ ...S.roleBtn, ...(selected ? S.roleBtnSelected : {}) }}>
      <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{icon} {label}</div>
      <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)', marginTop: 2 }}>{desc}</div>
      {selected && <div style={S.roleCheck}>✓</div>}
    </button>
  );
}

const S = {
  page: { padding: '36px 32px', maxWidth: 560, margin: '0 auto' },
  pageHeader: { display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 },
  iconWrap: {
    width: 56, height: 56, borderRadius: 14,
    background: 'rgba(240,75,35,0.1)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '1.8rem', flexShrink: 0,
  },
  title: { fontSize: '1.5rem', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em', lineHeight: 1 },
  subtitle: { fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 4 },
  joinedAs: {
    display: 'flex', alignItems: 'center', gap: 12,
    padding: '12px 16px', background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 10, marginBottom: 24,
  },
  avatar: {
    width: 36, height: 36, borderRadius: '50%',
    background: 'linear-gradient(135deg, var(--accent), #D93D18)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '1rem', fontWeight: 900, color: '#fff', flexShrink: 0,
  },
  tabs: {
    display: 'flex', gap: 4, background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', padding: 4, marginBottom: 16,
  },
  tab: {
    flex: 1, padding: '9px 16px', border: 'none', borderRadius: 7,
    background: 'transparent', color: 'var(--text-muted)',
    fontWeight: 600, fontSize: '0.9rem', cursor: 'pointer', transition: 'all 0.18s',
  },
  tabActive: { background: 'var(--accent)', color: '#fff', boxShadow: '0 2px 8px rgba(240,75,35,0.35)' },
  form: { display: 'flex', flexDirection: 'column' },
  formDesc: {
    fontSize: '0.88rem', color: 'var(--text-muted)',
    borderLeft: '3px solid var(--accent)', paddingLeft: 12, lineHeight: 1.5, marginBottom: 12,
  },
  infoBox: {
    display: 'flex', alignItems: 'flex-start', gap: 10,
    padding: '12px 14px', background: 'rgba(240,75,35,0.07)',
    border: '1px solid rgba(240,75,35,0.15)', borderRadius: 8, marginTop: 12,
  },
  roleGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 6 },
  roleBtn: {
    position: 'relative', padding: '12px 14px',
    background: 'var(--bg-input)', border: '1.5px solid var(--border)',
    borderRadius: 'var(--radius)', cursor: 'pointer', textAlign: 'left',
    color: 'var(--text)', transition: 'all 0.18s',
  },
  roleBtnSelected: { borderColor: 'var(--accent)', background: 'var(--accent-light)' },
  roleCheck: { position: 'absolute', top: 8, right: 10, color: 'var(--accent)', fontWeight: 900, fontSize: '0.9rem' },
  errorBox: {
    marginTop: 12, padding: '10px 14px', background: 'var(--danger-bg)',
    border: '1px solid rgba(248,81,73,0.3)', borderRadius: 'var(--radius)',
    color: 'var(--danger)', fontSize: '0.88rem',
  },
  features: { display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 20 },
  pill: {
    padding: '5px 14px', background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 20, fontSize: '0.78rem', color: 'var(--text-muted)',
  },
};

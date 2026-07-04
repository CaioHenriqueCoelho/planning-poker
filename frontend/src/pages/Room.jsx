import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { socket } from '../socket.js';

const VOTE_CARDS = [
  { value: 'pp', label: 'PP', color: '#06b6d4', desc: 'Extra Pequeno' },
  { value: 'p',  label: 'P',  color: '#3b82f6', desc: 'Pequeno'       },
  { value: 'm',  label: 'M',  color: '#22c55e', desc: 'Medio'         },
  { value: 'g',  label: 'G',  color: '#eab308', desc: 'Grande'        },
  { value: 'gg', label: 'GG', color: '#f97316', desc: 'Extra Grande'  },
  { value: 'xg', label: 'XG', color: '#ef4444', desc: 'Gigante'       },
];
const VOTE_MAP   = Object.fromEntries(VOTE_CARDS.map(c => [c.value, c]));
const VOTE_ORDER = VOTE_CARDS.map(c => c.value);

function buildRoomUrl(id) {
  return window.location.origin + '/planning-poker?room=' + id;
}

function computeResults(users) {
  const voters = users.filter(u =>
    (u.role === 'player' || u.role === 'leader') && u.hasVoted && u.vote
  );
  if (!voters.length) return null;

  const counts = {};
  voters.forEach(u => { counts[u.vote] = (counts[u.vote] || 0) + 1; });

  const total       = voters.length;
  const isUnanimous = Object.keys(counts).length === 1;

  const distribution = VOTE_ORDER
    .filter(v => counts[v])
    .map(v => ({ ...VOTE_MAP[v], count: counts[v], pct: Math.round((counts[v] / total) * 100) }));

  const maxCount = Math.max(...distribution.map(d => d.count));
  const winners  = distribution.filter(d => d.count === maxCount);

  return { isUnanimous, distribution, total, winners,
           unanimousVote: isUnanimous ? Object.keys(counts)[0] : null };
}

export default function Room() {
  const { roomId } = useParams();
  const navigate   = useNavigate();

  const [room,      setRoom]      = useState(null);
  const [myId,      setMyId]      = useState(null);
  const [myRole,    setMyRole]    = useState(null);
  const [myVote,    setMyVote]    = useState(null);
  const [copied,       setCopied]       = useState(false);
  const [toast,        setToast]        = useState(null);
  const [connected,    setConnected]    = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const toastTimer = useRef(null);

  useEffect(() => {
    const storedRole = sessionStorage.getItem('pk_role') || 'player';
    const storedName = sessionStorage.getItem('pk_name');

    if (!storedName) { navigate('/planning-poker?room=' + roomId); return; }

    setMyRole(storedRole);
    if (!socket.connected) socket.connect();

    socket.on('connect', () => {
      setMyId(socket.id);
      setConnected(true);
      socket.emit('join-room', { name: storedName, roomId, role: storedRole });
    });

    // Se o socket já estava conectado (vindo da página Home), entra na sala imediatamente
    if (socket.connected) {
      setMyId(socket.id);
      setConnected(true);
      socket.emit('join-room', { name: storedName, roomId, role: storedRole });
    }

    socket.on('joined-room', () => {});

    socket.on('room-update', (data) => {
      setRoom(prev => {
        if (prev && prev.phase === 'revealed' && data.phase === 'voting') setMyVote(null);
        return data;
      });
    });

    socket.on('promoted-to-leader', () => {
      setMyRole('leader');
      sessionStorage.setItem('pk_role', 'leader');
      showToast('Voce foi promovido a Lider!', 'info');
    });

    socket.on('error', ({ message }) => {
      showToast(message, 'error');
      if (message.toLowerCase().includes('sala nao encontrada') ||
          message.toLowerCase().includes('sala n'))
        setTimeout(() => navigate('/planning-poker'), 2000);
    });

    socket.on('disconnect', () => setConnected(false));

    return () => {
      ['connect','joined-room','room-update','promoted-to-leader','error','disconnect']
        .forEach(e => socket.off(e));
    };
  }, [roomId, navigate]);

  useEffect(() => { if (connected) setMyId(socket.id); }, [connected]);

  function showToast(message, type) {
    clearTimeout(toastTimer.current);
    setToast({ message, type: type || 'info' });
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }

  function handleVote(value) {
    if (!room || room.phase !== 'voting') return;
    const me = room.users && room.users.find(u => u.id === (myId || socket.id));
    if (!me || (me.role !== 'player' && me.role !== 'leader')) return;
    if (myVote === value) {
      setMyVote(null);
      socket.emit('unvote', { roomId: room.id });
    } else {
      setMyVote(value);
      socket.emit('vote', { roomId: room.id, vote: value });
    }
  }

  function handleReveal() { socket.emit('reveal-votes', { roomId: room.id }); }
  function handleReset()  { socket.emit('reset-round',  { roomId: room.id }); setMyVote(null); }
  function handleCopyLink() {
    navigator.clipboard.writeText(buildRoomUrl(roomId)).then(() => {
      setCopied(true); setTimeout(() => setCopied(false), 2000);
    });
  }

  const currentId  = myId || socket.id;
  const me         = room && room.users && room.users.find(u => u.id === currentId);
  const isLeader   = me && me.role === 'leader';
  const canVote    = me && (me.role === 'player' || me.role === 'leader');
  const voters     = (room && room.users && room.users.filter(u => u.role === 'player' || u.role === 'leader')) || [];
  const totalVoted = voters.filter(u => u.hasVoted).length;
  const results    = room && room.phase === 'revealed' ? computeResults(room.users || []) : null;

  // Dispara confete ao detectar unanimidade — usa ref para pegar exatamente a transição de fase
  const confettiFiredRef = useRef(false);
  useEffect(() => {
    if (room?.phase === 'revealed' && results?.isUnanimous && !confettiFiredRef.current) {
      confettiFiredRef.current = true;
      setShowConfetti(true);
      const t = setTimeout(() => setShowConfetti(false), 9000);
      return () => clearTimeout(t);
    }
    if (room?.phase === 'voting') {
      confettiFiredRef.current = false;
      setShowConfetti(false);
    }
  }, [room?.phase, results?.isUnanimous]);

  if (!room) {
    return (
      <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:16 }}>
        <div className="loader" style={{ width:40, height:40 }} />
        <p style={{ color:'var(--text-muted)' }}>{connected ? 'Entrando na sala...' : 'Conectando...'}</p>
      </div>
    );
  }

  return (
    <div style={S.page}>
      <header style={S.header}>
        <div style={S.hLeft}>
          <a href="/planning-poker" style={{ fontSize:'.8rem', color:'var(--text-dim)', textDecoration:'none', display:'flex', alignItems:'center', gap:4 }}>
            &larr; Portal
          </a>
          <span style={{ color:'var(--border)' }}>|</span>
          <span style={{ fontSize:'1.3rem' }}>🃏</span>
          <span style={S.roomCode}>{roomId}</span>
          <span style={{ ...S.pill,
            background: room.phase==='voting' ? 'rgba(240,75,35,.12)' : 'rgba(63,185,80,.12)',
            color:       room.phase==='voting' ? 'var(--accent)'      : 'var(--success)',
          }}>
            {room.phase==='voting' ? 'Votando' : 'Revelado'}
          </span>
          {!connected && <span style={{ fontSize:'.72rem', color:'var(--warning)' }}>reconectando</span>}
        </div>

        <div style={S.hRight}>
          {isLeader && room.phase==='voting' && (
            <button className="btn btn-success" style={S.hBtn}
              onClick={handleReveal} disabled={totalVoted===0}>
              Revelar {totalVoted}/{voters.length}
            </button>
          )}
          {isLeader && room.phase==='revealed' && (
            <button className="btn btn-danger" style={S.hBtn} onClick={handleReset}>
              Nova Rodada
            </button>
          )}
          <button className="btn btn-ghost" style={S.hBtn} onClick={handleCopyLink}>
            {copied ? 'Copiado!' : 'Copiar Link'}
          </button>
        </div>
      </header>

      <main style={S.main}>
        <PokerTable
          users={room.users}
          phase={room.phase}
          myId={currentId}
          results={results}
          totalVoted={totalVoted}
          votersCount={voters.length}
        />
        {room.phase==='revealed' && results && !results.isUnanimous && (
          <ResultsBar results={results} />
        )}
      </main>

      {canVote && room.phase==='voting' && (
        <div style={S.voteBar}>
          <div style={S.voteBarInner}>
            <span style={S.voteLabel}>Seu voto:</span>
            {VOTE_CARDS.map(card => (
              <VoteBtn key={card.value} card={card}
                selected={myVote===card.value}
                onClick={() => handleVote(card.value)} />
            ))}
          </div>
        </div>
      )}

      {toast && <div className={'toast toast-' + toast.type}>{toast.message}</div>}
      <ConfettiCanvas active={showConfetti} />
    </div>
  );
}

function PokerTable({ users, phase, myId, results, totalVoted, votersCount }) {
  const n = users.length;
  const seats = users.map((user, i) => {
    const angle = (i / Math.max(n, 1)) * 2 * Math.PI - Math.PI / 2;
    return { user, x: 50 + 43 * Math.cos(angle), y: 50 + 40 * Math.sin(angle) };
  });

  return (
    <div style={S.tableWrapper}>
      <div style={S.tableContainer}>
        <div style={S.tableOval}>
          <TableCenter phase={phase} results={results} totalVoted={totalVoted} votersCount={votersCount} />
        </div>
        {seats.map(({ user, x, y }) => (
          <Seat key={user.id} user={user} x={x} y={y} phase={phase} isSelf={user.id===myId} />
        ))}
      </div>
    </div>
  );
}

function TableCenter({ phase, results, totalVoted, votersCount }) {
  if (phase === 'voting') {
    const pct = votersCount > 0 ? (totalVoted / votersCount) * 100 : 0;
    return (
      <div style={S.center}>
        <div style={{ fontSize:'1.6rem', marginBottom:2 }}>🗳</div>
        <div style={{ fontSize:'.8rem', fontWeight:700, color:'var(--text-muted)' }}>Votando</div>
        <div style={{ fontSize:'1.6rem', fontWeight:900, color:'var(--accent)', lineHeight:1, marginTop:4 }}>
          {totalVoted}<span style={{ fontSize:'.9rem', color:'var(--text-dim)' }}>/{votersCount}</span>
        </div>
        <div style={{ marginTop:6, width:48, height:6, background:'var(--border)', borderRadius:3, overflow:'hidden' }}>
          <div style={{ height:'100%', width:pct+'%', background:'var(--accent)', borderRadius:3, transition:'width .4s ease' }} />
        </div>
      </div>
    );
  }

  if (!results) return (
    <div style={S.center}>
      <div style={{ fontSize:'2rem' }}>🤷</div>
      <div style={{ fontSize:'.82rem', color:'var(--text-muted)' }}>Sem votos</div>
    </div>
  );

  if (results.isUnanimous) {
    const card = VOTE_MAP[results.unanimousVote];
    return (
      <div style={S.center}>
        <div style={{ fontSize:'1.3rem' }}>🎉</div>
        <div style={{ fontSize:'.7rem', fontWeight:800, color:'var(--success)', letterSpacing:'.08em', textTransform:'uppercase' }}>
          Unanimidade!
        </div>
        <div style={{ fontSize:'2.6rem', fontWeight:900, color:card && card.color, lineHeight:1, marginTop:2 }}>
          {results.unanimousVote.toUpperCase()}
        </div>
        <div style={{ fontSize:'.72rem', color:'var(--text-dim)', marginTop:2 }}>{results.total} votos</div>
      </div>
    );
  }

  const isTied = results.winners.length > 1;
  return (
    <div style={S.center}>
      <div style={{ fontSize:'1.1rem' }}>🏆</div>
      <div style={{ fontSize:'.7rem', color:'var(--text-muted)', fontWeight:700, textTransform:'uppercase', letterSpacing:'.06em' }}>
        {isTied ? 'Empate!' : 'Maioria'}
      </div>
      <div style={{ display:'flex', gap:4, marginTop:2 }}>
        {results.winners.map(w => (
          <div key={w.value} style={{ fontSize:'2.2rem', fontWeight:900, color:w.color, lineHeight:1 }}>{w.label}</div>
        ))}
      </div>
      <div style={{ fontSize:'.72rem', color:'var(--text-dim)', marginTop:2 }}>
        {results.winners[0].count}/{results.total} votos
      </div>
    </div>
  );
}

function Seat({ user, x, y, phase, isSelf }) {
  const canVote  = user.role === 'player' || user.role === 'leader';
  const revealed = phase === 'revealed';
  const card     = revealed && user.vote ? VOTE_MAP[user.vote] : null;

  return (
    <div style={{
      position:'absolute', left:x+'%', top:y+'%',
      transform:'translate(-50%,-50%)',
      display:'flex', flexDirection:'column', alignItems:'center', gap:3, zIndex:2,
    }}>
      {canVote && (
        <div style={{
          width:34, height:44, borderRadius:6,
          border:'2px solid ' + (card ? card.color : user.hasVoted ? 'var(--success)' : 'var(--border)'),
          background: card ? card.color+'22' : user.hasVoted ? 'rgba(63,185,80,.12)' : 'rgba(255,255,255,.03)',
          display:'flex', alignItems:'center', justifyContent:'center',
          fontSize: card ? '.78rem' : '.85rem', fontWeight:900,
          color: card ? card.color : user.hasVoted ? 'var(--success)' : 'var(--border)',
          transition:'all .3s', marginBottom:1, letterSpacing:'-.01em',
        }}>
          {card ? card.label : user.hasVoted ? '✓' : '?'}
        </div>
      )}
      <div style={{
        width:38, height:38, borderRadius:'50%',
        background: isSelf
          ? 'linear-gradient(135deg,var(--accent),#D93D18)'
          : 'linear-gradient(135deg,#374151,#1f2937)',
        border:'2.5px solid ' + (isSelf ? 'var(--accent)' : 'var(--border)'),
        display:'flex', alignItems:'center', justifyContent:'center',
        fontSize:'1rem', fontWeight:900, color:'#fff',
        boxShadow: isSelf ? '0 0 14px rgba(240,75,35,.45)' : 'none',
        flexShrink:0,
      }}>
        {user.name[0].toUpperCase()}
      </div>
      <div style={{
        fontSize:'.7rem', fontWeight:600,
        color: isSelf ? '#93c5fd' : 'var(--text)',
        maxWidth:72, textAlign:'center',
        overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap',
        background:'rgba(13,17,23,.85)', padding:'1px 5px', borderRadius:4,
      }}>
        {user.name}{user.role==='leader' ? ' 👑' : ''}
      </div>
    </div>
  );
}

function ResultsBar({ results }) {
  const maxCount = results.winners[0] && results.winners[0].count || 0;
  return (
    <div style={S.resultsBar}>
      <div style={S.winnerRow}>
        <span style={{ fontSize:'.78rem', color:'var(--text-muted)', fontWeight:600 }}>Vencedor:</span>
        {results.winners.map(w => (
          <div key={w.value} style={{
            display:'inline-flex', alignItems:'center', gap:6, padding:'4px 14px', borderRadius:8,
            background:w.color+'18', border:'2px solid '+w.color+'55',
          }}>
            <span style={{ fontSize:'1.3rem', fontWeight:900, color:w.color }}>{w.label}</span>
            <span style={{ fontSize:'.78rem', color:w.color, fontWeight:700 }}>
              {w.count} {w.count===1?'voto':'votos'} · {w.pct}%
            </span>
          </div>
        ))}
        {results.winners.length > 1 && (
          <span style={{ fontSize:'.78rem', color:'var(--warning)', fontWeight:700 }}>Empate!</span>
        )}
      </div>
      <div style={S.distGrid}>
        {results.distribution.map(d => (
          <div key={d.value} style={S.distRow}>
            <span style={{ fontSize:'.85rem', fontWeight:900, color:d.color, minWidth:26 }}>{d.label}</span>
            <div style={S.distTrack}>
              <div style={{
                height:'100%', borderRadius:4, width:d.pct+'%',
                background: d.count===maxCount ? d.color : d.color+'66',
                transition:'width .5s ease',
                boxShadow: d.count===maxCount ? '0 0 8px '+d.color+'55' : 'none',
              }} />
            </div>
            <span style={{ fontSize:'.78rem', color: d.count===maxCount ? d.color : 'var(--text-muted)', fontWeight: d.count===maxCount ? 700 : 400, minWidth:80 }}>
              {d.count}v · {d.pct}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function VoteBtn({ card, selected, onClick }) {
  return (
    <button onClick={onClick} title={card.desc} style={{
      width:52, height:66, border:'2px solid ' + (selected ? card.color : 'var(--border)'),
      borderRadius:10,
      background: selected ? card.color+'22' : 'var(--bg-card)',
      color: selected ? card.color : 'var(--text-muted)',
      fontWeight:900, fontSize:'.95rem', cursor:'pointer',
      transition:'all .2s cubic-bezier(.34,1.56,.64,1)',
      transform: selected ? 'translateY(-8px) scale(1.06)' : 'none',
      boxShadow: selected ? '0 8px 20px '+card.color+'45' : 'none',
      flexShrink:0, letterSpacing:'-.01em', userSelect:'none',
    }}>
      {card.label}
    </button>
  );
}

function ConfettiCanvas({ active }) {
  const canvasRef = useRef(null);
  const animRef   = useRef(null);

  useEffect(() => {
    if (!active) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width  = window.innerWidth;
    const H = canvas.height = window.innerHeight;

    const COLORS = ['#F04B23','#22c55e','#eab308','#f97316','#ef4444','#06b6d4','#8b5cf6','#ec4899','#ffffff','#fbbf24'];

    const particles = [];

    // 6 explosões em posições distribuídas — saem do centro e explodem
    const BURSTS = [
      { x: W * 0.15, y: H * 0.35, delay: 0    },
      { x: W * 0.50, y: H * 0.10, delay: 180  },
      { x: W * 0.85, y: H * 0.35, delay: 80   },
      { x: W * 0.30, y: H * 0.20, delay: 300  },
      { x: W * 0.70, y: H * 0.20, delay: 220  },
      { x: W * 0.50, y: H * 0.30, delay: 450  },
    ];

    const startTime = Date.now();
    let lastBurstSpawned = new Set();

    function spawnBurst(cx, cy) {
      for (let i = 0; i < 80; i++) {
        const angle = (i / 80) * Math.PI * 2 + Math.random() * 0.3;
        const speed = Math.random() * 5 + 1.5;
        particles.push({
          x: cx, y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed * 0.7 - Math.random() * 2,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          w: Math.random() * 12 + 5,
          h: Math.random() * 6  + 2,
          rot: Math.random() * Math.PI * 2,
          rotV: (Math.random() - 0.5) * 0.12,
          opacity: 1,
          decay: Math.random() * 0.003 + 0.0015,  // muito lento
          gravity: 0.06,
          drag: 0.992,
          shape: Math.random() > 0.35 ? 'rect' : 'circle',
        });
      }
    }

    // Chuva de confete contínua do topo
    function spawnRain(count) {
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * W,
          y: -30 - Math.random() * 200,
          vx: (Math.random() - 0.5) * 2,
          vy: Math.random() * 2 + 1,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          w: Math.random() * 12 + 5,
          h: Math.random() * 6  + 2,
          rot: Math.random() * Math.PI * 2,
          rotV: (Math.random() - 0.5) * 0.08,
          opacity: 1,
          decay: Math.random() * 0.002 + 0.0008,
          gravity: 0.04,
          drag: 0.998,
          shape: Math.random() > 0.5 ? 'rect' : 'circle',
        });
      }
    }

    spawnRain(200);

    function draw() {
      const elapsed = Date.now() - startTime;

      BURSTS.forEach((b, i) => {
        if (elapsed >= b.delay && !lastBurstSpawned.has(i)) {
          lastBurstSpawned.add(i);
          spawnBurst(b.x, b.y);
        }
      });

      if (elapsed > 2000 && elapsed < 2060) spawnRain(80);
      if (elapsed > 4000 && elapsed < 4060) spawnRain(60);

      ctx.clearRect(0, 0, W, H);

      let alive = false;
      for (const p of particles) {
        p.x   += p.vx;
        p.y   += p.vy;
        p.vy  += p.gravity;
        p.vx  *= p.drag;
        p.rot += p.rotV;
        p.opacity -= p.decay;
        if (p.opacity <= 0 || p.y > H + 40) continue;
        alive = true;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.opacity);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }

      if (alive && elapsed < 9000) {
        animRef.current = requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, W, H);
      }
    }

    animRef.current = requestAnimationFrame(draw);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [active]);

  if (!active) return null;
  return (
    <canvas ref={canvasRef} style={{
      position:'fixed', inset:0,
      width:'100%', height:'100%',
      pointerEvents:'none', zIndex:9999,
    }} />
  );
}

const S = {
  page: { height:'100vh', display:'flex', flexDirection:'column', overflow:'hidden', background:'var(--bg)' },
  header: {
    flexShrink:0, padding:'10px 20px', borderBottom:'1px solid var(--border)',
    display:'flex', alignItems:'center', justifyContent:'space-between',
    gap:10, flexWrap:'wrap', zIndex:10, minHeight:52,
  },
  hLeft:    { display:'flex', alignItems:'center', gap:10 },
  hRight:   { display:'flex', alignItems:'center', gap:8  },
  roomCode: { fontSize:'1rem', fontWeight:800, letterSpacing:'.1em', color:'var(--accent)' },
  pill:     { padding:'3px 12px', borderRadius:20, fontSize:'.76rem', fontWeight:600 },
  hBtn:     { padding:'7px 16px', fontSize:'.84rem' },
  main: {
    flex:1, display:'flex', flexDirection:'column',
    alignItems:'center', justifyContent:'center',
    overflow:'auto', padding:'12px 16px', gap:14,
  },
  tableWrapper: {
    flex:1, display:'flex', alignItems:'center', justifyContent:'center',
    width:'100%', maxWidth:700, overflow:'visible',
  },
  tableContainer: { position:'relative', width:'100%', maxWidth:680, height:360, flexShrink:0 },
  tableOval: {
    position:'absolute', left:'14%', top:'8%', right:'14%', bottom:'8%',
    borderRadius:'50%',
    background:'linear-gradient(135deg,#151f2e,#0f172a)',
    border:'2px solid rgba(240,75,35,.18)',
    boxShadow:'0 0 60px rgba(240,75,35,.06), inset 0 0 40px rgba(0,0,0,.4)',
    display:'flex', alignItems:'center', justifyContent:'center',
  },
  center: {
    display:'flex', flexDirection:'column', alignItems:'center',
    justifyContent:'center', textAlign:'center', padding:12, gap:1,
  },
  resultsBar: {
    width:'100%', maxWidth:560, background:'var(--bg-card)', border:'1px solid var(--border)',
    borderRadius:'var(--radius-lg)', padding:'12px 18px',
    display:'flex', flexDirection:'column', gap:10, flexShrink:0,
  },
  winnerRow:  { display:'flex', alignItems:'center', gap:10, flexWrap:'wrap' },
  distGrid:   { display:'flex', flexDirection:'column', gap:7 },
  distRow:    { display:'flex', alignItems:'center', gap:10 },
  distTrack:  { flex:1, height:10, background:'rgba(255,255,255,.05)', borderRadius:4, overflow:'hidden' },
  voteBar: {
    flexShrink:0, borderTop:'1px solid var(--border)',
    background:'rgba(13,17,23,.96)', backdropFilter:'blur(12px)',
    padding:'10px 20px',
  },
  voteBarInner: {
    display:'flex', alignItems:'center', justifyContent:'center',
    gap:10, maxWidth:520, margin:'0 auto',
  },
  voteLabel: { fontSize:'.8rem', color:'var(--text-muted)', fontWeight:600, marginRight:4, whiteSpace:'nowrap' },
};

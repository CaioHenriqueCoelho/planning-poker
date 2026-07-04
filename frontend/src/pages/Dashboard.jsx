import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

const TOOLS = [
  {
    id: 'planning-poker',
    icon: '🃏',
    title: 'Planning Poker',
    description: 'Estime histórias em tempo real com seu time. Crie ou entre em uma sala de votação colaborativa.',
    color: '#F04B23',
    colorBg: 'rgba(240,75,35,0.1)',
    route: '/planning-poker',
    available: true,
    badge: null,
  },
];

export default function Dashboard() {
  const { displayName } = useAuth();
  const navigate = useNavigate();

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Bom dia' :
    hour < 18 ? 'Boa tarde' :
    'Boa noite';

  return (
    <div style={S.page}>
      {/* Header */}
      <div style={S.header}>
        <div>
          <h1 style={S.greeting}>{greeting}, {displayName.split(' ')[0]}! 👋</h1>
          <p style={S.subtitle}>Escolha uma ferramenta para começar.</p>
        </div>
      </div>

      {/* Stats bar */}
      <div style={S.statsRow}>
        <div style={S.statCard}>
          <div style={S.statValue}>1</div>
          <div style={S.statLabel}>Ferramentas ativas</div>
        </div>
        <div style={S.statCard}>
          <div style={{ ...S.statValue, color: 'var(--success)' }}>✓</div>
          <div style={S.statLabel}>Tempo real</div>
        </div>
      </div>

      {/* Tool grid */}
      <div style={S.grid}>
        {TOOLS.map(tool => (
          <ToolCard
            key={tool.id}
            tool={tool}
            onClick={() => tool.available && navigate(tool.route)}
          />
        ))}
      </div>
    </div>
  );
}

function ToolCard({ tool, onClick }) {
  return (
    <div
      style={{
        ...S.card,
        ...(tool.available ? S.cardActive : S.cardDisabled),
      }}
      onClick={onClick}
    >
      {/* Badge */}
      {tool.badge && (
        <div style={S.badge}>{tool.badge}</div>
      )}
      {tool.available && (
        <div style={{ ...S.badge, background: 'rgba(240,75,35,0.15)', color: 'var(--accent)', border: '1px solid rgba(240,75,35,0.25)' }}>
          Disponível
        </div>
      )}

      {/* Icon */}
      <div style={{ ...S.iconWrap, background: tool.colorBg }}>
        <span style={{ fontSize: '1.8rem' }}>{tool.icon}</span>
      </div>

      {/* Content */}
      <div style={S.cardBody}>
        <h3 style={{ ...S.cardTitle, color: tool.available ? 'var(--text)' : 'var(--text-muted)' }}>
          {tool.title}
        </h3>
        <p style={S.cardDesc}>{tool.description}</p>
      </div>

      {/* CTA */}
      {tool.available && (
        <div style={{ ...S.cta, color: tool.color }}>
          Acessar →
        </div>
      )}
    </div>
  );
}

const S = {
  page: {
    padding: '36px 32px',
    maxWidth: 1100,
    margin: '0 auto',
  },

  header: {
    marginBottom: 28,
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  greeting: {
    fontSize: '1.7rem',
    fontWeight: 800,
    color: 'var(--text)',
    marginBottom: 6,
    letterSpacing: '-0.02em',
  },
  subtitle: {
    fontSize: '0.9rem',
    color: 'var(--text-muted)',
  },

  statsRow: {
    display: 'flex',
    gap: 16,
    marginBottom: 32,
  },
  statCard: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 12,
    padding: '16px 24px',
    minWidth: 120,
  },
  statValue: {
    fontSize: '1.6rem',
    fontWeight: 900,
    color: 'var(--accent)',
    lineHeight: 1,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: '0.75rem',
    color: 'var(--text-dim)',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },

  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: 20,
  },

  card: {
    position: 'relative',
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 16,
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    transition: 'all 0.2s',
  },
  cardActive: {
    cursor: 'pointer',
    borderColor: 'var(--border)',
  },
  cardDisabled: {
    cursor: 'default',
    opacity: 0.65,
  },

  badge: {
    position: 'absolute',
    top: 16, right: 16,
    padding: '3px 10px',
    background: 'rgba(139,148,158,0.12)',
    color: 'var(--text-muted)',
    border: '1px solid rgba(139,148,158,0.2)',
    borderRadius: 20,
    fontSize: '0.72rem',
    fontWeight: 700,
    letterSpacing: '0.04em',
  },

  iconWrap: {
    width: 56, height: 56,
    borderRadius: 14,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },

  cardBody: { flex: 1 },
  cardTitle: {
    fontSize: '1rem',
    fontWeight: 700,
    marginBottom: 8,
    letterSpacing: '-0.01em',
  },
  cardDesc: {
    fontSize: '0.83rem',
    color: 'var(--text-muted)',
    lineHeight: 1.6,
  },

  cta: {
    fontSize: '0.85rem',
    fontWeight: 700,
    marginTop: 4,
  },
};

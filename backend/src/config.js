import 'dotenv/config';

/**
 * Configuração centralizada da aplicação, derivada de variáveis de ambiente.
 */
export const config = {
  port: Number(process.env.PORT) || 3001,
  corsOrigin: process.env.FRONTEND_URL || '*',
  nodeEnv: process.env.NODE_ENV || 'development',
  get isProduction() {
    return this.nodeEnv === 'production';
  },

  // --- Autenticação (login com Google, sessão própria) --------------------
  auth: {
    // Domínio permitido para login.
    allowedDomain: process.env.ALLOWED_DOMAIN || 'nexti.com',
    // Se true, só e-mails do domínio permitido entram. Se false, qualquer
    // conta Google (verificada) é aceita. Padrão: true.
    onlyNextiPlayers: process.env.ONLY_NEXTI_PLAYERS !== 'false',
    // Segredo para assinar os tokens de sessão (HMAC). DEFINA em produção.
    secret: process.env.AUTH_SECRET || 'dev-insecure-secret-change-me',
    // Validade do token de sessão em segundos (padrão: 7 dias).
    tokenTtl: Number(process.env.AUTH_TOKEN_TTL) || 60 * 60 * 24 * 7,
    // Client ID do Google OAuth (Web). Usado para validar o ID token (aud).
    googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  },
};

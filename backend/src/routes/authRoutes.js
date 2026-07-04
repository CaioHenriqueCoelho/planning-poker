import { Router } from 'express';

import { logger } from '../logger.js';
import { loginWithGoogle, getUserFromToken } from '../services/authService.js';

export const authRoutes = Router();

/** Extrai o token do header Authorization: Bearer <token>. */
function bearerToken(req) {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : null;
}

// POST /api/auth/google  { credential } -> { token, user }
// `credential` é o ID token do Google (Google Identity Services).
authRoutes.post('/google', async (req, res) => {
  const { credential } = req.body || {};
  const result = await loginWithGoogle(credential);

  if (result.error) {
    return res.status(result.status || 400).json({ error: result.error });
  }

  logger.info(`[auth] login ${result.user.email}`);
  res.json({ token: result.token, user: result.user });
});

// GET /api/auth/me  (Authorization: Bearer <token>) -> { user }
authRoutes.get('/me', (req, res) => {
  const user = getUserFromToken(bearerToken(req));
  if (!user) return res.status(401).json({ error: 'Não autenticado.' });
  res.json({ user });
});

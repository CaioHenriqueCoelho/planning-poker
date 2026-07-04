import { config } from '../config.js';
import { normalizeEmail, emailAllowed, deriveDisplayName } from '../domain/auth.js';
import { signToken, verifyToken } from './tokenService.js';
import { verifyGoogleCredential } from './googleVerifier.js';

/**
 * Autenticação via Google (Google Identity Services). O frontend obtém um
 * ID token do Google e o envia aqui; validamos com o Google, conferimos que
 * o e-mail é verificado (e, se configurado, do domínio permitido) e então
 * emitimos o NOSSO token de sessão (assinado por tokenService).
 */

/**
 * Constrói a sessão a partir dos claims já verificados do Google.
 * Função pura (sem rede) — facilita os testes.
 * Retorna { token, user } ou { error, status }.
 */
export function sessionFromGooglePayload(payload) {
  const email = normalizeEmail(payload?.email);
  const emailVerified =
    payload?.email_verified === true || payload?.email_verified === 'true';

  if (!email || !emailVerified) {
    return { error: 'E-mail do Google não verificado.', status: 403 };
  }
  // Restrição de domínio só quando onlyNextiPlayers está ativo.
  if (config.auth.onlyNextiPlayers && !emailAllowed(email, config.auth.allowedDomain)) {
    return {
      error: `Acesso restrito a contas @${config.auth.allowedDomain}.`,
      status: 403,
    };
  }

  const user = { email, displayName: payload.name || deriveDisplayName(email) };
  const token = signToken({ email });
  return { token, user };
}

/** Verifica a credencial do Google e devolve a sessão, ou um erro. */
export async function loginWithGoogle(credential) {
  const payload = await verifyGoogleCredential(credential);
  if (!payload) {
    return { error: 'Credencial do Google inválida.', status: 401 };
  }
  return sessionFromGooglePayload(payload);
}

/** Reconstrói o usuário a partir de um token de sessão válido, ou null. */
export function getUserFromToken(token) {
  const payload = verifyToken(token);
  if (!payload || !payload.email) return null;
  return { email: payload.email, displayName: deriveDisplayName(payload.email) };
}

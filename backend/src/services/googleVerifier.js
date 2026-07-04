import { config } from '../config.js';

/**
 * Verifica um ID token do Google (credencial do Google Identity Services)
 * usando o endpoint oficial `tokeninfo`, que valida assinatura e expiração.
 *
 * Além disso, confere manualmente:
 *   - `aud`  === nosso GOOGLE_CLIENT_ID (o token foi emitido para este app)
 *   - `iss`  é o emissor esperado do Google
 *   - `exp`  ainda válido (defensivo)
 *
 * Retorna o payload de claims quando válido, ou null caso contrário.
 * Não lança: erros de rede/validação viram null.
 */
const TOKENINFO_URL = 'https://oauth2.googleapis.com/tokeninfo';
const VALID_ISSUERS = ['accounts.google.com', 'https://accounts.google.com'];

export async function verifyGoogleCredential(idToken) {
  if (!idToken || !config.auth.googleClientId) return null;

  let payload;
  try {
    const resp = await fetch(`${TOKENINFO_URL}?id_token=${encodeURIComponent(idToken)}`);
    if (!resp.ok) return null;
    payload = await resp.json();
  } catch {
    return null;
  }

  return isPayloadValid(payload) ? payload : null;
}

/** Validações independentes de rede (aud, iss, exp). Exportada para testes. */
export function isPayloadValid(payload) {
  if (!payload || typeof payload !== 'object') return false;
  if (payload.aud !== config.auth.googleClientId) return false;
  if (!VALID_ISSUERS.includes(payload.iss)) return false;

  const exp = Number(payload.exp);
  if (!exp || exp < Math.floor(Date.now() / 1000)) return false;

  return true;
}

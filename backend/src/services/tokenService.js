import crypto from 'crypto';

import { config } from '../config.js';

/**
 * Token assinado no estilo JWT compacto, porém sem dependências externas:
 *
 *   base64url(payloadJSON) + "." + base64url(HMAC-SHA256(payload))
 *
 * O payload inclui `iat` (emitido em) e `exp` (expira em), ambos em segundos.
 * A assinatura garante que o token não foi adulterado; o segredo vem de
 * config.auth.secret.
 */

function base64url(str) {
  return Buffer.from(str).toString('base64url');
}

function fromBase64url(str) {
  return Buffer.from(str, 'base64url').toString('utf8');
}

function sign(encodedPayload) {
  return crypto
    .createHmac('sha256', config.auth.secret)
    .update(encodedPayload)
    .digest('base64url');
}

/** Emite um token assinado com o payload informado. */
export function signToken(payload, ttlSeconds = config.auth.tokenTtl) {
  const now = Math.floor(Date.now() / 1000);
  const body = { ...payload, iat: now, exp: now + ttlSeconds };
  const encoded = base64url(JSON.stringify(body));
  return `${encoded}.${sign(encoded)}`;
}

/**
 * Verifica assinatura e expiração. Retorna o payload decodificado
 * quando válido, ou null caso contrário.
 */
export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  const expected = sign(encoded);

  const provided = Buffer.from(signature);
  const expectedBuf = Buffer.from(expected);
  if (provided.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(provided, expectedBuf)) return null;

  let body;
  try {
    body = JSON.parse(fromBase64url(encoded));
  } catch {
    return null;
  }

  if (!body.exp || body.exp < Math.floor(Date.now() / 1000)) return null;

  return body;
}

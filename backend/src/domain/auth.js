const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Normaliza e-mail: trim + minúsculas. */
export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

/** Valida o formato básico de um e-mail. */
export function isValidEmail(email) {
  return EMAIL_RE.test(normalizeEmail(email));
}

/** Indica se o e-mail pertence ao domínio permitido. */
export function emailAllowed(email, domain) {
  return normalizeEmail(email).endsWith(`@${String(domain).toLowerCase()}`);
}

/**
 * Deriva um nome de exibição a partir do prefixo do e-mail.
 * Ex.: "joao.silva@nexti.com" -> "Joao Silva".
 */
export function deriveDisplayName(email) {
  const prefix = normalizeEmail(email).split('@')[0];
  const name = prefix
    .split('.')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
  return name || 'Usuário';
}

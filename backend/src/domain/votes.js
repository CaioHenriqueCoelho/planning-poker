/**
 * Cartas de estimativa válidas (planning poker por tamanho de camiseta).
 */
export const VALID_VOTES = ['pp', 'p', 'm', 'g', 'gg', 'xg'];

/** Normaliza um voto para minúsculas sem espaços. */
export function normalizeVote(vote) {
  return String(vote || '').toLowerCase().trim();
}

/** Indica se o voto informado é uma carta válida. */
export function isValidVote(vote) {
  return VALID_VOTES.includes(normalizeVote(vote));
}

import { randomUUID } from 'crypto';

const NAME_MAX_LENGTH = 30;

/**
 * @typedef {'leader' | 'player' | 'spectator'} Role
 * @typedef {'voting' | 'revealed'} Phase
 *
 * @typedef {Object} User
 * @property {string}  id
 * @property {string}  name
 * @property {Role}    role
 * @property {string|null} vote
 * @property {boolean} hasVoted
 *
 * @typedef {Object} Room
 * @property {string} id
 * @property {string} leaderId
 * @property {Phase}  phase
 * @property {Object.<string, User>} users
 */

/** Gera um código de sala curto e legível (6 caracteres). */
export function generateRoomId() {
  return randomUUID().replace(/-/g, '').substring(0, 6).toUpperCase();
}

/** Higieniza o nome do usuário (trim + limite de tamanho). */
export function sanitizeName(name) {
  return String(name || '').trim().substring(0, NAME_MAX_LENGTH);
}

/** Cria um objeto de usuário já higienizado. */
export function createUser(id, name, role) {
  return {
    id,
    name: sanitizeName(name),
    role,
    vote: null,
    hasVoted: false,
  };
}

/** Cria uma nova sala tendo o socket informado como líder. */
export function createRoom(id, leaderId, leaderName) {
  return {
    id,
    leaderId,
    phase: 'voting',
    users: {
      [leaderId]: createUser(leaderId, leaderName, 'leader'),
    },
  };
}

/**
 * Serializa a sala para envio ao cliente, ocultando os votos
 * enquanto a fase ainda for 'voting'.
 */
export function serializePublicState(room) {
  return {
    id: room.id,
    phase: room.phase,
    leaderId: room.leaderId,
    users: Object.values(room.users).map((u) => ({
      id: u.id,
      name: u.name,
      role: u.role,
      hasVoted: u.hasVoted,
      vote: room.phase === 'revealed' ? u.vote : null,
    })),
  };
}

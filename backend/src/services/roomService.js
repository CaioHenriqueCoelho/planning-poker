import { roomStore } from '../store/roomStore.js';
import {
  createRoom,
  createUser,
  generateRoomId,
  sanitizeName,
} from '../domain/rooms.js';
import { isValidVote, normalizeVote } from '../domain/votes.js';

/**
 * Camada de regras de negócio. Opera sobre o roomStore e NÃO conhece
 * socket.io: cada método devolve um resultado que a camada de sockets
 * interpreta para emitir os eventos apropriados.
 *
 * Convenção de retorno:
 *   { error }             -> emitir 'error' para o socket
 *   { room }              -> fazer broadcast de 'room-update'
 *   { noop: true }        -> ignorar silenciosamente
 *   (métodos específicos acrescentam campos extras, documentados abaixo)
 */

/** Cria uma sala com o socket como líder. Retorna { room } ou { error }. */
export function createRoomForLeader(socketId, name) {
  const cleanName = sanitizeName(name);
  if (!cleanName) return { error: 'Nome inválido.' };

  const roomId = generateRoomId();
  const room = createRoom(roomId, socketId, cleanName);

  roomStore.save(room);
  roomStore.linkSocket(socketId, roomId);

  return { room };
}

/**
 * Adiciona o socket a uma sala existente.
 * Retorna { room, role } no ingresso, { room, alreadyJoined } em reconexão,
 * ou { error, notFound? }.
 */
export function joinRoom(socketId, name, roomId, requestedRole) {
  const cleanName = sanitizeName(name);
  if (!cleanName || !roomId) return { error: 'Dados inválidos.' };

  const normalizedId = String(roomId).trim().toUpperCase();
  const room = roomStore.get(normalizedId);
  if (!room) {
    return {
      error: 'Sala não encontrada. Verifique o código e tente novamente.',
      notFound: true,
    };
  }

  // Reconexão: o socket já está na sala — apenas re-vincula e devolve o estado.
  if (room.users[socketId]) {
    roomStore.linkSocket(socketId, normalizedId);
    return { room, alreadyJoined: true };
  }

  const role = resolveJoinRole(room, socketId, requestedRole);
  room.users[socketId] = createUser(socketId, cleanName, role);
  roomStore.linkSocket(socketId, normalizedId);

  return { room, role };
}

/**
 * Define o papel efetivo de quem entra. 'leader' só é concedido se a sala
 * ainda não tiver líder (ex.: líder original reconectando antes da promoção
 * de outro). Caso contrário, entra como 'player' ou 'spectator'.
 */
function resolveJoinRole(room, socketId, requestedRole) {
  if (requestedRole === 'leader') {
    const hasLeader = Object.values(room.users).some((u) => u.role === 'leader');
    if (!hasLeader) {
      room.leaderId = socketId;
      return 'leader';
    }
    return 'player';
  }
  return ['player', 'spectator'].includes(requestedRole) ? requestedRole : 'player';
}

/** Registra o voto de um jogador/líder na fase de votação. */
export function castVote(socketId, roomId, vote) {
  const room = roomStore.get(roomId);
  if (!room) return { noop: true };

  const user = room.users[socketId];
  if (!canVote(user) || room.phase !== 'voting' || !isValidVote(vote)) {
    return { noop: true };
  }

  user.vote = normalizeVote(vote);
  user.hasVoted = true;
  return { room };
}

/** Remove o voto do usuário (toggle) na fase de votação. */
export function retractVote(socketId, roomId) {
  const room = roomStore.get(roomId);
  if (!room) return { noop: true };

  const user = room.users[socketId];
  if (!canVote(user) || room.phase !== 'voting') return { noop: true };

  user.vote = null;
  user.hasVoted = false;
  return { room };
}

/** Revela os votos. Somente o líder pode. */
export function revealVotes(socketId, roomId) {
  const room = roomStore.get(roomId);
  if (!room) return { noop: true };
  if (room.leaderId !== socketId) {
    return { error: 'Apenas o líder pode revelar os votos.' };
  }

  room.phase = 'revealed';
  return { room };
}

/** Reinicia a rodada (volta para votação e zera os votos). Somente o líder. */
export function resetRound(socketId, roomId) {
  const room = roomStore.get(roomId);
  if (!room) return { noop: true };
  if (room.leaderId !== socketId) {
    return { error: 'Apenas o líder pode resetar a rodada.' };
  }

  room.phase = 'voting';
  Object.values(room.users).forEach((u) => {
    u.vote = null;
    u.hasVoted = false;
  });
  return { room };
}

/**
 * Remove o socket de sua sala ao desconectar.
 * Retorna:
 *   { noop: true }                    -> nada a fazer
 *   { deleted: true, roomId }         -> sala ficou vazia e foi removida
 *   { room, promotedLeaderId? }       -> broadcast; promotedLeaderId indica
 *                                        quem deve receber 'promoted-to-leader'
 */
export function handleDisconnect(socketId) {
  const roomId = roomStore.roomIdForSocket(socketId);
  if (!roomId) return { noop: true };

  const room = roomStore.get(roomId);
  if (!room) {
    roomStore.unlinkSocket(socketId);
    return { noop: true };
  }

  const wasLeader = room.leaderId === socketId;
  delete room.users[socketId];
  roomStore.unlinkSocket(socketId);

  const remaining = Object.values(room.users);
  if (remaining.length === 0) {
    roomStore.delete(roomId);
    return { deleted: true, roomId };
  }

  let promotedLeaderId = null;
  if (wasLeader) {
    const newLeader = remaining.find((u) => u.role === 'player') || remaining[0];
    room.leaderId = newLeader.id;
    newLeader.role = 'leader';
    promotedLeaderId = newLeader.id;
  }

  return { room, promotedLeaderId };
}

function canVote(user) {
  return !!user && (user.role === 'player' || user.role === 'leader');
}

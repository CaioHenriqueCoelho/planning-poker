import { logger } from '../logger.js';
import { serializePublicState } from '../domain/rooms.js';
import * as roomService from '../services/roomService.js';

/** Faz broadcast do estado público da sala para todos os seus membros. */
function broadcastRoom(io, room) {
  io.to(room.id).emit('room-update', serializePublicState(room));
}

/** Broadcast condicional: só emite quando o serviço alterou a sala. */
function broadcastIfChanged(io, result) {
  if (result && result.room) broadcastRoom(io, result.room);
}

/**
 * Registra todos os handlers de evento de sala para um socket recém-conectado.
 * Traduz cada evento em uma chamada de serviço e emite os eventos resultantes.
 */
export function registerRoomEvents(io, socket) {
  logger.info(`[connect] ${socket.id}`);

  // --- Criar sala ---------------------------------------------------------
  socket.on('create-room', ({ name }) => {
    const result = roomService.createRoomForLeader(socket.id, name);
    if (result.error) return socket.emit('error', { message: result.error });

    socket.join(result.room.id);
    socket.emit('room-created', { roomId: result.room.id });
    broadcastRoom(io, result.room);
    logger.info(`[room-created] ${result.room.id} by ${socket.id} (${name})`);
  });

  // --- Entrar na sala -----------------------------------------------------
  socket.on('join-room', ({ name, roomId, role }) => {
    const result = roomService.joinRoom(socket.id, name, roomId, role);
    if (result.error) return socket.emit('error', { message: result.error });

    socket.join(result.room.id);
    socket.emit('joined-room', { roomId: result.room.id });

    if (result.alreadyJoined) {
      socket.emit('room-update', serializePublicState(result.room));
      return;
    }

    broadcastRoom(io, result.room);
    logger.info(`[join-room] ${socket.id} (${name}) → ${result.room.id} as ${result.role}`);
  });

  // --- Votar / desvotar ---------------------------------------------------
  socket.on('vote', ({ roomId, vote }) => {
    broadcastIfChanged(io, roomService.castVote(socket.id, roomId, vote));
  });

  socket.on('unvote', ({ roomId }) => {
    broadcastIfChanged(io, roomService.retractVote(socket.id, roomId));
  });

  // --- Revelar votos ------------------------------------------------------
  socket.on('reveal-votes', ({ roomId }) => {
    const result = roomService.revealVotes(socket.id, roomId);
    if (result.error) return socket.emit('error', { message: result.error });
    if (result.room) {
      broadcastRoom(io, result.room);
      logger.info(`[reveal-votes] ${result.room.id}`);
    }
  });

  // --- Nova rodada --------------------------------------------------------
  socket.on('reset-round', ({ roomId }) => {
    const result = roomService.resetRound(socket.id, roomId);
    if (result.error) return socket.emit('error', { message: result.error });
    if (result.room) {
      broadcastRoom(io, result.room);
      logger.info(`[reset-round] ${result.room.id}`);
    }
  });

  // --- Desconexão ---------------------------------------------------------
  socket.on('disconnect', () => {
    logger.info(`[disconnect] ${socket.id}`);
    const result = roomService.handleDisconnect(socket.id);
    if (result.noop || result.deleted) return;

    if (result.promotedLeaderId) {
      io.to(result.promotedLeaderId).emit('promoted-to-leader');
    }
    if (result.room) broadcastRoom(io, result.room);
  });
}

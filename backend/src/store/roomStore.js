/**
 * Estado em memória do servidor.
 *
 * `rooms` mapeia roomId -> Room.
 * `socketToRoom` mapeia socketId -> roomId (para localizar a sala no disconnect).
 *
 * Toda leitura/escrita de estado passa por aqui, mantendo as demais
 * camadas livres de detalhes de armazenamento.
 */
const rooms = new Map();
const socketToRoom = new Map();

export const roomStore = {
  // --- Salas ---------------------------------------------------------------
  get(roomId) {
    return rooms.get(roomId);
  },
  has(roomId) {
    return rooms.has(roomId);
  },
  save(room) {
    rooms.set(room.id, room);
    return room;
  },
  delete(roomId) {
    rooms.delete(roomId);
  },
  count() {
    return rooms.size;
  },

  // --- Vínculo socket -> sala ---------------------------------------------
  linkSocket(socketId, roomId) {
    socketToRoom.set(socketId, roomId);
  },
  roomIdForSocket(socketId) {
    return socketToRoom.get(socketId);
  },
  unlinkSocket(socketId) {
    socketToRoom.delete(socketId);
  },
};

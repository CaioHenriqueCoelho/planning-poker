import { Server } from 'socket.io';

import { config } from '../config.js';
import { registerRoomEvents } from './roomEvents.js';

/**
 * Cria o servidor socket.io acoplado ao servidor HTTP e registra os
 * handlers de sala para cada nova conexão.
 */
export function createSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: config.corsOrigin,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  io.on('connection', (socket) => registerRoomEvents(io, socket));

  return io;
}

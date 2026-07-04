import { io } from 'socket.io-client';

// Sempre conecta na mesma origem da página.
// - Em dev: o proxy do Vite encaminha /socket.io → localhost:3001
//   (funciona com localhost E com ngrok/tunnels)
// - Em prod: o backend serve o frontend, mesma origem
// - Sobrescreva com VITE_SOCKET_URL se precisar de backend separado
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

export const socket = io(SOCKET_URL, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
});

import http from 'http';

import { config } from './src/config.js';
import { logger } from './src/logger.js';
import { createApp } from './src/app.js';
import { createSocketServer } from './src/sockets/index.js';

const app = createApp();
const httpServer = http.createServer(app);

createSocketServer(httpServer);

httpServer.listen(config.port, () => {
  logger.info(`🃏 Planning Poker server listening on port ${config.port}`);
});

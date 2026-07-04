import path from 'path';
import { fileURLToPath } from 'url';

import express from 'express';
import cors from 'cors';

import { config } from './config.js';
import { roomStore } from './store/roomStore.js';
import { authRoutes } from './routes/authRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Cria e configura a aplicação Express (middlewares, health check e,
 * em produção, o serviço dos arquivos estáticos do frontend).
 */
export function createApp() {
  const app = express();

  app.use(cors({ origin: config.corsOrigin, credentials: true }));
  app.use(express.json());

  // Health check — registrado antes do catch-all para não ser capturado por ele.
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', rooms: roomStore.count() });
  });

  // Rotas de autenticação (login por e-mail).
  app.use('/api/auth', authRoutes);

  // Em produção, serve o build do frontend.
  if (config.isProduction) {
    const frontendDist = path.join(__dirname, '..', '..', 'frontend', 'dist');
    app.use(express.static(frontendDist));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }

  return app;
}

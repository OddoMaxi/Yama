import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import pinoHttp from 'pino-http';
import { env } from './config/environment';
import { logger } from './shared/utils/logger';
import { requestId } from './shared/middleware/request-id.middleware';
import { globalRateLimit } from './shared/middleware/rate-limit.middleware';
import { notFoundHandler, errorHandler } from './shared/middleware/error.middleware';

import authRoutes from './modules/auth/auth.routes';
import userRoutes from './modules/users/user.routes';
import friendshipRoutes from './modules/friendships/friendship.routes';
import locationRoutes from './modules/locations/location.routes';
import deviceRoutes from './modules/devices/device.routes';

export function createApp(): express.Application {
  const app = express();

  // Security headers
  app.use(helmet());

  // CORS
  app.use(
    cors({
      origin: env.CORS_ORIGINS.split(',').map((o) => o.trim()),
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'x-request-id'],
    }),
  );

  // Body parsing & compression
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(compression());

  // Request ID
  app.use(requestId);

  // HTTP logging
  app.use(pinoHttp({ logger }));

  // Global rate limit
  app.use(globalRateLimit);

  // Health check (no auth, no rate limit)
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // API routes
  const api = express.Router();
  api.use('/auth', authRoutes);
  api.use('/users', userRoutes);
  api.use('/friendships', friendshipRoutes);
  api.use('/locations', locationRoutes);
  api.use('/devices', deviceRoutes);

  app.use(env.API_PREFIX, api);

  // 404 + error handlers (must be last)
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

import { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import { env } from '../config/environment';
import { logger } from '../shared/utils/logger';
import { socketAuthMiddleware } from './middleware/socket.auth';
import { registerLocationHandlers } from './handlers/location.handler';
import { registerPresenceHandlers } from './handlers/presence.handler';
import type {
  AuthenticatedSocket,
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData,
} from '../shared/types/socket.types';

export function createSocketServer(httpServer: HttpServer): Server {
  const io = new Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(
    httpServer,
    {
      cors: {
        origin: env.CORS_ORIGINS.split(',').map((o) => o.trim()),
        credentials: true,
      },
      pingInterval: env.SOCKET_PING_INTERVAL,
      pingTimeout: env.SOCKET_PING_TIMEOUT,
    },
  );

  io.use(socketAuthMiddleware);

  io.on('connection', (socket) => {
    const authedSocket = socket as AuthenticatedSocket;
    logger.info({ userId: authedSocket.userId, socketId: socket.id }, 'Socket connected');

    registerPresenceHandlers(io, authedSocket);
    registerLocationHandlers(io, authedSocket);

    socket.on('disconnect', (reason) => {
      logger.info({ userId: authedSocket.userId, reason }, 'Socket disconnected');
    });

    socket.on('error', (err) => {
      logger.error({ err, userId: authedSocket.userId }, 'Socket error');
    });
  });

  return io;
}

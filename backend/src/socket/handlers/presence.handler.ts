import { Server } from 'socket.io';
import { query } from '../../config/database';
import { logger } from '../../shared/utils/logger';
import type {
  AuthenticatedSocket,
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData,
} from '../../shared/types/socket.types';

type TypedServer = Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;

export function registerPresenceHandlers(io: TypedServer, socket: AuthenticatedSocket): void {
  const userId = socket.userId;

  socket.join(`user:${userId}`);
  notifyFriendsPresence(io, userId, 'online');

  socket.on('presence:ping', () => {
    socket.emit('presence:changed', { userId, status: 'online' });
  });

  socket.on('disconnect', () => {
    const remainingSockets = io.sockets.adapter.rooms.get(`user:${userId}`);
    if (!remainingSockets || remainingSockets.size === 0) {
      notifyFriendsPresence(io, userId, 'offline');
      updateLastSeen(userId).catch((err) =>
        logger.error({ err, userId }, 'Failed to update last seen'),
      );
    }
  });
}

async function notifyFriendsPresence(
  io: TypedServer,
  userId: string,
  status: 'online' | 'offline',
): Promise<void> {
  try {
    const friends = await query<{ id: string }>(
      `SELECT CASE WHEN requester_id = $1 THEN addressee_id ELSE requester_id END AS id
       FROM friendships
       WHERE (requester_id = $1 OR addressee_id = $1) AND status = 'accepted'`,
      [userId],
    );

    for (const friend of friends) {
      io.to(`user:${friend.id}`).emit('presence:changed', { userId, status });
    }
  } catch (err) {
    logger.error({ err, userId }, 'Failed to notify friends of presence change');
  }
}

async function updateLastSeen(userId: string): Promise<void> {
  await query('UPDATE users SET last_seen_at = NOW() WHERE id = $1', [userId]);
}

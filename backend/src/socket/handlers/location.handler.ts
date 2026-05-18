import { Server } from 'socket.io';
import { query } from '../../config/database';
import { upsertLocation } from '../../modules/locations/location.service';
import { touchDevice } from '../../modules/devices/device.service';
import { logger } from '../../shared/utils/logger';
import type {
  AuthenticatedSocket,
  LocationPayload,
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData,
} from '../../shared/types/socket.types';

type TypedServer = Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;

export function registerLocationHandlers(io: TypedServer, socket: AuthenticatedSocket): void {
  socket.on('location:update', async (payload: LocationPayload) => {
    try {
      await upsertLocation(socket.userId, payload);

      if (payload.deviceId) {
        await touchDevice(payload.deviceId).catch(() => null);
      }

      const friends = await getFriendIds(socket.userId);
      for (const friendId of friends) {
        io.to(`user:${friendId}`).emit('location:updated', {
          ...payload,
          userId: socket.userId,
        });
      }
    } catch (err) {
      logger.error({ err, userId: socket.userId }, 'Error handling location update');
      socket.emit('error', { code: 'LOCATION_UPDATE_FAILED', message: 'Failed to update location' });
    }
  });

  socket.on('location:subscribe', (targetUserId: string) => {
    socket.join(`watching:${targetUserId}`);
    logger.debug({ userId: socket.userId, targetUserId }, 'User subscribed to location');
  });

  socket.on('location:unsubscribe', (targetUserId: string) => {
    socket.leave(`watching:${targetUserId}`);
  });
}

async function getFriendIds(userId: string): Promise<string[]> {
  const rows = await query<{ id: string }>(
    `SELECT CASE WHEN requester_id = $1 THEN addressee_id ELSE requester_id END AS id
     FROM friendships
     WHERE (requester_id = $1 OR addressee_id = $1) AND status = 'accepted'`,
    [userId],
  );
  return rows.map((r) => r.id);
}

import { query, queryOne } from '../../config/database';
import { ForbiddenError } from '../../shared/errors/AppError';
import type { UpdateLocationDto, LocationHistoryDto } from './location.schema';

export interface LocationRecord {
  id: string;
  userId: string;
  deviceId: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  altitude: number | null;
  speed: number | null;
  heading: number | null;
  recordedAt: string;
}

export async function upsertLocation(userId: string, dto: UpdateLocationDto): Promise<void> {
  await query(
    `INSERT INTO locations (user_id, device_id, latitude, longitude, accuracy, altitude, speed, heading, recorded_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TO_TIMESTAMP($9 / 1000.0))`,
    [
      userId, dto.deviceId, dto.latitude, dto.longitude,
      dto.accuracy ?? null, dto.altitude ?? null, dto.speed ?? null, dto.heading ?? null,
      dto.timestamp,
    ],
  );

  await query(
    `INSERT INTO user_last_locations (user_id, device_id, latitude, longitude, accuracy, altitude, speed, heading, recorded_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TO_TIMESTAMP($9 / 1000.0))
     ON CONFLICT (user_id, device_id) DO UPDATE SET
       latitude = EXCLUDED.latitude,
       longitude = EXCLUDED.longitude,
       accuracy = EXCLUDED.accuracy,
       altitude = EXCLUDED.altitude,
       speed = EXCLUDED.speed,
       heading = EXCLUDED.heading,
       recorded_at = EXCLUDED.recorded_at,
       updated_at = NOW()`,
    [
      userId, dto.deviceId, dto.latitude, dto.longitude,
      dto.accuracy ?? null, dto.altitude ?? null, dto.speed ?? null, dto.heading ?? null,
      dto.timestamp,
    ],
  );
}

export async function getLastLocation(targetUserId: string, requestingUserId: string) {
  await assertCanViewLocation(requestingUserId, targetUserId);

  return query<LocationRecord>(
    `SELECT ull.*, u.display_name
     FROM user_last_locations ull
     JOIN users u ON ull.user_id = u.id
     WHERE ull.user_id = $1`,
    [targetUserId],
  );
}

export async function getLocationHistory(dto: LocationHistoryDto, requestingUserId: string) {
  await assertCanViewLocation(requestingUserId, dto.userId);

  return query<LocationRecord>(
    `SELECT id, user_id, device_id, latitude, longitude, accuracy, altitude, speed, heading, recorded_at
     FROM locations
     WHERE user_id = $1
       AND ($2::timestamptz IS NULL OR recorded_at >= $2::timestamptz)
       AND ($3::timestamptz IS NULL OR recorded_at <= $3::timestamptz)
     ORDER BY recorded_at DESC
     LIMIT $4`,
    [dto.userId, dto.from ?? null, dto.to ?? null, dto.limit],
  );
}

export async function getFriendsLastLocations(userId: string) {
  return query<LocationRecord & { displayName: string }>(
    `SELECT ull.user_id, ull.device_id, ull.latitude, ull.longitude,
            ull.accuracy, ull.altitude, ull.speed, ull.heading, ull.recorded_at,
            u.display_name
     FROM user_last_locations ull
     JOIN users u ON ull.user_id = u.id
     JOIN friendships f ON (
       (f.requester_id = $1 AND f.addressee_id = ull.user_id) OR
       (f.addressee_id = $1 AND f.requester_id = ull.user_id)
     )
     WHERE f.status = 'accepted' AND u.is_active = true`,
    [userId],
  );
}

async function assertCanViewLocation(requestingUserId: string, targetUserId: string): Promise<void> {
  if (requestingUserId === targetUserId) return;

  const friendship = await queryOne<{ id: string }>(
    `SELECT id FROM friendships
     WHERE ((requester_id = $1 AND addressee_id = $2) OR (requester_id = $2 AND addressee_id = $1))
       AND status = 'accepted'`,
    [requestingUserId, targetUserId],
  );

  if (!friendship) throw new ForbiddenError('You are not friends with this user');
}

import { randomUUID } from 'crypto';
import { query, queryOne } from '../../config/database';
import { NotFoundError, ForbiddenError } from '../../shared/errors/AppError';
import type { RegisterDeviceDto, UpdateDeviceDto } from './device.schema';

export interface Device {
  id: string;
  userId: string;
  name: string;
  type: string;
  model: string | null;
  pushToken: string | null;
  metadata: Record<string, unknown> | null;
  lastSeenAt: string | null;
  createdAt: string;
}

export async function registerDevice(userId: string, dto: RegisterDeviceDto): Promise<Device> {
  const id = randomUUID();

  await query(
    `INSERT INTO devices (id, user_id, name, type, model, push_token, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [id, userId, dto.name, dto.type, dto.model ?? null, dto.pushToken ?? null, dto.metadata ?? null],
  );

  return getDevice(id, userId);
}

export async function getUserDevices(userId: string): Promise<Device[]> {
  return query<Device>(
    `SELECT id, user_id, name, type, model, push_token, metadata, last_seen_at, created_at
     FROM devices WHERE user_id = $1 AND is_active = true ORDER BY created_at DESC`,
    [userId],
  );
}

export async function updateDevice(userId: string, deviceId: string, dto: UpdateDeviceDto): Promise<Device> {
  await assertOwns(userId, deviceId);

  const setClauses: string[] = ['updated_at = NOW()'];
  const values: unknown[] = [];
  let idx = 1;

  if (dto.name !== undefined) { setClauses.push(`name = $${idx++}`); values.push(dto.name); }
  if (dto.pushToken !== undefined) { setClauses.push(`push_token = $${idx++}`); values.push(dto.pushToken); }
  if (dto.metadata !== undefined) { setClauses.push(`metadata = $${idx++}`); values.push(dto.metadata); }

  values.push(deviceId);
  await query(`UPDATE devices SET ${setClauses.join(', ')} WHERE id = $${idx}`, values);

  return getDevice(deviceId, userId);
}

export async function deactivateDevice(userId: string, deviceId: string): Promise<void> {
  await assertOwns(userId, deviceId);
  await query('UPDATE devices SET is_active = false WHERE id = $1', [deviceId]);
}

export async function touchDevice(deviceId: string): Promise<void> {
  await query('UPDATE devices SET last_seen_at = NOW() WHERE id = $1', [deviceId]);
}

async function getDevice(deviceId: string, _userId: string): Promise<Device> {
  const row = await queryOne<{
    id: string; user_id: string; name: string; type: string; model: string | null;
    push_token: string | null; metadata: Record<string, unknown> | null;
    last_seen_at: string | null; created_at: string;
  }>(
    'SELECT id, user_id, name, type, model, push_token, metadata, last_seen_at, created_at FROM devices WHERE id = $1',
    [deviceId],
  );

  if (!row) throw new NotFoundError('Device');

  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    type: row.type,
    model: row.model,
    pushToken: row.push_token,
    metadata: row.metadata,
    lastSeenAt: row.last_seen_at,
    createdAt: row.created_at,
  };
}

async function assertOwns(userId: string, deviceId: string): Promise<void> {
  const device = await queryOne<{ user_id: string }>(
    'SELECT user_id FROM devices WHERE id = $1 AND is_active = true',
    [deviceId],
  );
  if (!device) throw new NotFoundError('Device');
  if (device.user_id !== userId) throw new ForbiddenError('Not your device');
}

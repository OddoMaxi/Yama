import { randomUUID } from 'crypto';
import { query, queryOne } from '../../config/database';
import { ConflictError, NotFoundError, ForbiddenError } from '../../shared/errors/AppError';
import type { SendRequestDto, RespondRequestDto } from './friendship.schema';

type FriendshipStatus = 'pending' | 'accepted' | 'rejected' | 'blocked';

interface FriendshipRow {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: FriendshipStatus;
  created_at: string;
  updated_at: string;
}

export async function sendRequest(requesterId: string, dto: SendRequestDto): Promise<{ id: string }> {
  if (requesterId === dto.targetUserId) {
    throw new ConflictError('Cannot send friend request to yourself');
  }

  const target = await queryOne<{ id: string }>(
    'SELECT id FROM users WHERE id = $1 AND is_active = true',
    [dto.targetUserId],
  );
  if (!target) throw new NotFoundError('User');

  const existing = await queryOne<FriendshipRow>(
    `SELECT id, status FROM friendships
     WHERE (requester_id = $1 AND addressee_id = $2)
        OR (requester_id = $2 AND addressee_id = $1)`,
    [requesterId, dto.targetUserId],
  );

  if (existing) {
    if (existing.status === 'accepted') throw new ConflictError('Already friends');
    if (existing.status === 'pending') throw new ConflictError('Friend request already pending');
    if (existing.status === 'blocked') throw new ForbiddenError('Cannot send request');
  }

  const id = randomUUID();
  await query(
    'INSERT INTO friendships (id, requester_id, addressee_id, status) VALUES ($1, $2, $3, $4)',
    [id, requesterId, dto.targetUserId, 'pending'],
  );

  return { id };
}

export async function respondToRequest(
  userId: string,
  requestId: string,
  dto: RespondRequestDto,
): Promise<void> {
  const friendship = await queryOne<FriendshipRow>(
    'SELECT id, addressee_id, status FROM friendships WHERE id = $1',
    [requestId],
  );

  if (!friendship) throw new NotFoundError('Friend request');
  if (friendship.addressee_id !== userId) throw new ForbiddenError('Cannot respond to this request');
  if (friendship.status !== 'pending') throw new ConflictError('Request already handled');

  const newStatus = dto.action === 'accept' ? 'accepted' : 'rejected';
  await query(
    'UPDATE friendships SET status = $1, updated_at = NOW() WHERE id = $2',
    [newStatus, requestId],
  );
}

export async function getFriends(userId: string) {
  return query<{
    id: string;
    display_name: string;
    avatar_url: string | null;
    friendship_id: string;
    friendship_since: string;
  }>(
    `SELECT u.id, u.display_name, u.avatar_url, f.id AS friendship_id, f.updated_at AS friendship_since
     FROM friendships f
     JOIN users u ON (
       CASE WHEN f.requester_id = $1 THEN f.addressee_id ELSE f.requester_id END = u.id
     )
     WHERE (f.requester_id = $1 OR f.addressee_id = $1)
       AND f.status = 'accepted'
       AND u.is_active = true
     ORDER BY u.display_name`,
    [userId],
  );
}

export async function getPendingRequests(userId: string) {
  return query<{
    id: string;
    requester_id: string;
    display_name: string;
    avatar_url: string | null;
    created_at: string;
  }>(
    `SELECT f.id, f.requester_id, u.display_name, u.avatar_url, f.created_at
     FROM friendships f
     JOIN users u ON f.requester_id = u.id
     WHERE f.addressee_id = $1 AND f.status = 'pending' AND u.is_active = true
     ORDER BY f.created_at DESC`,
    [userId],
  );
}

export async function removeFriend(userId: string, friendshipId: string): Promise<void> {
  const friendship = await queryOne<FriendshipRow>(
    'SELECT id, requester_id, addressee_id FROM friendships WHERE id = $1 AND status = $2',
    [friendshipId, 'accepted'],
  );

  if (!friendship) throw new NotFoundError('Friendship');
  if (friendship.requester_id !== userId && friendship.addressee_id !== userId) {
    throw new ForbiddenError('Not your friendship');
  }

  await query('DELETE FROM friendships WHERE id = $1', [friendshipId]);
}

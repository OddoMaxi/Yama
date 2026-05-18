import { query, queryOne } from '../../config/database';
import { NotFoundError } from '../../shared/errors/AppError';
import type { UpdateProfileDto, SearchUsersDto } from './user.schema';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  role: string;
  createdAt: string;
}

export async function getProfile(userId: string): Promise<UserProfile> {
  const user = await queryOne<{
    id: string;
    email: string;
    display_name: string;
    avatar_url: string | null;
    role: string;
    created_at: string;
  }>(
    'SELECT id, email, display_name, avatar_url, role, created_at FROM users WHERE id = $1 AND is_active = true',
    [userId],
  );

  if (!user) throw new NotFoundError('User');

  return {
    id: user.id,
    email: user.email,
    displayName: user.display_name,
    avatarUrl: user.avatar_url,
    role: user.role,
    createdAt: user.created_at,
  };
}

export async function updateProfile(userId: string, dto: UpdateProfileDto): Promise<UserProfile> {
  const setClauses: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (dto.displayName !== undefined) {
    setClauses.push(`display_name = $${idx++}`);
    values.push(dto.displayName);
  }

  if (dto.avatarUrl !== undefined) {
    setClauses.push(`avatar_url = $${idx++}`);
    values.push(dto.avatarUrl);
  }

  if (setClauses.length === 0) return getProfile(userId);

  setClauses.push(`updated_at = NOW()`);
  values.push(userId);

  await query(
    `UPDATE users SET ${setClauses.join(', ')} WHERE id = $${idx}`,
    values,
  );

  return getProfile(userId);
}

export async function searchUsers(dto: SearchUsersDto, requestingUserId: string) {
  const rows = await query<{
    id: string;
    display_name: string;
    avatar_url: string | null;
  }>(
    `SELECT id, display_name, avatar_url
     FROM users
     WHERE is_active = true
       AND id != $1
       AND (display_name ILIKE $2 OR email ILIKE $2)
     ORDER BY display_name
     LIMIT $3 OFFSET $4`,
    [requestingUserId, `%${dto.q}%`, dto.limit, dto.offset],
  );

  return rows.map((r) => ({
    id: r.id,
    displayName: r.display_name,
    avatarUrl: r.avatar_url,
  }));
}

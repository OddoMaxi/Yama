import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { queryOne, query } from '../../config/database';
import { env } from '../../config/environment';
import { ConflictError, UnauthorizedError } from '../../shared/errors/AppError';
import type { RegisterDto, LoginDto } from './auth.schema';

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  display_name: string;
  role: string;
  is_active: boolean;
}

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

interface AuthResult {
  user: { id: string; email: string; displayName: string; role: string };
  tokens: TokenPair;
}

function signAccessToken(userId: string, email: string, role: string): string {
  return jwt.sign({ sub: userId, email, role }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  } as jwt.SignOptions);
}

function signRefreshToken(userId: string, tokenId: string): string {
  return jwt.sign({ sub: userId, jti: tokenId }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  } as jwt.SignOptions);
}

export async function register(dto: RegisterDto): Promise<AuthResult> {
  const existing = await queryOne<UserRow>(
    'SELECT id FROM users WHERE email = $1',
    [dto.email.toLowerCase()],
  );

  if (existing) throw new ConflictError('Email already in use');

  const passwordHash = await bcrypt.hash(dto.password, 12);
  const userId = randomUUID();

  await query(
    `INSERT INTO users (id, email, password_hash, display_name, role)
     VALUES ($1, $2, $3, $4, 'user')`,
    [userId, dto.email.toLowerCase(), passwordHash, dto.displayName],
  );

  const tokenId = randomUUID();
  const tokens = buildTokenPair(userId, dto.email, 'user', tokenId);
  await storeRefreshToken(userId, tokenId);

  return {
    user: { id: userId, email: dto.email, displayName: dto.displayName, role: 'user' },
    tokens,
  };
}

export async function login(dto: LoginDto): Promise<AuthResult> {
  const user = await queryOne<UserRow>(
    'SELECT id, email, password_hash, display_name, role, is_active FROM users WHERE email = $1',
    [dto.email.toLowerCase()],
  );

  if (!user || !user.is_active) throw new UnauthorizedError('Invalid credentials');

  const valid = await bcrypt.compare(dto.password, user.password_hash);
  if (!valid) throw new UnauthorizedError('Invalid credentials');

  const tokenId = randomUUID();
  const tokens = buildTokenPair(user.id, user.email, user.role, tokenId);
  await storeRefreshToken(user.id, tokenId);

  return {
    user: { id: user.id, email: user.email, displayName: user.display_name, role: user.role },
    tokens,
  };
}

export async function refresh(refreshToken: string): Promise<TokenPair> {
  let payload: { sub: string; jti: string };

  try {
    payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as typeof payload;
  } catch {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }

  const stored = await queryOne<{ user_id: string; is_revoked: boolean }>(
    'SELECT user_id, is_revoked FROM refresh_tokens WHERE id = $1',
    [payload.jti],
  );

  if (!stored || stored.is_revoked) throw new UnauthorizedError('Refresh token revoked');

  await query('UPDATE refresh_tokens SET is_revoked = true WHERE id = $1', [payload.jti]);

  const user = await queryOne<UserRow>(
    'SELECT id, email, role FROM users WHERE id = $1',
    [payload.sub],
  );

  if (!user) throw new UnauthorizedError('User not found');

  const tokenId = randomUUID();
  const tokens = buildTokenPair(user.id, user.email, user.role, tokenId);
  await storeRefreshToken(user.id, tokenId);

  return tokens;
}

export async function logout(refreshToken: string): Promise<void> {
  try {
    const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as { jti: string };
    await query('UPDATE refresh_tokens SET is_revoked = true WHERE id = $1', [payload.jti]);
  } catch {
    // Token already invalid — no action needed
  }
}

function buildTokenPair(userId: string, email: string, role: string, tokenId: string): TokenPair {
  return {
    accessToken: signAccessToken(userId, email, role),
    refreshToken: signRefreshToken(userId, tokenId),
  };
}

async function storeRefreshToken(userId: string, tokenId: string): Promise<void> {
  await query(
    `INSERT INTO refresh_tokens (id, user_id, expires_at)
     VALUES ($1, $2, NOW() + INTERVAL '7 days')`,
    [tokenId, userId],
  );
}

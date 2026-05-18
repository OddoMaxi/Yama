import { Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../../config/environment';

interface JwtPayload {
  sub: string;
  email: string;
  role: string;
}

export function socketAuthMiddleware(socket: Socket, next: (err?: Error) => void): void {
  const token =
    socket.handshake.auth?.token ??
    (socket.handshake.headers.authorization as string | undefined)?.replace('Bearer ', '');

  if (!token) {
    return next(new Error('UNAUTHORIZED'));
  }

  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
    (socket as Socket & { userId: string }).userId = payload.sub;
    next();
  } catch {
    next(new Error('UNAUTHORIZED'));
  }
}

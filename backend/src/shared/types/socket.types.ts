import { Socket } from 'socket.io';

export interface AuthenticatedSocket extends Socket {
  userId: string;
  deviceId?: string;
}

export interface LocationPayload {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  timestamp: number;
  deviceId: string;
}

export interface PresencePayload {
  userId: string;
  status: 'online' | 'offline' | 'away';
  lastSeen?: string;
}

export interface ClientToServerEvents {
  'location:update': (payload: LocationPayload) => void;
  'location:subscribe': (targetUserId: string) => void;
  'location:unsubscribe': (targetUserId: string) => void;
  'presence:ping': () => void;
}

export interface ServerToClientEvents {
  'location:updated': (payload: LocationPayload & { userId: string }) => void;
  'presence:changed': (payload: PresencePayload) => void;
  'error': (payload: { code: string; message: string }) => void;
}

export interface InterServerEvents {
  ping: () => void;
}

export interface SocketData {
  userId: string;
  deviceId?: string;
}

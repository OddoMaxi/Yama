'use client';

import { useEffect, useRef } from 'react';
import { getSocket, connectSocket, disconnectSocket } from '@/lib/socket';
import type { Socket } from 'socket.io-client';

export function useSocket(): Socket {
  const socketRef = useRef(getSocket());

  useEffect(() => {
    connectSocket();
    return () => {
      disconnectSocket();
    };
  }, []);

  return socketRef.current;
}

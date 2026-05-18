'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useAuthStore } from '@/store/authStore';
import { getSocket, connectSocket, disconnectSocket } from '@/lib/socket';
import { locationsApi } from '@/lib/api';
import { useGeolocation } from '@/hooks/useGeolocation';
import type { LocationData } from '@/types';
import type { GeoPosition } from '@/lib/geolocation';

const MapView = dynamic(() => import('@/components/map/MapView'), { ssr: false });

const SHARING_KEY = 'gps_sharing';

function getDeviceId(): string {
  if (typeof window === 'undefined') return 'unknown';
  let id = localStorage.getItem('device_id');
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem('device_id', id);
  }
  return 'browser-' + id;
}

export default function MapPage() {
  const user = useAuthStore((s) => s.user);
  const [friendsPositions, setFriendsPositions] = useState<LocationData[]>([]);
  const [socketConnected, setSocketConnected] = useState(false);
  const socketRef = useRef(getSocket());
  const deviceId = useRef(getDeviceId());

  const handlePosition = useCallback((pos: GeoPosition) => {
    const socket = socketRef.current;
    if (!socket.connected) return;
    socket.emit('location:update', {
      latitude: pos.latitude,
      longitude: pos.longitude,
      accuracy: pos.accuracy,
      altitude: pos.altitude,
      speed: pos.speed,
      heading: pos.heading,
      timestamp: pos.timestamp,
      deviceId: deviceId.current,
    });
  }, []);

  const { position, error, isTracking, start, stop } = useGeolocation(deviceId.current, handlePosition);

  // Reprendre le partage automatiquement si actif avant le rechargement
  useEffect(() => {
    if (typeof window !== 'undefined' && localStorage.getItem(SHARING_KEY) === 'true') {
      start();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleToggle() {
    if (isTracking) {
      stop();
      localStorage.setItem(SHARING_KEY, 'false');
    } else {
      start();
      localStorage.setItem(SHARING_KEY, 'true');
    }
  }

  // Charger les positions initiales des amis
  useEffect(() => {
    locationsApi.friends().then((res) => {
      const data = res.data.data as Array<{
        user_id: string; device_id: string; latitude: number; longitude: number;
        accuracy: number | null; speed: number | null; recorded_at: string; display_name: string;
      }>;
      setFriendsPositions(data.map((d) => ({
        userId: d.user_id,
        deviceId: d.device_id,
        latitude: d.latitude,
        longitude: d.longitude,
        accuracy: d.accuracy ?? undefined,
        speed: d.speed ?? undefined,
        recordedAt: d.recorded_at,
        displayName: d.display_name,
      })));
    }).catch(() => { /* pas d'amis ou pas de positions */ });
  }, []);

  useEffect(() => {
    const socket = socketRef.current;
    connectSocket();

    socket.on('connect', () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));
    socket.on('connect_error', () => setSocketConnected(false));

    socket.on('location:updated', (data: LocationData) => {
      setFriendsPositions((prev) => {
        const idx = prev.findIndex((p) => p.userId === data.userId);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = data;
          return next;
        }
        return [...prev, data];
      });
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('connect_error');
      socket.off('location:updated');
      disconnectSocket();
    };
  }, []);

  return (
    <div className="flex flex-col h-full p-6 gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Carte</h1>
          <p className="text-gray-400 text-sm mt-0.5">Localisation en temps réel</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Badge online/offline basé sur le partage actif */}
          <span className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full font-medium ${
            isTracking && socketConnected
              ? 'bg-green-500/10 text-green-400 border border-green-500/20'
              : 'bg-gray-800 text-gray-500 border border-gray-700'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${
              isTracking && socketConnected ? 'bg-green-400 animate-pulse' : 'bg-gray-600'
            }`} />
            {isTracking && socketConnected ? 'En ligne' : 'Hors ligne'}
          </span>

          <button
            onClick={handleToggle}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              isTracking
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : 'bg-blue-600 hover:bg-blue-500 text-white'
            }`}
          >
            {isTracking ? '⏹ Arrêter le partage' : '▶ Partager ma position'}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {position && (
        <div className="flex gap-4 text-xs text-gray-400">
          <span>📍 {position.latitude.toFixed(5)}, {position.longitude.toFixed(5)}</span>
          {position.accuracy && <span>Précision : ±{Math.round(position.accuracy)}m</span>}
          {position.speed != null && <span>Vitesse : {Math.round(position.speed * 3.6)} km/h</span>}
        </div>
      )}

      <div className="flex-1 min-h-0 rounded-xl overflow-hidden border border-gray-800">
        <MapView
          myPosition={position}
          friendsPositions={friendsPositions}
          myName={user?.displayName ?? 'Moi'}
        />
      </div>

      <div className="text-xs text-gray-600 text-center">
        Carte © <a href="https://www.openstreetmap.org/copyright" className="underline">OpenStreetMap</a>
      </div>
    </div>
  );
}

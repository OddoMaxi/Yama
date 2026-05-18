'use client';

import { useState, useEffect, useCallback } from 'react';
import { startWatching, stopWatching, type GeoPosition } from '@/lib/geolocation';

interface GeolocationState {
  position: GeoPosition | null;
  error: string | null;
  isTracking: boolean;
}

export function useGeolocation(deviceId: string, onPosition?: (pos: GeoPosition) => void) {
  const [state, setState] = useState<GeolocationState>({
    position: null,
    error: null,
    isTracking: false,
  });

  const start = useCallback(() => {
    setState((s) => ({ ...s, isTracking: true, error: null }));
    startWatching(
      (pos) => {
        setState((s) => ({ ...s, position: pos }));
        onPosition?.(pos);
      },
      (err) => {
        setState((s) => ({ ...s, error: err, isTracking: false }));
      },
    );
  }, [onPosition]);

  const stop = useCallback(() => {
    stopWatching();
    setState((s) => ({ ...s, isTracking: false }));
  }, []);

  useEffect(() => {
    return () => stopWatching();
  }, []);

  return { ...state, start, stop, deviceId };
}

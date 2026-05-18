export interface GeoPosition {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  timestamp: number;
}

type PositionCallback = (pos: GeoPosition) => void;
type ErrorCallback = (err: string) => void;

let watchId: number | null = null;

export function startWatching(
  onPosition: PositionCallback,
  onError: ErrorCallback,
): void {
  if (!navigator.geolocation) {
    onError('La géolocalisation n\'est pas supportée par ce navigateur.');
    return;
  }

  if (watchId !== null) stopWatching();

  watchId = navigator.geolocation.watchPosition(
    (pos) => {
      onPosition({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
        altitude: pos.coords.altitude ?? undefined,
        speed: pos.coords.speed ?? undefined,
        heading: pos.coords.heading ?? undefined,
        timestamp: pos.timestamp,
      });
    },
    (err) => {
      switch (err.code) {
        case err.PERMISSION_DENIED:
          onError('Permission de géolocalisation refusée.');
          break;
        case err.POSITION_UNAVAILABLE:
          onError('Position non disponible.');
          break;
        case err.TIMEOUT:
          onError('Délai de géolocalisation dépassé.');
          break;
        default:
          onError('Erreur de géolocalisation.');
      }
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 5000,
    },
  );
}

export function stopWatching(): void {
  if (watchId !== null) {
    navigator.geolocation.clearWatch(watchId);
    watchId = null;
  }
}

export function getCurrentPosition(): Promise<GeoPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Géolocalisation non supportée'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          altitude: pos.coords.altitude ?? undefined,
          speed: pos.coords.speed ?? undefined,
          heading: pos.coords.heading ?? undefined,
          timestamp: pos.timestamp,
        }),
      (err) => reject(new Error(err.message)),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  });
}

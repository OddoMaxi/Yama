'use client';

import { useEffect, useRef } from 'react';
import type { GeoPosition } from '@/lib/geolocation';
import type { LocationData } from '@/types';

interface Props {
  myPosition: GeoPosition | null;
  friendsPositions: LocationData[];
  myName: string;
}

export default function MapView({ myPosition, friendsPositions, myName }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<import('leaflet').Map | null>(null);
  const myMarkerRef = useRef<import('leaflet').Marker | null>(null);
  const friendMarkersRef = useRef<Map<string, import('leaflet').Marker>>(new Map());

  useEffect(() => {
    if (typeof window === 'undefined' || !mapRef.current) return;

    let cancelled = false;
    let mapInstance: import('leaflet').Map | null = null;

    import('leaflet').then((L) => {
      if (cancelled || !mapRef.current) return;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((mapRef.current as any)._leaflet_id) return;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      mapInstance = L.map(mapRef.current).setView([48.8566, 2.3522], 13);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(mapInstance);

      mapInstanceRef.current = mapInstance;
    });

    return () => {
      cancelled = true;
      mapInstance?.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Met à jour ma position
  useEffect(() => {
    if (!myPosition || !mapInstanceRef.current) return;

    import('leaflet').then((L) => {
      const map = mapInstanceRef.current!;
      const latlng: [number, number] = [myPosition.latitude, myPosition.longitude];

      const myIcon = L.divIcon({
        html: `<div style="background:#3b82f6;width:14px;height:14px;border-radius:50%;border:3px solid white;box-shadow:0 0 0 2px #3b82f6;"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
        className: '',
      });

      if (myMarkerRef.current) {
        myMarkerRef.current.setLatLng(latlng);
      } else {
        myMarkerRef.current = L.marker(latlng, { icon: myIcon })
          .addTo(map)
          .bindPopup(`<b>Moi (${myName})</b>`);
        map.setView(latlng, 15);
      }
    });
  }, [myPosition, myName]);

  // Met à jour les positions des amis
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    import('leaflet').then((L) => {
      const map = mapInstanceRef.current!;

      friendsPositions.forEach((friend) => {
        const latlng: [number, number] = [friend.latitude, friend.longitude];
        const existing = friendMarkersRef.current.get(friend.userId);

        const friendIcon = L.divIcon({
          html: `<div style="background:#10b981;width:14px;height:14px;border-radius:50%;border:3px solid white;box-shadow:0 0 0 2px #10b981;"></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
          className: '',
        });

        if (existing) {
          existing.setLatLng(latlng);
        } else {
          const marker = L.marker(latlng, { icon: friendIcon })
            .addTo(map)
            .bindPopup(`<b>${friend.displayName ?? 'Ami'}</b>`);
          friendMarkersRef.current.set(friend.userId, marker);
        }
      });
    });
  }, [friendsPositions]);

  return (
    <div
      ref={mapRef}
      style={{ width: '100%', height: '100%', borderRadius: '0.75rem' }}
    />
  );
}

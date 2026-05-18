'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';
import { friendsApi } from '@/lib/api';
import type { Friend } from '@/types';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    friendsApi.list().then((r) => {
      const f = r.data.data as Array<{
        id: string; display_name: string; avatar_url: string | null;
        friendship_id: string; friendship_since: string;
      }>;
      setFriends(f.map((x) => ({
        id: x.id, displayName: x.display_name, avatarUrl: x.avatar_url,
        friendshipId: x.friendship_id, friendshipSince: x.friendship_since,
      })));
    }).catch(() => {});
    friendsApi.pending().then((r) => {
      setPendingCount((r.data.data as unknown[]).length);
    }).catch(() => {});
  }, []);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Bonjour, {user?.displayName} 👋</h1>
        <p className="text-gray-400 mt-1">Voici ton tableau de bord GPS</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <StatCard icon="👥" label="Amis" value={String(friends.length)} />
        <StatCard icon="🔔" label="Demandes reçues" value={String(pendingCount)} />
        <StatCard icon="📍" label="Carte" value="Disponible" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Mes amis</h2>
            <Link href="/dashboard/friends" className="text-blue-400 hover:text-blue-300 text-sm">
              Gérer →
            </Link>
          </div>
          {friends.length === 0 ? (
            <p className="text-gray-500 text-sm">Aucun ami. <Link href="/dashboard/friends" className="text-blue-400 underline">En ajouter ?</Link></p>
          ) : (
            <div className="space-y-2">
              {friends.slice(0, 4).map((f) => (
                <div key={f.id} className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold">
                    {f.displayName[0]?.toUpperCase()}
                  </div>
                  <span className="text-white text-sm">{f.displayName}</span>
                </div>
              ))}
              {friends.length > 4 && (
                <p className="text-gray-500 text-xs">+{friends.length - 4} autres</p>
              )}
            </div>
          )}
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Carte en temps réel</h2>
            <Link href="/dashboard/map" className="text-blue-400 hover:text-blue-300 text-sm">
              Ouvrir →
            </Link>
          </div>
          <p className="text-gray-500 text-sm">
            Partage ta position et vois celle de tes amis en temps réel sur la carte.
          </p>
          <Link
            href="/dashboard/map"
            className="mt-4 inline-block px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm rounded-lg transition-colors"
          >
            🗺️ Ouvrir la carte
          </Link>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
      <div className="flex items-center gap-3">
        <span className="text-2xl">{icon}</span>
        <div>
          <p className="text-gray-400 text-sm">{label}</p>
          <p className="text-white font-semibold text-lg">{value}</p>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect, useCallback } from 'react';
import { friendsApi, usersApi } from '@/lib/api';
import type { Friend } from '@/types';

interface PendingRequest {
  id: string;
  requesterId: string;
  displayName: string;
  avatarUrl: string | null;
  createdAt: string;
}

interface SearchResult {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

export default function FriendsPage() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [pending, setPending] = useState<PendingRequest[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [sentRequests, setSentRequests] = useState<Set<string>>(new Set());
  const [tab, setTab] = useState<'friends' | 'pending' | 'search'>('friends');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [friendsRes, pendingRes] = await Promise.all([
        friendsApi.list(),
        friendsApi.pending(),
      ]);
      const f = friendsRes.data.data as Array<{
        id: string; display_name: string; avatar_url: string | null;
        friendship_id: string; friendship_since: string;
      }>;
      setFriends(f.map((r) => ({
        id: r.id,
        displayName: r.display_name,
        avatarUrl: r.avatar_url,
        friendshipId: r.friendship_id,
        friendshipSince: r.friendship_since,
      })));
      const p = pendingRes.data.data as Array<{
        id: string; requester_id: string; display_name: string;
        avatar_url: string | null; created_at: string;
      }>;
      setPending(p.map((r) => ({
        id: r.id,
        requesterId: r.requester_id,
        displayName: r.display_name,
        avatarUrl: r.avatar_url,
        createdAt: r.created_at,
      })));
    } catch { /* ignore */ }
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (!searchQuery.trim()) { setSearchResults([]); return; }
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await usersApi.search(searchQuery);
        setSearchResults(res.data.data as SearchResult[]);
      } catch { setSearchResults([]); }
      setSearchLoading(false);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  async function handleSendRequest(userId: string) {
    try {
      await friendsApi.send(userId);
      setSentRequests((s) => new Set(s).add(userId));
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message ?? 'Erreur';
      alert(msg);
    }
  }

  async function handleRespond(requestId: string, action: 'accept' | 'reject') {
    try {
      await friendsApi.respond(requestId, action);
      await loadData();
    } catch { /* ignore */ }
  }

  async function handleRemove(friendshipId: string) {
    if (!confirm('Supprimer cet ami ?')) return;
    try {
      await friendsApi.remove(friendshipId);
      setFriends((f) => f.filter((fr) => fr.friendshipId !== friendshipId));
    } catch { /* ignore */ }
  }

  return (
    <div className="p-8 max-w-2xl">
      <h1 className="text-2xl font-bold text-white mb-6">Amis</h1>

      <div className="flex gap-1 bg-gray-900 p-1 rounded-lg mb-6 w-fit">
        {(['friends', 'pending', 'search'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === t ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            {t === 'friends' && `Mes amis${friends.length > 0 ? ` (${friends.length})` : ''}`}
            {t === 'pending' && `Demandes${pending.length > 0 ? ` (${pending.length})` : ''}`}
            {t === 'search' && 'Chercher'}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-gray-500 text-sm">Chargement...</p>
      ) : (
        <>
          {tab === 'friends' && (
            <div className="space-y-2">
              {friends.length === 0 ? (
                <p className="text-gray-500 text-sm">Aucun ami pour l&apos;instant. Utilise &quot;Chercher&quot; pour en ajouter.</p>
              ) : (
                friends.map((f) => (
                  <div key={f.id} className="flex items-center justify-between bg-gray-900 border border-gray-800 rounded-xl px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={f.displayName} />
                      <div>
                        <p className="text-white font-medium">{f.displayName}</p>
                        <p className="text-gray-500 text-xs">
                          Amis depuis {new Date(f.friendshipSince).toLocaleDateString('fr')}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemove(f.friendshipId)}
                      className="text-gray-600 hover:text-red-400 text-sm transition-colors"
                    >
                      Retirer
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'pending' && (
            <div className="space-y-2">
              {pending.length === 0 ? (
                <p className="text-gray-500 text-sm">Aucune demande en attente.</p>
              ) : (
                pending.map((r) => (
                  <div key={r.id} className="flex items-center justify-between bg-gray-900 border border-gray-800 rounded-xl px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={r.displayName} />
                      <div>
                        <p className="text-white font-medium">{r.displayName}</p>
                        <p className="text-gray-500 text-xs">{new Date(r.createdAt).toLocaleDateString('fr')}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRespond(r.id, 'accept')}
                        className="px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white text-sm rounded-lg transition-colors"
                      >
                        Accepter
                      </button>
                      <button
                        onClick={() => handleRespond(r.id, 'reject')}
                        className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded-lg transition-colors"
                      >
                        Refuser
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'search' && (
            <div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Chercher par nom ou email..."
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 transition-colors mb-4"
              />
              <div className="space-y-2">
                {searchLoading && <p className="text-gray-500 text-sm">Recherche...</p>}
                {!searchLoading && searchQuery && searchResults.length === 0 && (
                  <p className="text-gray-500 text-sm">Aucun résultat.</p>
                )}
                {searchResults.map((u) => (
                  <div key={u.id} className="flex items-center justify-between bg-gray-900 border border-gray-800 rounded-xl px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={u.displayName} />
                      <p className="text-white font-medium">{u.displayName}</p>
                    </div>
                    <button
                      onClick={() => handleSendRequest(u.id)}
                      disabled={sentRequests.has(u.id)}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm rounded-lg transition-colors"
                    >
                      {sentRequests.has(u.id) ? 'Envoyée ✓' : 'Ajouter'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold text-white shrink-0">
      {name[0]?.toUpperCase()}
    </div>
  );
}

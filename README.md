# Yama — Realtime GPS Platform

Plateforme de géolocalisation en temps réel combinant partage de position smartphone, géolocalisation sociale, tracking GPS véhicules et intégration future de trackers BLE/GPS autonomes.

## Stack

- **Backend** — Node.js, Express, TypeScript, PostgreSQL, Socket.IO, JWT
- **Frontend** — Next.js 16, TypeScript, TailwindCSS, Leaflet, Zustand

## Structure

```
Yama/
├── backend/    — API REST + WebSocket temps réel
└── frontend/   — Interface web Next.js
```

## Lancer en développement

### Backend
```bash
cd backend
npm install
cp .env.example .env   # puis remplis les variables
npm run db:migrate
npm run dev
```

### Frontend
```bash
cd frontend
npm install
# créer .env.local avec NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
npm run dev
```

## Déploiement

Voir `backend/deploy/GUIDE.md` pour le guide complet de déploiement sur VPS.

#!/bin/bash
# Déploiement backend — à lancer depuis /var/www/gps-backend
set -e

echo "=== Build backend ==="
npm install --omit=dev
npm run build

echo "=== Migrations ==="
npm run db:migrate

echo "=== Redémarrage PM2 ==="
pm2 reload gps-backend || pm2 start /var/www/ecosystem.config.js --only gps-backend --env production

echo "=== Backend déployé ==="

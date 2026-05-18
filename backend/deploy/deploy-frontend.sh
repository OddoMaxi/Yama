#!/bin/bash
# Déploiement frontend — à lancer depuis /var/www/gps-frontend
set -e

echo "=== Build frontend ==="
npm install --omit=dev
npm run build

echo "=== Redémarrage PM2 ==="
pm2 reload gps-frontend || pm2 start /var/www/ecosystem.config.js --only gps-frontend --env production

echo "=== Frontend déployé ==="

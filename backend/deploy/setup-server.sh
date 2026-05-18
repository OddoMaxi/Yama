#!/bin/bash
# Script d'installation du serveur — Ubuntu 22.04
# Lance en root : bash setup-server.sh

set -e

echo "=== 1. Mise à jour du système ==="
apt update && apt upgrade -y

echo "=== 2. Installation Node.js 20 ==="
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs

echo "=== 3. Installation PM2 ==="
npm install -g pm2

echo "=== 4. Installation Nginx ==="
apt install -y nginx
systemctl enable nginx

echo "=== 5. Installation PostgreSQL ==="
apt install -y postgresql postgresql-contrib
systemctl enable postgresql

echo "=== 6. Installation Git ==="
apt install -y git

echo "=== 7. Création des dossiers ==="
mkdir -p /var/www/gps-backend
mkdir -p /var/www/gps-frontend
mkdir -p /var/log/pm2

echo "=== 8. Configuration PostgreSQL ==="
# Change le mot de passe postgres (remplace TONMOTDEPASSE)
sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'TONMOTDEPASSE';"
sudo -u postgres psql -c "CREATE DATABASE gps_platform;"

echo "=== Installation terminée ==="
echo "Node.js : $(node --version)"
echo "npm     : $(npm --version)"
echo "PM2     : $(pm2 --version)"
echo "Nginx   : $(nginx -v 2>&1)"

# Guide de déploiement — GPS Platform (Hostinger VPS)

## Prérequis
- VPS Hostinger avec Ubuntu 22.04
- Accès SSH root
- IP du serveur (ex: 185.x.x.x)

---

## ÉTAPE 1 — Connexion SSH

```bash
ssh root@TON_IP_VPS
```

---

## ÉTAPE 2 — Installation du serveur

```bash
curl -o setup.sh https://raw.githubusercontent.com/.../setup-server.sh
# Ou copie le contenu de deploy/setup-server.sh et colle-le

bash setup-server.sh
```

**Important** : dans le script, remplace `TONMOTDEPASSE` par ton mot de passe PostgreSQL.

---

## ÉTAPE 3 — Uploader le code

### Option A — Git (recommandé si tu as un repo)
```bash
cd /var/www
git clone TON_REPO_URL gps-backend
git clone TON_REPO_FRONTEND_URL gps-frontend
```

### Option B — SCP depuis ton PC Windows
```bash
# Depuis PowerShell sur ton PC :
scp -r C:\Users\HP\Documents\gps\* root@TON_IP:/var/www/gps-backend/
scp -r C:\Users\HP\Documents\gps-web\* root@TON_IP:/var/www/gps-frontend/
```

---

## ÉTAPE 4 — Configurer les variables d'environnement

### Backend
```bash
nano /var/www/gps-backend/.env
```

Contenu (adapte les valeurs) :
```
NODE_ENV=production
PORT=3000
API_PREFIX=/api/v1

DB_HOST=localhost
DB_PORT=5432
DB_NAME=gps_platform
DB_USER=postgres
DB_PASSWORD=TONMOTDEPASSE
DB_POOL_MIN=2
DB_POOL_MAX=10
DB_SSL=false

JWT_ACCESS_SECRET=GENERE_UN_SECRET_FORT_32_CHARS_MIN
JWT_REFRESH_SECRET=GENERE_UN_AUTRE_SECRET_FORT_32_CHARS_MIN
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

CORS_ORIGINS=http://TON_IP

RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

SOCKET_PING_INTERVAL=25000
SOCKET_PING_TIMEOUT=60000

LOCATION_HISTORY_DAYS=30
```

### Frontend
```bash
nano /var/www/gps-frontend/.env.local
```

Contenu :
```
NEXT_PUBLIC_API_URL=http://TON_IP/api/v1
NEXT_PUBLIC_SOCKET_URL=http://TON_IP
```

---

## ÉTAPE 5 — Déployer le backend

```bash
cd /var/www/gps-backend
bash deploy/deploy-backend.sh
```

---

## ÉTAPE 6 — Déployer le frontend

```bash
cd /var/www/gps-frontend
bash deploy/deploy-frontend.sh
```

---

## ÉTAPE 7 — Configurer Nginx

```bash
# Copier la config
cp /var/www/gps-backend/deploy/nginx.conf /etc/nginx/sites-available/gps

# Activer le site
ln -s /etc/nginx/sites-available/gps /etc/nginx/sites-enabled/gps

# Désactiver le site par défaut
rm -f /etc/nginx/sites-enabled/default

# Tester la config
nginx -t

# Recharger Nginx
systemctl reload nginx
```

---

## ÉTAPE 8 — Copier l'ecosystem PM2

```bash
cp /var/www/gps-backend/deploy/ecosystem.config.js /var/www/ecosystem.config.js
```

---

## ÉTAPE 9 — Démarrer PM2 au boot

```bash
pm2 startup
# Copie et exécute la commande affichée

pm2 save
```

---

## ÉTAPE 10 — Vérification

```bash
# Status des processus
pm2 status

# Test backend
curl http://localhost:3000/health

# Test via Nginx
curl http://TON_IP/health

# Logs en live
pm2 logs
```

---

## Commandes utiles

```bash
pm2 status                    # état des apps
pm2 logs gps-backend          # logs backend
pm2 logs gps-frontend         # logs frontend
pm2 restart gps-backend       # redémarrer backend
pm2 restart gps-frontend      # redémarrer frontend
systemctl status nginx        # état Nginx
tail -f /var/log/nginx/gps-error.log  # logs Nginx
```

---

## Sécurité minimale

```bash
# Firewall
ufw allow 22    # SSH
ufw allow 80    # HTTP
ufw allow 443   # HTTPS (futur)
ufw --force enable

# Ne jamais exposer les ports 3000, 3001, 5432 directement
ufw deny 3000
ufw deny 3001
ufw deny 5432
```

---

## Quand tu auras un domaine

1. Pointe le domaine vers l'IP du VPS (record A)
2. Remplace `server_name _;` par `server_name tondomaine.com;` dans nginx.conf
3. Installe Certbot pour le SSL :
```bash
apt install certbot python3-certbot-nginx -y
certbot --nginx -d tondomaine.com
```

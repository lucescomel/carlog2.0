# Carlog : déploiement sur O2Switch

Décrit ce que contient le dépôt. Les points marqués « à confirmer » dépendent du serveur, qui n'a pas été consulté lors de la dernière mise à jour (2027-01-01).

## 1. Vue d'ensemble

```
Navigateur
  └─> Apache, carlog.lucescomel.fr
        ├─ fichiers statiques du frontend
        └─ /api/* ─> .htaccess ─> proxy.php ─> Node.js, 127.0.0.1:3001 (PM2) ─> MySQL

push ou fusion sur main
  ├─ si frontend/** change : GitHub Actions ─> build Vite ─> FTP
  └─ cron cPanel, toutes les 5 min : deploy.sh ─> git pull ─> pm2 restart carlog-api
```

Toute fusion sur `main` redémarre donc le backend, même pour de la documentation (cron à confirmer).

## 2. Première installation

Prérequis : Node.js ≥ 18 via nvm (`deploy.sh` charge `~/.nvm`), PM2 (`npm install -g pm2`), et un accès SSH. Si le port 22 ne répond pas, vérifier dans cPanel que l'adresse IP du poste est autorisée.

```bash
# deploy.sh attend le dépôt à cet emplacement
mkdir -p ~/carlog && git clone https://github.com/lucescomel/carlog2.0.git ~/carlog/carlog2.0
cd ~/carlog/carlog2.0
npm ci --omit=dev --prefix backend
cp backend/.env.example backend/.env   # puis remplir les valeurs
```

Créer la base et l'utilisateur dans cPanel, puis importer le schéma :

```bash
mysql -u <user> -p <base> < database/schema.sql
```

En production : `NODE_ENV=production`, `FRONTEND_URL=https://carlog.lucescomel.fr`, et deux secrets JWT différents.

## 3. Backend : PM2

Deux pièges dans la configuration actuelle :

- `ecosystem.config.js` déclare `cwd: /home/wubo8435/carlog`, alors que `deploy.sh` utilise `~/carlog/carlog2.0`. Le `cwd` doit être le dossier qui contient `backend/`.
- `dotenv` lit `.env` dans le dossier de lancement, pas à côté de `app.js`. Avec PM2, le fichier doit donc être dans le `cwd`, ou le `cwd` doit être `backend/`.

L'emplacement réellement utilisé sur le serveur est à confirmer avant de corriger ces chemins.

```bash
pm2 start ecosystem.config.js --env production
pm2 save                 # mémorise la liste des processus
pm2 status
pm2 logs carlog-api
```

Après un redémarrage du serveur, PM2 ne relance rien seul sans configuration. Sur un hébergement mutualisé sans `pm2 startup`, une tâche cron `@reboot` qui charge nvm puis lance `pm2 resurrect` remplit ce rôle (à confirmer).

Cron cPanel du déploiement, toutes les 5 minutes ; journal dans `~/logs/deploy.log` :

```
*/5 * * * * /bin/bash $HOME/carlog/carlog2.0/deploy.sh
```

## 4. Frontend : GitHub Actions et FTP

`.github/workflows/deploy-frontend.yml` construit `frontend/` et envoie `dist/` dans `/carlog.lucescomel.fr/`. Le build inclut `.htaccess` et `proxy.php`, placés dans `frontend/public/`.

Secrets du dépôt : `FTP_HOST`, `FTP_USER`, `FTP_PASS`. Les anciens fichiers du serveur ne sont pas supprimés.

## 5. Dépannage : `/api` renvoie 502

`Backend unavailable` signifie que `proxy.php` ne joint pas Node sur le port 3001. Diagnostic sans rien modifier, sauf que `pm2` démarre son démon s'il est arrêté :

```bash
pm2 status
pm2 logs carlog-api --lines 100 --nostream
tail -50 ~/logs/deploy.log
```

| Constat | Piste |
|---|---|
| Liste PM2 vide | Serveur redémarré : `pm2 resurrect`, ou démarrage du § 3 |
| Statut `errored`, erreur MySQL | `.env` non lu (§ 3), identifiants ou base. Le backend s'arrête si MySQL est injoignable au démarrage, et PM2 abandonne après 10 essais |
| Script introuvable | `cwd` incorrect (§ 3) |

Vérification après relance : `https://carlog.lucescomel.fr/api/auth/me` doit renvoyer 401 `Token manquant`.

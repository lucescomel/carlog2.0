# Carlog : déploiement sur O2Switch

Décrit ce que contient le dépôt. Serveur consulté en lecture le 2027-01-01.

## 1. Vue d'ensemble

```
Navigateur
  └─> Apache, carlog.lucescomel.fr
        ├─ fichiers statiques du frontend
        └─ /api/*
             ├─ si api/.htaccess existe : Passenger ─> passenger.cjs ─> MySQL
             └─ sinon : proxy.php ─> PM2, 127.0.0.1:3001 ─> MySQL

push ou fusion sur main
  ├─ si frontend/** change : GitHub Actions ─> CI ─> build Vite ─> FTP
  └─ cron cPanel, toutes les 5 min : deploy.sh ─> git ─> npm si besoin ─> relance
```

Passenger est la cible : l'hébergeur démarre et relance l'application seul. PM2 reste la solution de repli. Toute fusion sur `main` relance le backend, même pour de la documentation.

**État au 2027-01-01 : la production tourne sous Passenger.** PM2 est encore démarré, en repli, mais ne reçoit plus de requêtes publiques.

## 2. Première installation

Prérequis : Node.js ≥ 18 via nvm (`deploy.sh` charge `~/.nvm`) et un accès SSH. PM2 (`npm install -g pm2`) ne sert qu'au repli. Si le port 22 ne répond pas, vérifier dans cPanel que l'adresse IP du poste est autorisée.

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

## 3. Backend

### Basculer vers Passenger

Fait le 2027-01-01, sauf l'étape 4. À conserver pour une réinstallation.

Prérequis : `passenger.cjs`, `deploy.sh` et le nouveau `frontend/public/.htaccess` sont fusionnés sur `main`, le workflow du frontend a réussi, `~/public_html/carlog.lucescomel.fr/.htaccess` mentionne Passenger et `~/carlog/carlog2.0/passenger.cjs` existe sur le serveur. PM2 continue de servir l'API tant que l'étape 2 n'est pas faite.

1. Dans cPanel → Tâches cron, remplacer `/home/wubo8435/deploy.sh` par le script versionné :

   ```
   */5 * * * * /bin/bash $HOME/carlog/carlog2.0/deploy.sh
   ```

2. Dans cPanel → Setup Node.js App → Create Application :

   | Champ | Valeur |
   |---|---|
   | Node.js version | 22 |
   | Application mode | Production |
   | Application root | `carlog/carlog2.0` |
   | Application URL | `carlog.lucescomel.fr` / `api` |
   | Application startup file | `passenger.cjs` |

   Équivalent en SSH : `cloudlinux-selector create --json --interpreter nodejs --domain carlog.lucescomel.fr --app-root carlog/carlog2.0 --app-uri api --version 22.24.0 --app-mode production --startup-file passenger.cjs`.

   Ne pas lancer « Run NPM Install » : les dépendances sont dans `backend/node_modules`, gérées par `deploy.sh`. Ne pas saisir de variables : elles viennent de `backend/.env`.

   L'URL doit être `api`, pas la racine : le déploiement FTP réécrit le `.htaccess` racine et effacerait la configuration de Passenger.

3. Vérifier que `https://carlog.lucescomel.fr/api/auth/me` renvoie 401 `Token manquant`, que la connexion fonctionne, et que Passenger sert bien l'application :

   ```bash
   ps -u "$USER" -o args | grep 'Passenger NodeApp.*carlog'
   ```

4. Après quelques jours sans incident, retirer PM2 :

   ```bash
   pm2 delete carlog-api && pm2 save --force && pm2 kill
   ```

### Revenir à PM2

1. Détruire l'application dans cPanel → Setup Node.js App.
2. Supprimer ou vider `~/public_html/carlog.lucescomel.fr/api/.htaccess` s'il reste : `/api` repasse par `proxy.php`.
3. Si PM2 a été arrêté, depuis `~/carlog/carlog2.0` : `pm2 start ecosystem.config.js --env production`.

`ecosystem.config.js` est modifié à la main sur le serveur (`cwd`). Le changer dans le dépôt bloquerait `git merge` dans `deploy.sh` tant que cette modification locale existe.

### Fonctionnement de deploy.sh

- Journal dans `~/logs/deploy.log`, dernier commit déployé dans `tmp/deployed-commit`.
- Un déploiement en échec est signalé par `ERREUR` et retenté toutes les 5 minutes.
- Il relance Passenger avec `tmp/restart.txt`, et PM2 si son démon tourne encore. Passenger prend le fichier en compte à la requête suivante, après une dizaine de secondes (13 s mesurées).
- Pour forcer un déploiement complet : supprimer `tmp/deployed-commit`.

## 4. CI/CD : GitHub Actions

| Workflow | Déclenchement | Rôle |
|---|---|---|
| `ci.yml` | chaque PR, chaque push sur `main` | tests du backend, lint et build du frontend |
| `deploy-frontend.yml` | push sur `main` modifiant `frontend/**`, ou relance manuelle | CI, build, envoi FTP, puis contrôle du site |

- Le frontend n'est envoyé que si la CI réussit. Un second essai est fait si le FTP coupe la connexion, et le workflow échoue si le site ne sert pas la nouvelle version.
- **Le backend n'attend pas la CI** : `deploy.sh` déploie tout nouveau commit de `main` en 5 minutes au plus. Il faut donc attendre que la CI de la PR soit verte avant de fusionner.
- Un push sur une autre branche ne déploie rien.

Le build est envoyé dans `/public_html/carlog.lucescomel.fr/`, la racine web déclarée dans cPanel. Il inclut `.htaccess` et `proxy.php`, placés dans `frontend/public/`. L'ancien dossier `~/carlog.lucescomel.fr`, utilisé par erreur jusqu'à la PR 2, n'est pas servi.

Secrets du dépôt : `FTP_HOST`, `FTP_USER`, `FTP_PASS`. Les anciens fichiers du serveur ne sont pas supprimés.

## 5. Dépannage

Journaux : `tail -50 ~/logs/deploy.log`, et `pm2 logs carlog-api --lines 100 --nostream` sous PM2.

| Constat | Piste |
|---|---|
| 502 `Backend unavailable` | Réponse de `proxy.php` : Passenger n'est pas actif et PM2 est arrêté. Relancer PM2 (§ 3) |
| Page d'erreur Passenger | L'application ne démarre pas : `backend/.env`, MySQL ou dépendances. Le backend s'arrête si MySQL est injoignable au démarrage |
| 404 `Route introuvable` sur toutes les routes | Préfixe `/api` retiré avant l'application : vérifier `PassengerBaseURI`, puis revenir à PM2 |
| `ERREUR` dans `deploy.log` | Lire les lignes précédentes : réseau, modification locale, npm ou syntaxe |
| Ancien code servi | `touch ~/carlog/carlog2.0/tmp/restart.txt` |

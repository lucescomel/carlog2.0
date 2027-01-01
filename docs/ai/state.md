# État du projet

Mis à jour le 2027-01-01 par Claude Code.

## Objectif

Garder Carlog en ligne sur carlog.lucescomel.fr, d'abord pour l'usage personnel de Luc. Étape en cours : rétablir l'API de production, puis fiabiliser le code avant toute nouvelle fonction.

## État actuel

### Vérifié le 2027-01-01

- **L'API de production ne répond pas** : `/api/*` renvoie 502, rien n'écoute sur `127.0.0.1:3001`. La page d'accueil s'affiche, mais la connexion est impossible. La fusion de la PR 1 ne l'a pas relancée.
- **Cause, lue sur le serveur** : le démon PM2 n'existe plus et rien ne le relance. Le cron exécute `~/deploy.sh`, une ancienne copie sans chargement de nvm : `pm2 : commande introuvable`, puis « Déploiement terminé » malgré l'échec. Le cron met bien à jour le code.
- Le serveur n'a pas redémarré depuis janvier 2026 et le dernier démarrage journalisé (2026-03-13) avait joint MySQL.
- Les deux autres applications Node du compte tournent avec Passenger, pas avec PM2.
- Tableau de bord corrigé sur la branche `fix/fiabilisation-carlog` : véhicules partagés inclus, véhicules supprimés exclus. Requêtes contrôlées sur SQLite, pas sur MySQL.
- `npm test` (authentification, droits d'accès, tableau de bord), `npm run lint` et `npm run build` réussissent en local.
- `DEPLOY.md` décrit maintenant le déploiement du dépôt : FTP, `deploy.sh`, `proxy.php`.
- Le dépôt du serveur est dans `~/carlog/carlog2.0`. `ecosystem.config.js` y est modifié à la main pour corriger `cwd` : changer ce fichier dans le dépôt bloquerait le `git pull` du cron.

### Lu dans le code, non exécuté

- Les alertes d'entretien listent les lignes ayant un `next_mileage`, sans comparer au kilométrage du véhicule.
- `dotenv` lit `.env` dans le dossier de lancement : un `.env` identique existe donc à plusieurs emplacements sur le serveur.

### Supposé

- Le démon PM2 a été tué par l'hébergeur : son journal s'arrête sans message de fin. Date inconnue.

## Décisions

### Décidé

- 2027-01-01 : équiper le dépôt de la mémoire partagée de memoryHub.
- 2027-01-01 : garder Carlog en ligne, Luc étant l'utilisateur prioritaire.
- 2027-01-01 : le tableau de bord inclut les véhicules partagés et exclut les véhicules supprimés.
- 2027-01-01 : ordre des travaux : API, `DEPLOY.md`, puis ESLint et tests, avant toute nouvelle fonction.

### Recommandé, non validé

- Relancer l'API avec PM2 pour rétablir le service, puis passer à Passenger, qui relance l'application seul.
- Comparer `next_mileage` au kilométrage du véhicule dans les alertes, avec un seuil à choisir par Luc.

## Prochaine action

Avec l'accord de Luc, relancer l'API depuis `~/carlog/carlog2.0` (`pm2 start ecosystem.config.js --env production`) et vérifier que `/api/auth/me` renvoie 401. Ensuite, préparer le passage à Passenger.

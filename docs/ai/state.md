# État du projet

Mis à jour le 2027-01-01 par Claude Code.

## Objectif

Garder Carlog en ligne sur carlog.lucescomel.fr, d'abord pour l'usage personnel de Luc. Étape en cours : fiabiliser l'hébergement et le code avant toute nouvelle fonction.

## État actuel

### Vérifié le 2027-01-01

- **API de production rétablie** avec PM2 le 2027-01-01 à 14:40, sur le commit `dba8974` : `/api/auth/me` renvoie 401 et une connexion avec un compte inexistant est refusée après lecture de MySQL. Connexion avec un vrai compte non testée.
- **La panne peut revenir** : le démon PM2 avait disparu et rien ne le relance. Le cron exécute `~/deploy.sh`, une ancienne copie sans chargement de nvm : `pm2 : commande introuvable`, puis « Déploiement terminé » malgré l'échec. Le cron met bien à jour le code.
- Le serveur n'a pas redémarré depuis janvier 2026 : ce n'est pas la cause de la panne.
- Les deux autres applications Node du compte tournent avec Passenger, pas avec PM2.
- Tableau de bord corrigé sur la branche `fix/fiabilisation-carlog` : véhicules partagés inclus, véhicules supprimés exclus. Requêtes contrôlées sur SQLite, pas sur MySQL.
- `npm test` (authentification, droits d'accès, tableau de bord), `npm run lint` et `npm run build` réussissent en local.
- `DEPLOY.md` décrit maintenant le déploiement du dépôt : FTP, `deploy.sh`, `proxy.php`.
- Le dépôt du serveur est dans `~/carlog/carlog2.0`. `ecosystem.config.js` y est modifié à la main pour corriger `cwd` : changer ce fichier dans le dépôt bloquerait le `git pull` du cron.

### Lu dans le code, non exécuté

- Les alertes d'entretien listent les lignes ayant un `next_mileage`, sans comparer au kilométrage du véhicule.
- `dotenv` lit `.env` dans le dossier de lancement : un `.env` identique existe donc à plusieurs emplacements sur le serveur.

### Supposé

- L'ancien démon PM2 a été tué par l'hébergeur : son journal s'arrête sans message de fin. Date inconnue.

## Décisions

### Décidé

- 2027-01-01 : équiper le dépôt de la mémoire partagée de memoryHub.
- 2027-01-01 : garder Carlog en ligne, Luc étant l'utilisateur prioritaire.
- 2027-01-01 : le tableau de bord inclut les véhicules partagés et exclut les véhicules supprimés.
- 2027-01-01 : relancer l'API avec PM2 pour rétablir le service.
- 2027-01-01 : ordre des travaux : API, `DEPLOY.md`, puis ESLint et tests, avant toute nouvelle fonction.

### Recommandé, non validé

- Passer de PM2 à Passenger, qui relance l'application seul.
- Comparer `next_mileage` au kilométrage du véhicule dans les alertes, avec un seuil à choisir par Luc.

## Prochaine action

Si Luc valide Passenger : préparer une PR qui adapte le démarrage, `.htaccess` et `deploy.sh` (relance par `tmp/restart.txt`), en s'inspirant de `boutieres-loisirs`, qui utilise déjà ce montage sur le même compte. Prévoir le retour à PM2 et `proxy.php` en cas d'échec.

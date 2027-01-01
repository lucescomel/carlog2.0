# État du projet

Mis à jour le 2027-01-01 par Claude Code.

## Objectif

Garder Carlog en ligne sur carlog.lucescomel.fr, d'abord pour l'usage personnel de Luc. Étape en cours : rétablir l'API de production, puis fiabiliser le code avant toute nouvelle fonction.

## État actuel

### Vérifié le 2027-01-01

- **L'API de production ne répond pas** : `/api/*` renvoie 502, rien n'écoute sur `127.0.0.1:3001`. La page d'accueil s'affiche, mais la connexion est impossible. La fusion de la PR 1 ne l'a pas relancée.
- Le serveur n'a pas pu être consulté : SSH expire sur le port 22 depuis le poste de Luc.
- Tableau de bord corrigé sur la branche `fix/fiabilisation-carlog` : véhicules partagés inclus, véhicules supprimés exclus. Requêtes contrôlées sur SQLite, pas sur MySQL.
- `npm test` (authentification, droits d'accès, tableau de bord), `npm run lint` et `npm run build` réussissent en local.
- `DEPLOY.md` décrit maintenant le déploiement du dépôt : FTP, `deploy.sh`, `proxy.php`.
- Chemins différents, non corrigés : `ecosystem.config.js` vise `~/carlog`, `deploy.sh` vise `~/carlog/carlog2.0`.

### Lu dans le code, non exécuté

- Les alertes d'entretien listent les lignes ayant un `next_mileage`, sans comparer au kilométrage du véhicule.
- `dotenv` lit `.env` dans le dossier de lancement : avec le `cwd` de `ecosystem.config.js`, `backend/.env` n'est pas lu.

### Supposé

- Le processus PM2 est arrêté ou échoue au démarrage (redémarrage du serveur, MySQL injoignable, `.env` ou `cwd` incorrect).
- Le cron qui lance `deploy.sh` est actif.

## Décisions

### Décidé

- 2027-01-01 : équiper le dépôt de la mémoire partagée de memoryHub.
- 2027-01-01 : garder Carlog en ligne, Luc étant l'utilisateur prioritaire.
- 2027-01-01 : le tableau de bord inclut les véhicules partagés et exclut les véhicules supprimés.
- 2027-01-01 : ordre des travaux : API, `DEPLOY.md`, puis ESLint et tests, avant toute nouvelle fonction.

### Recommandé, non validé

- Aligner les chemins de `ecosystem.config.js` et `deploy.sh` une fois l'emplacement réel connu.
- Comparer `next_mileage` au kilométrage du véhicule dans les alertes, avec un seuil à choisir par Luc.

## Prochaine action

Obtenir un accès au serveur (Terminal de cPanel, ou IP autorisée pour SSH), puis suivre le § 5 de `DEPLOY.md` pour trouver pourquoi rien n'écoute sur le port 3001. Ne rien redémarrer avant d'avoir lu les journaux.

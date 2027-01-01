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
- PR 2 fusionnée, mais pas encore active en production. Backend : code à jour (`e691fc6`), processus **non redémarré**, donc correction du tableau de bord (véhicules partagés inclus, supprimés exclus) inactive. Frontend : le workflow l'a envoyé dans `~/carlog.lucescomel.fr`, alors que le site est servi depuis `~/public_html/carlog.lucescomel.fr`. Chemin corrigé sur `feat/passenger`. Requêtes contrôlées sur SQLite, pas sur MySQL.
- `npm test` (authentification, droits d'accès, tableau de bord), `npm run lint` et `npm run build` réussissent en local.
- `DEPLOY.md` décrit maintenant le déploiement du dépôt : FTP, `deploy.sh`, `proxy.php`.
- Le dépôt du serveur est dans `~/carlog/carlog2.0`. `ecosystem.config.js` y est modifié à la main pour corriger `cwd` : changer ce fichier dans le dépôt bloquerait le `git pull` du cron.
- **Passage à Passenger préparé** sur la branche `feat/passenger`, sans toucher au serveur. Testés en local : routage sur Apache, démarrage de `passenger.cjs`, succès et échecs de `deploy.sh`. Non testé : Passenger lui-même.

### Lu dans le code, non exécuté

- Les alertes d'entretien listent les lignes ayant un `next_mileage`, sans comparer au kilométrage du véhicule.

### Supposé

- L'ancien démon PM2 a été tué par l'hébergeur : son journal s'arrête sans message de fin. Date inconnue.
- Passenger transmet l'URL complète, préfixe `/api` compris : à contrôler lors de la bascule.

## Décisions

### Décidé

- 2027-01-01 : équiper le dépôt de la mémoire partagée de memoryHub.
- 2027-01-01 : garder Carlog en ligne, Luc étant l'utilisateur prioritaire.
- 2027-01-01 : le tableau de bord inclut les véhicules partagés et exclut les véhicules supprimés.
- 2027-01-01 : relancer l'API avec PM2 pour rétablir le service.
- 2027-01-01 : préparer le passage à Passenger dans une PR, pour que l'hébergeur relance l'application seul.
- 2027-01-01 : ordre des travaux : API, `DEPLOY.md`, puis ESLint et tests, avant toute nouvelle fonction.

### Recommandé, non validé

- Comparer `next_mileage` au kilométrage du véhicule dans les alertes, avec un seuil à choisir par Luc.

## Prochaine action

Redémarrer le backend (`pm2 restart carlog-api`) avec l'accord de Luc pour activer la PR 2. Après fusion de la PR 3 par Luc, faire la bascule selon le § 3 de `DEPLOY.md` : cron, création de l'application dans cPanel, vérification. PM2 reste actif pendant la bascule et sert de repli.

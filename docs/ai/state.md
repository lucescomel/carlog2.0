# État du projet

Mis à jour le 2027-01-01 par Claude Code.

## Objectif

Garder Carlog en ligne sur carlog.lucescomel.fr, d'abord pour l'usage personnel de Luc. Étape en cours : confirmer la stabilité sous Passenger, puis choisir la suite.

## État actuel

### Vérifié le 2027-01-01

- **API de production en ligne sous Passenger** (Node 22, application `carlog/carlog2.0` montée sur `/api`) : 401 sans jeton, connexion refusée pour un compte inexistant, routes inconnues en 404, relance par `tmp/restart.txt` en 13 s. Connexion avec un vrai compte non testée.
- PM2 tourne encore en repli sur le port 3001, sans trafic public.
- PR 2 et 3 actives en production : tableau de bord corrigé (véhicules partagés inclus, supprimés exclus), dont les requêtes s'exécutent sur le MySQL de production.
- Le cron exécute `deploy.sh` depuis le dépôt. Sauvegarde de l'ancienne crontab : `~/crontab.avant-passenger.bak`.
- Le workflow envoie le frontend dans `~/public_html/carlog.lucescomel.fr`. Son premier essai a échoué sur une coupure réseau (`ECONNRESET`), le second a réussi.
- `npm test`, `npm run lint` et `npm run build` réussissent en local. Le frontend n'a pas de tests.
- `ecosystem.config.js` est modifié à la main sur le serveur : changer ce fichier dans le dépôt bloquerait `deploy.sh`.
- PR 5 en production : alertes limitées aux échéances proches, CI sur chaque PR, frontend envoyé seulement si la CI réussit.
- `main` est protégée : PR obligatoire, contrôles « Tests du backend » et « Lint et build du frontend » requis, administrateurs compris.
- Mode sombre prêt sur `feat/mode-sombre`, à fusionner : suit le système par défaut, bouton dans la barre du haut et choix dans le profil. Contrôlé dans un navigateur avec une API factice, contrastes d'au moins 4,5:1 mesurés dans les deux thèmes.
- Sur mobile, un montant comme « 312,40 € » dépasse de sa carte au tableau de bord.
- Les fichiers `.env` de Carlog sont en 600 sur le serveur.

### Lu dans le code, non exécuté

- Le kilométrage d'un véhicule augmente avec les dépenses et les entretiens, pas avec les trajets : les alertes dépendent de sa mise à jour.
- Une échéance reste en alerte après l'entretien suivant, tant que l'ancienne ligne garde sa date ou son kilométrage.

### Supposé

- L'ancien démon PM2, disparu à une date inconnue, a été tué par l'hébergeur.

## Décisions

### Décidé

- 2027-01-01 : équiper le dépôt de la mémoire partagée de memoryHub.
- 2027-01-01 : garder Carlog en ligne, Luc étant l'utilisateur prioritaire.
- 2027-01-01 : le tableau de bord inclut les véhicules partagés et exclut les véhicules supprimés.
- 2027-01-01 : relancer l'API avec PM2 pour rétablir le service.
- 2027-01-01 : passer de PM2 à Passenger, pour que l'hébergeur relance l'application seul.
- 2027-01-01 : alerter 1 000 km avant l'échéance kilométrique, et ajouter une CI/CD.
- 2027-01-01 : protéger `main`, et ajouter un mode sombre.
- 2027-01-01 : ordre des travaux : API, `DEPLOY.md`, puis ESLint et tests, avant toute nouvelle fonction.

### Recommandé, non validé

- Effacer l'alerte d'une échéance quand un entretien plus récent du même type existe.

## Prochaine action

Après fusion du mode sombre par Luc, vérifier son déploiement, puis corriger le débordement des montants sur mobile s'il le souhaite. Après quelques jours sans incident et avec son accord, retirer PM2 : `pm2 delete carlog-api && pm2 save --force && pm2 kill`.

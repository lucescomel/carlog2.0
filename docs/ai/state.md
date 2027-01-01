# État du projet

Mis à jour le 2027-01-01 par Claude Code.

## Objectif

Supposé, à confirmer par Luc : une application de suivi de véhicules en ligne sur carlog.lucescomel.fr. L'étape en cours n'est pas connue : aucun commit entre le 2026-03-13 et cette mise en place.

## État actuel

### Vérifié le 2027-01-01

- **L'API de production ne répond pas** : `/api/*` renvoie 502, `proxy.php` ne joint pas Node sur `127.0.0.1:3001`. La page d'accueil répond 200, mais la connexion est donc impossible.
- Le frontend en ligne a les mêmes noms de fichiers hachés qu'un build du commit `7b7a57d`.
- Le build du frontend réussit en local (Node 22) et la syntaxe du backend est valide.
- Aucun test ; `npm run lint` échoue faute de configuration ESLint.
- GitHub n'affiche aucune exécution du workflow `Deploy Frontend`, pourtant actif.
- `DEPLOY.md` est périmé : il décrit rsync, SSH et un proxy Apache, alors que le dépôt utilise FTP, `deploy.sh` et `proxy.php`. Il cite aussi `backend/.env.example`, qui n'existe pas.
- Chemins différents : `ecosystem.config.js` vise `~/carlog`, `deploy.sh` vise `~/carlog/carlog2.0`.

### Lu dans le code, non exécuté

- Présents dans l'API et l'interface : comptes, véhicules, partage, trajets, dépenses, entretiens, statistiques, profil.
- Le tableau de bord ignore les véhicules partagés, mais compte les dépenses, trajets et entretiens des véhicules supprimés (pas de filtre `is_active`).
- Les alertes d'entretien listent toute ligne ayant un `next_mileage`, sans comparer au kilométrage du véhicule.

### Supposé

- Le processus PM2 est arrêté ou ne démarre plus. Cause inconnue : serveur non consulté.
- Le cron qui lance `deploy.sh` est actif.
- Le frontend en ligne a été envoyé à la main, faute d'exécution visible du workflow.

## Décisions

### Décidé

- 2027-01-01 : équiper le dépôt de la mémoire partagée de memoryHub, par une PR non fusionnée.

### Recommandé, non validé

1. Rétablir l'API, puis aligner `DEPLOY.md` et les chemins sur le déploiement réel.
2. Corriger le tableau de bord et les alertes d'entretien.
3. Ajouter une configuration ESLint et des tests sur l'authentification et `vehicleAccess`.

### Questions ouvertes pour Luc

- Carlog doit-il rester en ligne, et pour qui ?
- Quelle priorité : rétablir la production, fiabiliser ou ajouter des fonctions ?
- Le tableau de bord doit-il inclure les véhicules partagés et exclure les véhicules supprimés ?

## Prochaine action

Si Luc confirme que Carlog reste en ligne : sur le serveur, lancer `pm2 status`, `pm2 logs carlog-api --lines 100` et lire `~/logs/deploy.log` pour trouver pourquoi rien n'écoute sur le port 3001. Ne rien redémarrer sans son accord.

#!/bin/bash
# ============================================================
# deploy.sh — Backend Carlog
# Appelé par le cron cPanel toutes les 5 minutes, depuis le dépôt :
# */5 * * * * /bin/bash $HOME/carlog/carlog2.0/deploy.sh
# ============================================================
set -euo pipefail

REPO="${CARLOG_REPO:-$HOME/carlog/carlog2.0}"
LOG="${CARLOG_LOG:-$HOME/logs/deploy.log}"

log() { echo "[$(date)] $*"; }

main() {
    cd "$REPO"
    mkdir -p tmp

    # Éviter deux déploiements simultanés
    exec 9>tmp/deploy.lock
    flock -n 9 || exit 0

    git fetch --quiet origin main

    # Dernier commit déployé avec succès : un échec est donc retenté au passage suivant
    local deployed target
    deployed=$(cat tmp/deployed-commit 2>/dev/null || true)
    target=$(git rev-parse origin/main)
    [ "$deployed" = "$target" ] && exit 0

    log "Déploiement de $target (précédent : ${deployed:-inconnu})"
    git merge --quiet --ff-only origin/main

    # nvm fournit npm et pm2, absents du PATH de cron
    export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
    set +eu
    [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
    set -eu

    if [ -z "$deployed" ] || ! git diff --quiet "$deployed" "$target" -- backend/package.json backend/package-lock.json; then
        log "Installation des dépendances du backend"
        npm install --prefix backend --omit=dev --no-audit --no-fund --silent
    fi

    node --check backend/src/app.js

    # Passenger relance l'application à la requête suivante
    touch tmp/restart.txt

    # Transition : redémarrer PM2 seulement si son démon tourne encore
    if pgrep -u "$(id -u)" -f 'PM2 .*God Daemon' > /dev/null; then
        pm2 restart carlog-api 9>&-
    fi

    echo "$target" > tmp/deployed-commit
    log "Déploiement terminé"
}

mkdir -p "$(dirname "$LOG")"
trap 'code=$?; [ "$code" -eq 0 ] || log "ERREUR : déploiement interrompu (code $code)" >> "$LOG"' EXIT
main >> "$LOG" 2>&1

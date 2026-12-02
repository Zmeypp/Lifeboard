#!/bin/bash

set -uo pipefail

LIFEBOARD_DIR="${1:-}"
ACTION_MODE="${2:-update}"
LOG_DIR="$HOME/lifeboard-update-logs"
LOG_FILE="$LOG_DIR/update-$(date +%Y-%m-%d_%H-%M-%S).log"

STATUS_FILE="$HOME/lifeboard-update-status.json"
BUILD_DIR="$HOME/lifeboard-update-build"

START_SCRIPT_SOURCE="$BUILD_DIR/start-lifeboard.sh"
START_SCRIPT_TARGET="$HOME/start-lifeboard.sh"

mkdir -p "$LOG_DIR"

exec >> "$LOG_FILE" 2>&1

write_status() {
    local status="$1"
    local progress="$2"
    local message="$3"
    local error="${4:-}"

    STATUS="$status" \
    PROGRESS="$progress" \
    MESSAGE="$message" \
    ERROR_MESSAGE="$error" \
    ACTION_MODE="$ACTION_MODE" \
    STATUS_FILE="$STATUS_FILE" \
    python3 - <<'PY'
import json
import os
from datetime import datetime, timezone
from pathlib import Path

status_file = Path(os.environ["STATUS_FILE"])
temporary_file = status_file.with_suffix(".tmp")

data = {
    "status": os.environ["STATUS"],
    "progress": int(os.environ["PROGRESS"]),
    "message": os.environ["MESSAGE"],
    "error": os.environ["ERROR_MESSAGE"] or None,
    "mode": os.environ["ACTION_MODE"],
    "updatedAt": datetime.now(timezone.utc).isoformat(),
    "bootId": Path("/proc/sys/kernel/random/boot_id").read_text().strip() if Path("/proc/sys/kernel/random/boot_id").exists() else None,
}

temporary_file.write_text(
    json.dumps(data, ensure_ascii=False, indent=2),
    encoding="utf-8",
)

temporary_file.replace(status_file)
PY
}

fail() {
    echo ""
    echo "ERREUR : $1"
    echo "L'opération est interrompue."

    write_status \
    "error" \
    "${CURRENT_PROGRESS:-0}" \
    "L'opération a échoué." \
    "$1"

    exit 1
}

restart_only() {
    ACTION_MODE="restart"
    CURRENT_PROGRESS=100
    # A previous interrupted deployment must not silently be published by a
    # reboot that the user explicitly requested without updating.
    if [ -f "$BUILD_DIR/.lifeboard-update-ready" ]; then
        fail "Une mise à jour LifeBoard est déjà préparée. Termine cette mise à jour avant de redémarrer."
    fi
    write_status "rebooting" "$CURRENT_PROGRESS" "Redémarrage du Raspberry Pi sans compilation…"
    sync
    sleep 3
    sudo -n /usr/sbin/reboot || fail "Impossible de redémarrer le Raspberry Pi."
    exit 0
}

shutdown_only() {
    ACTION_MODE="shutdown"
    CURRENT_PROGRESS=100
    if [ -f "$BUILD_DIR/.lifeboard-update-ready" ]; then
        fail "Une mise à jour LifeBoard est déjà préparée. Termine cette mise à jour avant d’éteindre le Raspberry Pi."
    fi
    write_status "rebooting" "$CURRENT_PROGRESS" "Arrêt propre du Raspberry Pi…"
    sync
    sleep 3
    # Use existing system permissions; never prompt for a password or alter sudoers.
    sudo -n /usr/sbin/poweroff || systemctl --no-ask-password poweroff ||
        fail "Impossible d’éteindre le Raspberry Pi : autorisation système requise."
    exit 0
}

case "$ACTION_MODE" in
    restart) restart_only ;;
    shutdown) shutdown_only ;;
    update) ;;
    *) fail "Action système invalide." ;;
esac

run_with_progress() {
    local start_progress="$1"
    local end_progress="$2"
    local message="$3"
    local error_message="$4"

    shift 4

    CURRENT_PROGRESS="$start_progress"

    write_status \
    "running" \
    "$CURRENT_PROGRESS" \
    "$message"

    # Un pourcentage estimé par étape, jamais un compteur artificiel.
    if ! "$@"; then
        fail "$error_message"
    fi

    CURRENT_PROGRESS="$end_progress"

    write_status \
    "running" \
    "$CURRENT_PROGRESS" \
    "$message"
}

CURRENT_PROGRESS=2

write_status \
"running" \
"$CURRENT_PROGRESS" \
"Préparation de la mise à jour…"

echo "========================================"
echo "Mise à jour LifeBoard"
echo "Date : $(date)"
echo "Dossier actif : $LIFEBOARD_DIR"
echo "Dossier de build : $BUILD_DIR"
echo "========================================"

if [ -z "$LIFEBOARD_DIR" ]; then
    fail "Le dossier LifeBoard n'a pas été fourni."
fi

cd "$LIFEBOARD_DIR" ||
fail "Impossible d'accéder au dossier : $LIFEBOARD_DIR"

if [ ! -d ".git" ]; then
    fail "Le dossier indiqué n'est pas un dépôt Git."
fi

CURRENT_PROGRESS=7

write_status \
"running" \
"$CURRENT_PROGRESS" \
"Détermination de la branche Git…"

BRANCH="$(git symbolic-ref --quiet --short HEAD)" ||
fail "Impossible de déterminer la branche Git actuelle."

echo "Branche : $BRANCH"

CURRENT_PROGRESS=12

write_status \
"running" \
"$CURRENT_PROGRESS" \
"Récupération des mises à jour Git…"

git fetch --prune origin ||
fail "Échec de git fetch."

if ! git show-ref \
    --verify \
    --quiet \
    "refs/remotes/origin/$BRANCH"
then
    fail "La branche distante origin/$BRANCH est introuvable."
fi

# Re-check after fetch. A stale UI notification must not trigger a useless
# clone or npm build when the installed branch is already current.
BEHIND_COUNT="$(git rev-list --count "HEAD..origin/$BRANCH")" ||
fail "Impossible de comparer la version locale à GitHub."

if [ "$BEHIND_COUNT" = "0" ]; then
    echo "Aucune mise à jour disponible : redémarrage simple."
    restart_only
fi

CURRENT_PROGRESS=18

write_status \
"running" \
"$CURRENT_PROGRESS" \
"Préparation du dossier de compilation…"

REMOTE_URL="$(git remote get-url origin)" ||
fail "Impossible de récupérer l'URL du dépôt distant."

echo "Dépôt distant : $REMOTE_URL"

rm -rf "$BUILD_DIR" ||
fail "Impossible de supprimer l'ancien dossier de compilation."

git clone \
--branch "$BRANCH" \
--single-branch \
"$REMOTE_URL" \
"$BUILD_DIR" ||
fail "Impossible de cloner la dernière version distante."

cd "$BUILD_DIR" ||
fail "Impossible d'accéder au dossier temporaire."

git fetch --prune origin ||
fail "Échec de git fetch dans le dossier temporaire."

git reset --hard "origin/$BRANCH" ||
fail "Impossible d'aligner le dossier temporaire."

if [ -f "package-lock.json" ]; then
    run_with_progress \
    28 \
    58 \
    "Installation des dépendances…" \
    "Échec de npm ci." \
    env \
    -u NODE_ENV \
    -u NPM_CONFIG_PRODUCTION \
    -u NPM_CONFIG_OMIT \
    npm ci --include=dev --no-audit --no-fund
else
    run_with_progress \
    28 \
    58 \
    "Installation des dépendances…" \
    "Échec de npm install." \
    env \
    -u NODE_ENV \
    -u NPM_CONFIG_PRODUCTION \
    -u NPM_CONFIG_OMIT \
    npm install --include=dev --no-audit --no-fund
fi

run_with_progress \
60 \
87 \
"Compilation de LifeBoard…" \
"Échec de npm run build." \
env NODE_ENV=production npm run build

CURRENT_PROGRESS=88

write_status \
"running" \
"$CURRENT_PROGRESS" \
"Préparation de la nouvelle version…"

if [ ! -d "$BUILD_DIR/.next" ]; then
    fail "Le dossier de compilation .next est introuvable."
fi

if [ ! -d "$BUILD_DIR/node_modules" ]; then
    fail "Le dossier node_modules compilé est introuvable."
fi


# --------------------------------------------------
# Mise à jour du script de démarrage
# --------------------------------------------------

if [ -f "$START_SCRIPT_SOURCE" ]; then
    if (
        [ ! -f "$START_SCRIPT_TARGET" ] ||
        ! cmp --silent \
        "$START_SCRIPT_SOURCE" \
        "$START_SCRIPT_TARGET"
        ); then
        echo "Une nouvelle version de start-lifeboard.sh a été détectée."

        START_SCRIPT_TEMP="$HOME/.start-lifeboard.sh.tmp"

        cp "$START_SCRIPT_SOURCE" "$START_SCRIPT_TEMP" ||
        fail "Impossible de préparer le nouveau script de démarrage."

        chmod 755 "$START_SCRIPT_TEMP" ||
        fail "Impossible de rendre le nouveau script de démarrage exécutable."

        mv "$START_SCRIPT_TEMP" "$START_SCRIPT_TARGET" ||
        fail "Impossible d'installer le nouveau script de démarrage."

        echo "Le script $START_SCRIPT_TARGET a été mis à jour."
    else
        echo "Le script de démarrage est déjà à jour."
    fi
else
    fail "Le fichier $START_SCRIPT_SOURCE est introuvable dans la nouvelle version."
fi

CURRENT_PROGRESS=96

write_status \
"running" \
"$CURRENT_PROGRESS" \
"Finalisation de la mise à jour…"

sync

CURRENT_PROGRESS=100

write_status \
"rebooting" \
"$CURRENT_PROGRESS" \
"Le système va redémarrer dans un instant. Veuillez patienter."

# Indique au script de démarrage qu'une mise à jour
# doit être publiée avant de lancer LifeBoard.
touch "$BUILD_DIR/.lifeboard-update-ready" ||
fail "Impossible de marquer la mise à jour comme prête."

sync

# Laisse au navigateur plusieurs secondes pour afficher 100 %.
sleep 5

sudo /usr/sbin/reboot ||
fail "Impossible de redémarrer le Raspberry Pi."

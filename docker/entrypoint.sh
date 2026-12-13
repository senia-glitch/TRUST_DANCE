#!/bin/sh
# Start order: secrets -> reviewed migrations -> demo account (separate process) -> API server.
set -eu

SECRETS_DIR="${SECRETS_DIR:-/run/trustdans-secrets}"
if [ ! -s "$SECRETS_DIR/db_password" ] || [ ! -s "$SECRETS_DIR/jwt_secret" ]; then
    echo "Secrets are missing in $SECRETS_DIR; start the project with docker compose up" >&2
    exit 1
fi
POSTGRES_PASSWORD="$(cat "$SECRETS_DIR/db_password")"
CORE_JWT_SECRET="$(cat "$SECRETS_DIR/jwt_secret")"
export POSTGRES_PASSWORD CORE_JWT_SECRET

python -m scripts.migrate --database "$POSTGRES_DB"
if [ "${DEMO_ACCOUNT:-1}" = "1" ]; then
    python -m scripts.seed_demo
fi
exec python -m app.main

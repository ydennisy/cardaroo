#!/usr/bin/env bash
set -euo pipefail

REMOTE_ENV_FILE="${REMOTE_ENV_FILE:-.env.remote}"

if [ ! -f "$REMOTE_ENV_FILE" ]; then
  printf "missing remote env file '%s'\n" "$REMOTE_ENV_FILE" >&2
  printf "create it with DATABASE_URL and DATABASE_TOKEN from Turso\n" >&2
  exit 1
fi

pnpm dotenvx run --strict -f "$REMOTE_ENV_FILE" -- bash -c '
  set -euo pipefail
  if [ -z "${DATABASE_TOKEN:-}" ] && [ -n "${DATABASE_AUTH_TOKEN:-}" ]; then
    export DATABASE_TOKEN="$DATABASE_AUTH_TOKEN"
  fi
  : "${DATABASE_URL:?DATABASE_URL is required for remote migrations}"
  : "${DATABASE_TOKEN:?DATABASE_TOKEN is required for remote migrations}"
  pnpm exec drizzle-kit migrate
'

#!/bin/sh
# deploy.sh <staging|production> <cms|site> [registry user]: with a registry, a token on stdin signs in to pull
set -eu

env="${1:?environment: staging or production}"
part="${2:?part: cms or site}"
registry="${3:-}"
user="${4:-}"
case "$env" in staging | production) ;; *) echo "unknown environment: $env" >&2; exit 2 ;; esac

cd "$(dirname "$0")"
dc() { docker compose -f compose.yaml -f "compose.$env.yaml" "$@"; }
pull() { if [ -n "$registry" ]; then dc pull "$@"; fi; }
up() { dc up -d --no-deps --wait --wait-timeout "${WAIT_S:-300}" "$@"; }

if [ -n "$registry" ]; then
  docker login "$registry" -u "$user" --password-stdin
  trap 'docker logout "$registry" >/dev/null' EXIT
fi

case "$part" in
  cms)
    pull postgres cms
    up postgres
    up cms
    ;;
  site)
    pull web-blue preview
    up web-blue
    up web-green
    up preview
    ;;
  *) echo "unknown part: $part" >&2; exit 2 ;;
esac

# Unused images stay a week, for rolling back
docker image prune -af --filter label=portfolio.app --filter until=168h >/dev/null
dc ps --format '{{.Service}}: {{.Status}}'

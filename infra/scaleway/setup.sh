#!/usr/bin/env bash
# Idempotent provisioning of the Scaleway resources for Vivienda en Crisis.
#
# Creates (or updates) in the current scw project / region:
#   - Container Registry namespace  "viviendaencrisis"
#   - Serverless Containers namespace "viviendaencrisis"
#   - Serverless containers "api" and "web" with their environment and secret environment
#   - Custom domains for both containers (DNS records must already point to the endpoints)
#
# Secrets are read from local files (never committed, never printed):
#   ~/.config/viviendaencrisis/atlas.env        MONGO_URI, MONGO_DB
#   ~/.config/viviendaencrisis/sentry.env       SENTRY_DSN_API, SENTRY_DSN_WEB
#   ~/.config/viviendaencrisis/app-secrets.env  BETTER_AUTH_SECRET (generated on first run, chmod 600)
#   ~/.config/viviendaencrisis/scw-tem.env      SCW_SECRET_KEY, SCW_DEFAULT_PROJECT_ID (optional, email)
#
# Usage:
#   infra/scaleway/setup.sh                 # provision / update everything
#   PUSH_IMAGES=1 infra/scaleway/setup.sh   # also build and push local images (first bootstrap)
#   SKIP_DOMAINS=1 infra/scaleway/setup.sh  # skip custom domain binding
set -euo pipefail

REGION="${REGION:-fr-par}"
NAME="viviendaencrisis"
CONF_DIR="${CONF_DIR:-$HOME/.config/viviendaencrisis}"
REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
REGISTRY="rg.${REGION}.scw.cloud/${NAME}"
TAG="${TAG:-latest}"

API_DOMAIN="api.viviendaencrisis.com"
WEB_DOMAINS=("viviendaencrisis.com" "www.viviendaencrisis.com")
WEB_URL="https://viviendaencrisis.com"
API_URL="https://${API_DOMAIN}"

log() { printf '\033[1;34m==>\033[0m %s\n' "$*" >&2; }

# Reads KEY=VALUE lines literally (values may contain & or ? and must not be shell-evaluated)
load_env() {
  local line key value
  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ "$line" =~ ^[[:space:]]*(#|$) ]] && continue
    key="${line%%=*}"; value="${line#*=}"
    key="${key#export }"; value="${value%\"}"; value="${value#\"}"
    export "$key=$value"
  done <"$1"
}

# --- secrets -----------------------------------------------------------------
load_env "$CONF_DIR/atlas.env"
load_env "$CONF_DIR/sentry.env"
if [[ ! -f "$CONF_DIR/app-secrets.env" ]]; then
  log "Generating BETTER_AUTH_SECRET in $CONF_DIR/app-secrets.env"
  umask 077
  printf 'BETTER_AUTH_SECRET=%s\n' "$(python3 -c 'import secrets,string;a=string.ascii_letters+string.digits;print("".join(secrets.choice(a) for _ in range(48)))')" \
    >"$CONF_DIR/app-secrets.env"
  chmod 600 "$CONF_DIR/app-secrets.env"
fi
load_env "$CONF_DIR/app-secrets.env"
[[ ${#BETTER_AUTH_SECRET} -ge 32 ]] || { echo "BETTER_AUTH_SECRET is too short" >&2; exit 1; }
HAS_TEM=0
if [[ -f "$CONF_DIR/scw-tem.env" ]]; then
  # Loaded into prefixed variables so they do not override the scw CLI credentials
  TEM_SECRET_KEY="$(grep '^SCW_SECRET_KEY=' "$CONF_DIR/scw-tem.env" | cut -d= -f2-)"
  TEM_PROJECT_ID="$(grep '^SCW_DEFAULT_PROJECT_ID=' "$CONF_DIR/scw-tem.env" | cut -d= -f2-)"
  [[ -n "$TEM_SECRET_KEY" ]] && HAS_TEM=1
else
  log "scw-tem.env not found: API will log magic links instead of sending emails"
fi

json_id() { python3 -c "import json,sys;d=json.load(sys.stdin);print(next((x['$2'] for x in d if x['name']=='$1'),''))"; }

# --- registry ----------------------------------------------------------------
REG_ID="$(scw registry namespace list region="$REGION" name="$NAME" -o json | json_id "$NAME" id)"
if [[ -z "$REG_ID" ]]; then
  log "Creating registry namespace $NAME"
  REG_ID="$(scw registry namespace create name="$NAME" is-public=false region="$REGION" -o json |
    python3 -c 'import json,sys;print(json.load(sys.stdin)["id"])')"
fi
log "Registry namespace: $REG_ID ($REGISTRY)"

if [[ "${PUSH_IMAGES:-0}" == "1" ]]; then
  scw registry login region="$REGION" >/dev/null
  docker build -f "$REPO_ROOT/apps/api/Dockerfile" -t "$REGISTRY/api:$TAG" "$REPO_ROOT"
  docker build -f "$REPO_ROOT/apps/web/Dockerfile" -t "$REGISTRY/web:$TAG" \
    --build-arg NEXT_PUBLIC_API_URL="$API_URL" \
    --build-arg NEXT_PUBLIC_SITE_URL="$WEB_URL" \
    --build-arg NEXT_PUBLIC_SENTRY_DSN="${SENTRY_DSN_WEB:-}" \
    --build-arg SENTRY_ORG="${SENTRY_ORG:-}" "$REPO_ROOT"
  docker push "$REGISTRY/api:$TAG"
  docker push "$REGISTRY/web:$TAG"
fi

# --- containers namespace ----------------------------------------------------
NS_ID="$(scw container namespace list region="$REGION" name="$NAME" -o json | json_id "$NAME" id)"
if [[ -z "$NS_ID" ]]; then
  log "Creating containers namespace $NAME"
  NS_ID="$(scw container namespace create name="$NAME" region="$REGION" -o json |
    python3 -c 'import json,sys;print(json.load(sys.stdin)["id"])')"
  until [[ "$(scw container namespace get "$NS_ID" region="$REGION" -o json |
    python3 -c 'import json,sys;print(json.load(sys.stdin)["status"])')" == "ready" ]]; do sleep 3; done
fi
log "Containers namespace: $NS_ID"

wait_ready() {
  local cid="$1" status
  for _ in $(seq 1 60); do
    status="$(scw container container get "$cid" region="$REGION" -o json |
      python3 -c 'import json,sys;print(json.load(sys.stdin)["status"])')"
    [[ "$status" == "ready" || "$status" == "error" ]] && return 0
    sleep 5
  done
}
# upsert_container <name> <args...>: creates the container or updates it in place.
# The image is only set on creation (or with PUSH_IMAGES=1) so re-running this script does not
# roll back the SHA-tagged image deployed by GitHub Actions.
upsert_container() {
  local name="$1"; shift
  local image="registry-image=$REGISTRY/$name:$TAG"
  local id
  id="$(scw container container list namespace-id="$NS_ID" region="$REGION" name="$name" -o json |
    json_id "$name" id)"
  if [[ -z "$id" ]]; then
    log "Creating container $name"
    scw container container create namespace-id="$NS_ID" name="$name" region="$REGION" "$image" "$@" -o json >/dev/null
  else
    log "Updating container $name ($id)"
    wait_ready "$id"
    [[ "${PUSH_IMAGES:-0}" == "1" ]] || image=""
    scw container container update "$id" region="$REGION" ${image:+"$image"} "$@" -o json >/dev/null
  fi
}

API_SECRETS=(
  "secret-environment-variables.0.key=MONGO_URI" "secret-environment-variables.0.value=$MONGO_URI"
  "secret-environment-variables.1.key=BETTER_AUTH_SECRET" "secret-environment-variables.1.value=$BETTER_AUTH_SECRET"
)
if [[ "$HAS_TEM" == "1" ]]; then
  API_SECRETS+=(
    "secret-environment-variables.2.key=SCW_SECRET_KEY" "secret-environment-variables.2.value=$TEM_SECRET_KEY"
    "secret-environment-variables.3.key=SCW_DEFAULT_PROJECT_ID" "secret-environment-variables.3.value=$TEM_PROJECT_ID"
  )
fi

upsert_container api \
  port=8080 min-scale=0 max-scale=2 memory-limit=512 cpu-limit=280 \
  privacy=public protocol=http1 http-option=redirected health-check.http.path=/api/health health-check.failure-threshold=5 health-check.interval=10s \
  environment-variables.NODE_ENV=production \
  environment-variables.MONGO_DB="${MONGO_DB:-viviendaencrisis}" \
  environment-variables.COOKIE_DOMAIN=viviendaencrisis.com \
  environment-variables.EMAIL_FROM="Vivienda en Crisis <no-reply@viviendaencrisis.com>" \
  environment-variables.API_PUBLIC_URL="$API_URL" \
  environment-variables.WEB_PUBLIC_URL="$WEB_URL" \
  environment-variables.CORS_ORIGINS="https://viviendaencrisis.com,https://www.viviendaencrisis.com" \
  environment-variables.SENTRY_DSN="${SENTRY_DSN_API:-}" \
  "${API_SECRETS[@]}"

upsert_container web \
  port=3000 min-scale=0 max-scale=2 memory-limit=1024 cpu-limit=1000 \
  privacy=public protocol=http1 http-option=redirected health-check.http.path=/ health-check.failure-threshold=5 health-check.interval=10s \
  environment-variables.NODE_ENV=production \
  environment-variables.API_URL="$API_URL" \
  environment-variables.SENTRY_DSN="${SENTRY_DSN_WEB:-}"

container_field() {
  scw container container list namespace-id="$NS_ID" region="$REGION" name="$1" -o json |
    python3 -c "import json,sys;print(next(x['$2'] for x in json.load(sys.stdin) if x['name']=='$1'))"
}
API_ID="$(container_field api id)"
WEB_ID="$(container_field web id)"
log "api: $API_ID https://$(container_field api domain_name)"
log "web: $WEB_ID https://$(container_field web domain_name)"

# --- custom domains ----------------------------------------------------------
if [[ "${SKIP_DOMAINS:-0}" != "1" ]]; then
  bind_domain() {
    local cid="$1" host="$2"
    wait_ready "$cid"
    if scw container domain list container-id="$cid" region="$REGION" -o json |
      python3 -c "import json,sys;sys.exit(0 if any(d['hostname']=='$host' for d in json.load(sys.stdin)) else 1)"; then
      log "Domain $host already bound"
    else
      log "Binding $host"
      scw container domain create container-id="$cid" hostname="$host" region="$REGION" -o json >/dev/null ||
        log "WARN: could not bind $host (check DNS)"
    fi
  }
  bind_domain "$API_ID" "$API_DOMAIN"
  for d in "${WEB_DOMAINS[@]}"; do bind_domain "$WEB_ID" "$d"; done
fi

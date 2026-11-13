#!/usr/bin/env bash
# Creates the Scaleway IAM application used by GitHub Actions and stores its API key as
# GitHub Actions secrets. Idempotent: the API key is only (re)created when the GitHub secret is
# missing or ROTATE=1. Secret values are piped to `gh secret set`, never printed.
set -euo pipefail

APP_NAME="viviendaencrisis-ci"
REPO="${REPO:-DanielRamosAcosta/viviendaencrisis}"
PROJECT_ID="$(scw config get default-project-id)"
ORG_ID="$(scw config get default-organization-id)"

log() { printf '\033[1;34m==>\033[0m %s\n' "$*" >&2; }
first_id() { python3 -c "import json,sys;d=json.load(sys.stdin);print(d[0]['id'] if d else '')"; }

APP_ID="$(scw iam application list name="$APP_NAME" -o json | first_id)"
if [[ -z "$APP_ID" ]]; then
  log "Creating IAM application $APP_NAME"
  APP_ID="$(scw iam application create name="$APP_NAME" \
    description="GitHub Actions deploys (registry + serverless containers)" -o json |
    python3 -c 'import json,sys;print(json.load(sys.stdin)["id"])')"
fi
log "IAM application: $APP_ID"

POLICY_ID="$(scw iam policy list application-ids.0="$APP_ID" -o json | first_id)"
if [[ -z "$POLICY_ID" ]]; then
  log "Creating policy $APP_NAME-deploy (project-scoped)"
  POLICY_ID="$(scw iam policy create name="$APP_NAME-deploy" application-id="$APP_ID" \
    description="Registry and Serverless Containers full access on the Vivienda en Crisis project" \
    rules.0.permission-set-names.0=ContainerRegistryFullAccess \
    rules.0.permission-set-names.1=ContainersFullAccess \
    rules.0.project-ids.0="$PROJECT_ID" -o json |
    python3 -c 'import json,sys;print(json.load(sys.stdin)["id"])')"
fi
log "IAM policy: $POLICY_ID"

if [[ "${ROTATE:-0}" == "1" ]] || ! gh secret list -R "$REPO" | grep -q '^SCW_SECRET_KEY'; then
  log "Creating API key and storing it in GitHub secrets"
  KEY_JSON="$(scw iam api-key create application-id="$APP_ID" default-project-id="$PROJECT_ID" \
    description="GitHub Actions $REPO" -o json)"
  python3 -c 'import json,sys;print(json.load(sys.stdin)["access_key"],end="")' <<<"$KEY_JSON" |
    gh secret set SCW_ACCESS_KEY -R "$REPO"
  python3 -c 'import json,sys;print(json.load(sys.stdin)["secret_key"],end="")' <<<"$KEY_JSON" |
    gh secret set SCW_SECRET_KEY -R "$REPO"
  unset KEY_JSON
fi
printf '%s' "$PROJECT_ID" | gh secret set SCW_DEFAULT_PROJECT_ID -R "$REPO"
printf '%s' "$ORG_ID" | gh secret set SCW_DEFAULT_ORGANIZATION_ID -R "$REPO"
log "GitHub secrets SCW_* are set"

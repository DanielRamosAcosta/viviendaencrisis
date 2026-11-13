#!/usr/bin/env bash
# Idempotent Cloudflare DNS records pointing the custom domains to the Scaleway containers.
# Records are DNS-only (proxied=false) so Scaleway can issue the Let's Encrypt certificates.
# The apex uses a CNAME, which Cloudflare flattens automatically.
#
# Usage: infra/cloudflare/dns.sh <api-endpoint-host> <web-endpoint-host>
# Token: $CLOUDFLARE_API_TOKEN or ~/.secrets/environment/CLOUDFLARE_API_TOKEN (DNS edit + zone read)
set -euo pipefail

ZONE_ID="${ZONE_ID:-f83242c8595a0701cc1f618149a8a86f}"
ZONE="viviendaencrisis.com"
API_TARGET="${1:?api endpoint host}"
WEB_TARGET="${2:?web endpoint host}"
TOKEN="${CLOUDFLARE_API_TOKEN:-$(cat "$HOME/.secrets/environment/CLOUDFLARE_API_TOKEN")}"
CF="https://api.cloudflare.com/client/v4/zones/$ZONE_ID/dns_records"

cf() { curl -fsS -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" "$@"; }

# upsert <fqdn> <target>
upsert() {
  local name="$1" target="$2" body id
  body="$(printf '{"type":"CNAME","name":"%s","content":"%s","ttl":300,"proxied":false}' "$name" "$target")"
  id="$(cf "$CF?type=CNAME&name=$name" | python3 -c "import json,sys;r=json.load(sys.stdin)['result'];print(r[0]['id'] if r else '')")"
  if [[ -z "$id" ]]; then
    cf -X POST "$CF" --data "$body" >/dev/null && echo "created $name -> $target"
  else
    cf -X PUT "$CF/$id" --data "$body" >/dev/null && echo "updated $name -> $target"
  fi
}

upsert "api.$ZONE" "$API_TARGET"
upsert "www.$ZONE" "$WEB_TARGET"
upsert "$ZONE" "$WEB_TARGET"

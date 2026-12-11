#!/usr/bin/env bash
# Publica el servidor de avisos (Worker "bola-de-nieve-avisos") con su horario diario (spec 002, REQ-I2).
# Lo corre Claude Code. Las llaves VAPID ya están guardadas como secreto en Cloudflare: este script no las toca.
set -euo pipefail
cd "$(dirname "$0")/.."
CUENTA="${CLOUDFLARE_ACCOUNT_ID:-1643ba9b8bb9e67b518899819511af32}"
API="https://api.cloudflare.com/client/v4/accounts/$CUENTA/workers/scripts/bola-de-nieve-avisos"
ESBUILD="${ESBUILD:-$(npm root -g)/wrangler/node_modules/esbuild/bin/esbuild}"
AUTH="Authorization: Bearer ${CLOUDFLARE_API_TOKEN:-lo-pone-el-proxy}"
D1_ID="6859ac2e-d885-4a66-add2-90eff32044fd"

npm test
mkdir -p dist-avisos
"$ESBUILD" avisos/worker.js --bundle --format=esm --platform=neutral --outfile=dist-avisos/worker.js --log-level=warning
VAPID_PUBLICA="$(cat avisos/vapid-publica.txt)"
METADATA=$(python3 -c "import json,sys;print(json.dumps({'main_module':'worker.js','compatibility_date':'2026-11-01',
 'bindings':[{'type':'d1','name':'DB','id':sys.argv[1]},{'type':'plain_text','name':'VAPID_PUBLICA','text':sys.argv[2]}],
 'keep_bindings':['secret_text']}))" "$D1_ID" "$VAPID_PUBLICA")
curl -sf -X PUT -H "$AUTH" "$API" --form-string "metadata=$METADATA" \
  -F 'worker.js=@dist-avisos/worker.js;type=application/javascript+module' \
  | python3 -c "import sys,json;d=json.load(sys.stdin);print('Worker:', 'publicado' if d['success'] else d['errors'])"
# Todos los días a las 12:00 UTC = 7:00 a. m. en Colombia
curl -sf -X PUT -H "$AUTH" -H "content-type: application/json" "$API/schedules" --data '[{"cron":"0 12 * * *"}]' \
  | python3 -c "import sys,json;d=json.load(sys.stdin);print('Horario:', d['result'] if d['success'] else d['errors'])"

#!/usr/bin/env bash
# Publica Mi Bola de Nieve en Cloudflare Pages (spec 001, diseño §6).
# Lo corre Claude Code. El token de Cloudflare lo pone el entorno (nunca va en el repositorio).
set -euo pipefail
cd "$(dirname "$0")/.."
CUENTA="${CLOUDFLARE_ACCOUNT_ID:-1643ba9b8bb9e67b518899819511af32}"
API="https://api.cloudflare.com/client/v4/accounts/$CUENTA/pages/projects/bola-de-nieve"
ESBUILD="${ESBUILD:-$(npm root -g)/wrangler/node_modules/esbuild/bin/esbuild}"

npm test
node herramientas/construir.mjs
"$ESBUILD" dist/_worker.js --bundle --format=esm --platform=neutral --minify-whitespace \
  --outfile=dist/_worker.bundled.js --log-level=warning
mv dist/_worker.bundled.js dist/_worker.js

curl -sf -X POST -H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN:-lo-pone-el-proxy}" "$API/deployments" \
  --form-string 'manifest={}' --form-string 'branch=main' \
  -F '_worker.js=@dist/_worker.js;type=application/javascript+module' \
  | python3 -c "import sys,json;d=json.load(sys.stdin);print('Publicado:' if d['success'] else 'Error:', (d.get('result') or {}).get('url'), d['errors'])"

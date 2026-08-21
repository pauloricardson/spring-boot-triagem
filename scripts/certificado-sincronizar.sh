#!/usr/bin/env bash
# Copia o certificado Let's Encrypt (se existir) para nginx/certs e recarrega o
# Nginx do compose. Chamado após emissão/renovação pelo certbot (deploy-hook).
set -euo pipefail

DOMINIO="${1:?informe o domínio}"
PROJETO="$(cd "$(dirname "$0")/.." && pwd)"
LIVE="/etc/letsencrypt/live/$DOMINIO"

[ -f "$LIVE/fullchain.pem" ] || { echo "Certificado não encontrado em $LIVE"; exit 1; }

install -m 644 "$LIVE/fullchain.pem" "$PROJETO/nginx/certs/fullchain.pem"
install -m 600 "$LIVE/privkey.pem" "$PROJETO/nginx/certs/privkey.pem"

docker exec nginx_tls nginx -s reload
echo "Certificados sincronizados e Nginx recarregado."

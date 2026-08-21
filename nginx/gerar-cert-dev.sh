#!/usr/bin/env bash
# Gera certificado autoassinado para desenvolvimento/testes locais do Nginx.
# Em produção use um certificado válido (por exemplo, Let's Encrypt) e guarde
# a chave em local protegido — nunca versionada no repositório.
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)/certs"
mkdir -p "$DIR"

openssl req -x509 -nodes -newkey rsa:2048 -days 365 \
  -keyout "$DIR/privkey.pem" \
  -out "$DIR/fullchain.pem" \
  -subj "/C=BR/O=Desenvolvimento/CN=triagem-odonto.local" \
  -addext "subjectAltName=DNS:localhost,DNS:triagem-odonto.local"

chmod 600 "$DIR/privkey.pem"
echo "Certificados de desenvolvimento gerados em $DIR"

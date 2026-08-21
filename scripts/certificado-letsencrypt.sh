#!/usr/bin/env bash
# Emite (ou renova) o certificado Let's Encrypt via desafio webroot e sincroniza
# os arquivos no diretório que o Nginx do compose espera (nginx/certs).
#
# Uso: sudo bash scripts/certificado-letsencrypt.sh triagem.seudominio.gov.br
#
# Pré-requisitos: DNS do domínio apontando para este servidor, porta 80 acessível
# pela Internet e a stack já rodando com um certificado provisório
# (bash nginx/gerar-cert-dev.sh) — o Nginx precisa subir para responder o desafio.
set -euo pipefail

DOMINIO="${1:?informe o domínio, ex.: triagem.seudominio.gov.br}"
PROJETO="$(cd "$(dirname "$0")/.." && pwd)"

command -v certbot >/dev/null || {
  echo "Instale o certbot primeiro: sudo apt install -y certbot"
  exit 1
}

mkdir -p "$PROJETO/acme-webroot" "$PROJETO/nginx/certs"

# Webroot aponta para o diretório compartilhado com o container do Nginx
sudo certbot certonly --webroot -w "$PROJETO/acme-webroot" -d "$DOMINIO" --non-interactive --agree-tos

# Sincroniza e recarrega o Nginx
bash "$PROJETO/scripts/certificado-sincronizar.sh" "$DOMINIO"

echo "Certificado emitido para $DOMINIO e Nginx recarregado."
echo "Agende a renovação no cron (o certbot renova a cada 60 dias automaticamente):"
echo "  0 3 * * * certbot renew --webroot -w $PROJETO/acme-webroot --quiet --deploy-hook 'bash $PROJETO/scripts/certificado-sincronizar.sh $DOMINIO'"

#!/usr/bin/env bash
# Backup lógico do MariaDB (dump) com retenção.
# Agende no host (cron) ou via serviço de backup. Backups contêm dados
# sensíveis (ainda que criptografados em repouso pela aplicação): guarde-os
# criptografados e restritos, e teste a restauração periodicamente.
#
# Uso: ./scripts/backup-mariadb.sh [diretório_destino] [dias_retencao]
set -euo pipefail

DESTINO="${1:-./backups}"
RETENCAO_DIAS="${2:-7}"
CONTAINER="${MARIADB_CONTAINER:-mariadb_db}"
STAMP=$(date +%Y%m%d-%H%M%S)

mkdir -p "$DESTINO"
ARQUIVO="$DESTINO/triagem_odonto-$STAMP.sql.gz"

docker exec "$CONTAINER" mariadb-dump -u root -p"${MARIADB_ROOT_PASSWORD}" --single-transaction --routines triagem_odonto \
  | gzip > "$ARQUIVO"
chmod 600 "$ARQUIVO"

# Retenção: remove backups mais antigos que o número de dias configurado
find "$DESTINO" -name 'triagem_odonto-*.sql.gz' -mtime +"$RETENCAO_DIAS" -delete

echo "Backup concluído: $ARQUIVO (retenção: ${RETENCAO_DIAS} dias)"

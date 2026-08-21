# Triagem Odontológica — Iguatu/CE

Sistema de encaminhamento odontológico municipal.

| Parte | Tecnologia |
| --- | --- |
| Frontend | React 19 + TypeScript + Vite (servido por Nginx) |
| Backend | Java 17 + Spring Boot 3 (API REST na porta interna 5000) |
| Banco | MariaDB 11 (volume Docker persistente) |
| Borda | Nginx com TLS (HTTPS) — único serviço exposto à Internet |

Arquitetura: `Internet → Nginx (80/443) → client (SPA) / backend (Spring) → MariaDB`.
O backend e o banco **não** publicam portas; tudo acontece na rede interna do Docker.

## Primeira vez (passo a passo)

```bash
# 1. Segredos — NUNCA versione o .env
cp .env.example .env
openssl rand -hex 32   # rode 4x: JWT_SECRET, APP_CRYPTO_KEY, APP_HMAC_KEY, senhas do banco
nano .env              # cole os valores gerados

# 2. Certificado TLS
# Local (autoassinado, só para teste):
bash nginx/gerar-cert-dev.sh
# VPS com domínio real (Let's Encrypt) — depois que a stack estiver no ar:
# sudo bash scripts/certificado-letsencrypt.sh triagem.seudominio.gov.br

# 3. Subir tudo (frontend + backend + banco + nginx)
docker compose up -d --build
```

Acesse **https://localhost** (com certificado autoassinado, o navegador pede confirmação;
com Let's Encrypt em domínio real, o cadeado é válido normalmente).
Login inicial do admin: **CPF 123.456.789-09 / senha admin123** — ao entrar, o sistema
pede a confirmação de senha (modo seguro administrativo, válido por 15 minutos).
Troque essa senha em produção.

Sem `JWT_SECRET`, `APP_CRYPTO_KEY` e `APP_HMAC_KEY` preenchidos o backend não sobe
(fail-fast). **Guarde a APP_CRYPTO_KEY com os backups**: sem ela os dados sensíveis
criptografados (CPF, telefone etc.) não podem ser recuperados.

## Comandos do dia a dia

```bash
docker compose up -d --build   # subir/reconstruir tudo
docker compose ps              # ver o estado dos containers
docker compose logs -f backend # acompanhar logs do backend (nginx/client/mariadb também)
docker compose down            # parar tudo (dados persistem nos volumes)
docker compose down -v         # parar e APAGAR os dados (banco e uploads)
```

## Modo desenvolvimento (hot reload do frontend)

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

Frontend com Vite em `http://localhost:3000` (recarrega ao salvar arquivos),
backend exposto em `http://localhost:5000` e MariaDB em `127.0.0.1:3306`.

## Testes automatizados (backend, com H2 em memória)

```bash
docker run --rm -v "$PWD/backend":/app -w /app maven:3.9-eclipse-temurin-17 mvn test
# ou, com Java 17 + Maven instalados localmente:
cd backend && mvn test
```

## Backup do banco

```bash
bash scripts/backup-mariadb.sh              # dump gzip com retenção de 7 dias
bash scripts/backup-mariadb.sh /destino 30  # destino e retenção customizados
```

Agende no cron do host e guarde uma **cópia externa**; teste a restauração
periodicamente (instruções em `docs/SEGURANCA-LGPD.md`).

## Let's Encrypt na VPS (resumo)

```bash
sudo apt install -y certbot
# 1. suba a stack com o certificado provisório
bash nginx/gerar-cert-dev.sh && docker compose up -d --build
# 2. emita o certificado real (DNS do domínio já apontando para a VPS)
sudo bash scripts/certificado-letsencrypt.sh triagem.seudominio.gov.br
# 3. agende a renovação automática no cron (o script imprime a linha pronta)
crontab -e
```

O script usa o desafio webroot: o Nginx responde a validação em
`/.well-known/acme-challenge/` sem parar de servir; ao renovar, os arquivos são
copiados para `nginx/certs/` e o Nginx recarregado automaticamente.

## Documentação

- `docs/SEGURANCA-LGPD.md` — segurança, criptografia em repouso, auditoria e LGPD
- `backend/README.md` — arquitetura do backend em camadas

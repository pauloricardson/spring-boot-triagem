# Segurança e LGPD — Triagem Odontológico

Este documento descreve as medidas implementadas e **distingue claramente** o que é
exigência legal (LGPD), o que é boa prática de segurança e o que é recomendação
arquitetural. Nada aqui inventa requisitos da lei.

> Avisos: a LGPD (Lei 13.709/2018) impõe deveres ao **controlador** (poder público
> municipal, no caso typical deste sistema — note que o art. 23 da LGPD exige
> medidas de segurança "econômica e tecnicamente viáveis" do poder público; há
> também o regime específico da LAI para órgãos públicos). Este documento cobre
> as **medidas técnicas**; os deveres administrativos (encarregado/DPO, RIPD,
> contrato de operador, políticas internas) ficam fora do escopo do código.

## 1. O que é exigência legal (LGPD)

- **Segurança**: art. 46 — adotar medidas de segurança, técnicas e administrativas
  aptas a proteger os dados pessoais de acessos não autorizados e situações
  acidentais ou ilícitas. → Implementado: criptografia em repouso, RBAC,
  auditoria, TLS, segredos fora do código.
- **Registro das operações de tratamento** (art. 37, para o poder público):
  manter registro das operações de tratamento de dados pessoais. → A trilha de
  auditoria implementada dá base técnica a esse registro.
- **Comunicação de incidentes** (art. 48): comunicar à ANPD e aos titulares
  incidentes que possam causar risco relevante. → Os logs de auditoria e a
  resposta genérica de erros apoiam a detecção; o procedimento de comunicação é
  administrativo.
- **Minimização/necessidade** (art. 6º, III): tratar apenas dados necessários
  para a finalidade. → O sistema coleta somente os campos usados na guia e na
  triagem; não há dados além disso.
- **Titularidade** (arts. 18-20): acesso, correção, portabilidade etc. → Os
  dados são recuperáveis (criptografia reversível), o que viabiliza atender
  solicitações do titular; os fluxos administrativos de atendimento são externos ao código.
- **Retenção** (art. 15/16, e prazos legais do poder público): deletar dados
  após o fim do tratamento, salvo dever legal de guarda. → A estratégia de
  backup com retenção configurável apoia; definir prazos é decisão da
  administração (ex.: prazos de guarda de prontuário do SUS).

## 2. O que é boa prática de segurança (não exigido literalmente pela lei)

- BCrypt para senhas (nunca texto puro) — OWASP.
- JWT com expiração de 8h, `jti`, logout com denylist e invalidação de sessões
  após troca de senha.
- Rate limiting do login (5 falhas / 15 min por CPF+IP) contra força bruta.
- AES-256-GCM para dados sensíveis recuperáveis; HMAC-SHA-256 para CPF pesquisável.
- Auditoria sem dados sensíveis (sem CPF, diagnóstico, senha, token).
- Erros genéricos ao cliente; detalhes só no log do servidor.
- Headers de segurança no Nginx (HSTS, nosniff, frame-deny).
- Backups com retenção e permissão restrita; teste periódico de restauração.

## 3. O que é recomendação arquitetural

- Topologia Internet → Nginx (TLS) → Spring Boot → MariaDB, com banco e backend
  sem portas publicadas.
- Segredos por variável de ambiente / `.env` local (fora do Git) e, em produção,
  Secret Manager/Vault/KMS.
- Denylist de tokens e rate limiter em memória: adequados para 1 instância; em
  múltiplas réplicas, mover para Redis.
- MFA: não implementado (não inventamos requisito). O ponto de extensão natural
  é o `AuthService.login`, após validar a senha, antes de emitir o token.

## 4. Perfis de acesso (RBAC)

Implementado no backend (`SecurityConfig`), menor privilégio por rota:

| Papel (código) | Direitos |
| --- | --- |
| `admin` (ADMIN_SISTEMA) | Configurações administrativas: gestão de gestores |
| `gestor` (GESTOR) | Profissionais, unidades, perguntas, especialidades, slides, regulação de guias, estatísticas |
| `dentista` (DENTISTA) | Emissão de guias; consulta apenas dos **próprios** encaminhamentos e da própria unidade |
| cidadão (sem conta) | Validação pública de guia por código verificador (rota `/api/validacao/{codigo}`, sem dados sensíveis além do necessário) |

Autorização por contexto já aplicada: dentista só enxerga/reimprime as próprias
guias; ativação de profissional exige unidade ativa. Os nomes dos papéis no
código (`admin`, `gestor`, `dentista`) foram mantidos por compatibilidade com o
frontend — correspondem a ADMIN_SISTEMA, GESTOR e DENTISTA.

Autorização adicional por unidade de saúde (gestor ver apenas a sua unidade)
ainda **não** é aplicada: hoje gestores veem todas as guias. Se houver decisão de
negócio de escopo municipal/regional, o filtro deve ser adicionado em
`EncaminhamentoService.listar` e `UnidadeService`.

## 5. Dados sensíveis e proteção aplicada

| Campo | Proteção | Justificativa |
| --- | --- | --- |
| CPF (usuário, paciente, guia) | AES-256-GCM (coluna) + HMAC-SHA-256 (busca indexada) | recuperável + pesquisável |
| Telefone, nome da mãe, endereço | AES-256-GCM | recuperáveis, não pesquisados |
| Hipótese diagnóstica (CID-10), observações | AES-256-GCM | clínicos, não pesquisados |
| Nome, data de nascimento, sexo | texto puro | usados em listagens/filtros da GUIA; impacto alto se criptografar |
| Senha | BCrypt (hash) | nunca recuperável; nunca em resposta/log |
| Chaves | variáveis de ambiente / secrets | nunca no código ou no Git |

Data de nascimento e nome permanecem em claro por avaliação de impacto em
consultas (reimpressão por CPF+nascimento, ordenações) — decisão consciente,
revisitável.

## 6. Auditoria

Tabela `auditoria`: usuário responsável (id), data/hora, ação, entidade,
id da entidade, resultado (SUCESSO/FALHA) e IP (respeitando X-Forwarded-For do
Nginx). Ações registradas incluem LOGIN, LOGIN_FALHO, LOGIN_BLOQUEADO,
VISUALIZOU_PACIENTE, CRIOU/ALTEROU_PACIENTE, CRIOU_ENCAMINHAMENTO,
ALTEROU_STATUS_ENCAMINHAMENTO, CRIOU/EXCLUIU_USUARIO, CRIOU/ALTEROU/EXCLUIU_DENTISTA,
CRIOU/EXCLUIU_UNIDADE, CRIOU/EXCLUIU_SLIDE, VALIDOU_GUIA, ALTEROU_SENHA,
REDEFINIU_SENHA. Nenhum dado sensível é gravado.

## 7. HTTPS e rede

- Nginx termina TLS (1.2/1.3), redireciona HTTP→HTTPS e adiciona HSTS.
- Backend e MariaDB sem portas publicadas (rede interna do compose).
- Para desenvolvimento: `docker compose -f docker-compose.yml -f docker-compose.dev.yml up`
  expõe 5000 (backend) e 127.0.0.1:3306 (banco).
- Certificado de dev: `bash nginx/gerar-cert-dev.sh` (autoassinado; produção usa Let's Encrypt).

## 8. Backups

`scripts/backup-mariadb.sh` gera dump gzip com retenção (padrão 7 dias),
permissão 600 e deve ser agendado (cron) e copiado para local externo
(cópia externa). Teste a restauração periodicamente:
`gunzip -c backup.sql.gz | docker exec -i mariadb_db mariadb -u root -p... triagem_odonto`.

## 9. Rodando com as chaves

```bash
cp .env.example .env   # preencha com: openssl rand -hex 32  (para cada chave)
bash nginx/gerar-cert-dev.sh
docker compose up -d --build
```

Sem `JWT_SECRET`, `APP_CRYPTO_KEY` e `APP_HMAC_KEY` a aplicação **não sobe**
(fail-fast): perder a chave AES significa perder os dados criptografados —
guarde-a também no gerenciador de segredos junto com os backups.

# Manual: Limpeza dos dados do banco (reset do sistema)

Este manual descreve como apagar os dados de teste do sistema. **Nada é executado
automaticamente** — cada comando deve ser lido, entendido e executado por você.

O banco é **MariaDB 11**, rodando no contêiner Docker `mariadb_db`, banco de dados
`triagem_odonto` (usuário `triagem`, senha no arquivo `.env` da raiz do projeto).

## Antes de começar

1. **Faça backup** (recomendado, mesmo sendo dados de teste):

   ```bash
   docker exec mariadb_db mariadb-dump -u root -p"$MARIADB_ROOT_PASSWORD" triagem_odonto > backup-triagem-$(date +%F-%H%M).sql
   ```

   (execute na pasta do projeto, onde fica o `.env`; ou informe a senha de root
   manualmente quando o comando pedir).

2. **Pare o backend** para evitar escrita durante a limpeza:

   ```bash
   docker compose stop backend
   ```

   O MariaDB deve continuar rodando (`docker compose ps` deve mostrar `mariadb_db` ativo).

---

## Opção A — Limpar somente os dados operacionais (recomendado)

Apaga guias, pacientes, auditoria e materiais de apresentação. **Mantém** usuários,
especialidades, unidades, perguntas da triagem, regras de classificação e as
Configurações Gerais (cores, logo, timbre, município etc.).

```bash
docker exec -i mariadb_db mariadb -u root -p"$MARIADB_ROOT_PASSWORD" triagem_odonto <<'SQL'
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE encaminhamento_triagem;
TRUNCATE TABLE encaminhamentos;
TRUNCATE TABLE pacientes;
TRUNCATE TABLE auditoria;
TRUNCATE TABLE slides;
SET FOREIGN_KEY_CHECKS = 1;
SQL
```

Depois disso, torne a subir o backend:

```bash
docker compose start backend
```

---

## Opção B — Zerar tudo (estado de fábrica)

Apaga **todos os dados**, incluindo usuários, configurações, especialidades etc.
Ao reiniciar, o sistema recria as tabelas e cadastra o administrador padrão
(CPF `123.456.789-09`, senha `admin123` — troque no primeiro acesso).

1. Truncate de todas as tabelas:

   ```bash
   docker exec -i mariadb_db mariadb -u root -p"$MARIADB_ROOT_PASSWORD" triagem_odonto <<'SQL'
   SET FOREIGN_KEY_CHECKS = 0;
   TRUNCATE TABLE encaminhamento_triagem;
   TRUNCATE TABLE encaminhamentos;
   TRUNCATE TABLE pacientes;
   TRUNCATE TABLE auditoria;
   TRUNCATE TABLE slides;
   TRUNCATE TABLE usuarios;
   TRUNCATE TABLE especialidades;
   TRUNCATE TABLE unidades;
   TRUNCATE TABLE perguntas;
   TRUNCATE TABLE classificacao_risco;
   TRUNCATE TABLE configuracao_sistema;
   SET FOREIGN_KEY_CHECKS = 1;
   SQL
   ```

2. Reinicie o backend (ele recria o admin padrão ao detectar o banco vazio):

   ```bash
   docker compose start backend   # ou: docker compose up -d backend
   ```

3. Acesse com o admin padrão e reconfigure o sistema (Configurações Gerais,
   especialidades, unidades, gestores e dentistas).

> **Nota:** se em algum momento foi criada a coluna `url_principal` em
> `configuracao_sistema` (teste de 2026-08-23), ela permanece vazia e sem uso.
> Para removê-la:
>
> ```bash
> docker exec -i mariadb_db mariadb -u root -p"$MARIADB_ROOT_PASSWORD" triagem_odonto \
>   -e "ALTER TABLE configuracao_sistema DROP COLUMN url_principal;"
> ```

---

## Opção C — Apagar o banco por completo (mais drástico)

Destrói o volume do MariaDB: perde **absolutamente tudo** do banco (arquivos de
upload ficam em outro volume e são mantidos).

```bash
docker compose down
docker volume rm triagem-odonto-spring_mariadb_data   # confirme o nome com: docker volume ls
docker compose up -d
```

Ao subir, o banco é recriado vazio, as tabelas são geradas pelo Hibernate e o
admin padrão é cadastrado automaticamente.

---

## Verificação

Depois da limpeza, com o backend no ar:

```bash
# Confere o que sobrou em cada tabela
docker exec -i mariadb_db mariadb -u root -p"$MARIADB_ROOT_PASSWORD" triagem_odonto \
  -e "SELECT 'encaminhamentos' t, COUNT(*) n FROM encaminhamentos
      UNION ALL SELECT 'pacientes', COUNT(*) FROM pacientes
      UNION ALL SELECT 'usuarios', COUNT(*) FROM usuarios;"
```

E abra o sistema no navegador: a lista de encaminhamentos deve estar vazia e,
na Opção B/C, o login deve aceitar o admin padrão.

## Limpeza dos uploads (opcional)

Logos, timbres, favicons e slides ficam no volume `uploads_data`. Para apagar
também essas imagens:

```bash
docker exec mariadb_db true 2>/dev/null;  # apenas confirma Docker no ar
docker compose stop backend
docker run --rm -v triagem-odonto-spring_uploads_data:/uploads alpine sh -c "rm -rf /uploads/*"
docker compose start backend
```

> Atenção: apagando os uploads, a logo/timbre atuais somem das configurações.
> Reenvie-os na tela de Configurações Gerais, se quiser mantê-los.

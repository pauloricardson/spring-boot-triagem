# Backend — API de Encaminhamento Odontológico (Spring Boot)

Reescrita do backend Node/Express + MongoDB em **Java 17 / Spring Boot 3**, com banco
**MariaDB** e execução via **Docker**.

## Arquitetura

Camadas separadas para facilitar evolução e testes (princípios SOLID):

- `controller/` — apenas HTTP: recebe requisições e devolve respostas.
- `service/` — regras de negócio e validações (nada de HTTP aqui).
- `repository/` — acesso a dados via Spring Data JPA.
- `entity/` — modelo persistido (MariaDB).
- `dto/` — contratos de entrada/saída (nunca expomos a senha, por exemplo).
- `security/` — emissão/verificação de JWT e filtro de autenticação.
- `common/` — exceções de regra de negócio, validação de CPF, tratamento global de erros.
- `config/` — segurança por perfil de rota, CORS, arquivos estáticos e seed do admin.

## Rodando

Tudo sobe com Docker Compose a partir da raiz do projeto:

```bash
docker compose up -d --build
```

Sobe quatro containers (frontend, backend, MariaDB e Nginx com TLS). O backend
não publica porta: o Nginx de entrada encaminha `/api` e `/uploads` para ele.
Em desenvolvimento use `docker compose -f docker-compose.yml -f docker-compose.dev.yml up`
(expe o backend na 5000 para o proxy do Vite).

Admin padrão criado na primeira execução: **CPF 123.456.789-09 / senha admin123**.

### Variáveis de ambiente (backend)

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `DB_HOST` / `DB_PORT` / `DB_NAME` | `localhost` / `3306` / `triagem_odonto` | Conexão MariaDB |
| `DB_USER` / `DB_PASSWORD` | `triagem` / `triagem` | Credenciais do banco |
| `JWT_SECRET` | (defina em produção!) | Chave HMAC dos tokens |
| `UPLOAD_DIR` | `/app/uploads` | Diretório das imagens dos slides |

## Notas de compatibilidade

- As respostas mantêm o formato do backend anterior: ids como `_id`, `createdAt`/`updatedAt`
  em cada documento e erros como `{ "erro": "..." }`.
- Os papéis (admin/gestor/dentista) e as rotas são exatamente os mesmos do backend Node.

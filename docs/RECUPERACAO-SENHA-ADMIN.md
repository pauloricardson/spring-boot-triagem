# Recuperação de senha do administrador

Senha redefinifda: minhaSenha123

O sistema **não possui** fluxo de "esqueci minha senha" por e-mail. Se a senha do
administrador for perdida, use o comando de emergência descrito neste documento.

O comando é implementado em
`backend/src/main/java/com/triagem/odonto/config/AdminPasswordReset.java`.
Ele só executa quando o argumento `--reset-admin-senha` é passado na inicialização
da aplicação — em uso normal, nada muda.

## Requisitos da nova senha

- Mínimo de **6 caracteres**;
- **Não pode** ser igual à senha padrão (`12345`).

## Como redefinir (produção, via Docker)

1. Reconstrua a imagem do backend se a classe ainda não estiver na imagem atual
   (normalmente só é necessário na primeira vez):

   ```bash
   docker compose up -d --build backend
   ```

2. Pare o backend e execute o reset:

   ```bash
   docker compose stop backend
   docker compose run --rm backend java -jar app.jar --reset-admin-senha=NovaSenha123
   docker compose start backend
   ```

3. Confirme no log a mensagem:

   ```
   Senha do administrador '...' redefinida com sucesso via reset de emergência.
   ```

4. Faça login normalmente com o CPF do admin e a nova senha.

## Com vários administradores

Por padrão, o comando redefine a senha do **primeiro** admin encontrado. Para
escolher um admin específico, informe o CPF:

```bash
docker compose run --rm backend java -jar app.jar \
  --reset-admin-senha=NovaSenha123 --reset-admin-cpf=12345678909
```

## Efeitos colaterais

- Todos os tokens JWT emitidos antes do reset são **invalidados**: o admin
  precisará entrar novamente em todos os dispositivos/navegadores.
- A troca é registrada no log da aplicação (não na auditoria do banco).

## Solução de problemas

| Mensagem no log | Causa |
|---|---|
| `Reset de senha do admin abortado: a senha deve ter ao menos 6 caracteres...` | Senha curta demais ou igual à padrão. |
| `Reset de senha do admin abortado: nenhum usuário administrador encontrado.` | Não existe usuário com papel `admin` no banco. |
| `Admin com CPF informado em --reset-admin-cpf não encontrado.` | CPF não corresponde a nenhum admin (use apenas dígitos). |
| O comando parece não fazer nada. | A imagem do backend está antiga, sem a classe. Rode `docker compose up -d --build backend` e repita. |

## Como testar (ambiente de testes)

1. Entre no sistema e troque a senha do admin para algo que você vai "esquecer";
   depois faça logout.
2. Execute os passos da seção "Como redefinir".
3. Confirme que o login funciona com a nova senha e falha com a antiga.
4. Teste também uma senha inválida (`--reset-admin-senha=123`) e confira no log
   a mensagem de aborto.

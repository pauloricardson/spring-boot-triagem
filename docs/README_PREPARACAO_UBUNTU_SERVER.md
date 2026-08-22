# Preparação do Ubuntu Server para Operação da Aplicação Triagem Odonto

> **Objetivo:** preparar um Ubuntu Server para colocar a aplicação em produção utilizando Docker, Docker Compose, MariaDB, Spring Boot, React, Nginx e HTTPS com Let's Encrypt.

> **Importante:** execute os passos **exatamente na ordem apresentada**. Os comandos abaixo foram organizados a partir do procedimento utilizado no servidor da aplicação.

---

## 1. Pré-requisitos

Antes de começar, tenha:

- Ubuntu Server funcionando;
- acesso SSH ao servidor;
- usuário com `sudo`;
- IP público do servidor;
- domínio apontando para o IP público;
- acesso ao repositório GitHub da aplicação;
- portas `80` e `443` liberadas para a Internet;
- porta `22` liberada para SSH.

No ambiente utilizado, o domínio foi:

```text
triagem-odonto.sytes.net
```

O DNS deve ser conferido antes da emissão do certificado.

---

# 2. Acessar o servidor

Conecte-se por SSH:

```bash
ssh -i minha-chave.pem ubuntu@IP_DO_SERVIDOR
```

Confirme o usuário:

```bash
whoami
```

Deve retornar:

```text
ubuntu
```

---

# 3. Atualizar o Ubuntu

Execute:

```bash
sudo apt update
sudo apt upgrade -y
```

Depois confira se existem atualizações pendentes:

```bash
apt list --upgradable
```

Se o sistema solicitar reinicialização, reinicie:

```bash
sudo reboot
```

Depois conecte-se novamente por SSH.

---

# 4. Instalar ferramentas básicas

Execute:

```bash
sudo apt install -y git curl wget unzip nano ca-certificates openssl dnsutils
```

Confirme o Git:

```bash
git --version
```

---

# 5. Configurar acesso ao GitHub

Crie uma chave SSH:

```bash
ssh-keygen -t ed25519 -C "aws-triagem-odonto"
```

Pressione `Enter` para aceitar o caminho padrão:

```text
/home/ubuntu/.ssh/id_ed25519
```

Exiba a chave pública:

```bash
cat ~/.ssh/id_ed25519.pub
```

Copie toda a linha exibida.

Cadastre essa chave no GitHub, na conta que possui acesso ao repositório da aplicação.

Depois teste:

```bash
ssh -T git@github.com
```

A autenticação deve ser reconhecida pelo GitHub.

---

# 6. Clonar o projeto

Volte para o diretório inicial:

```bash
cd ~
```

Clone o projeto:

```bash
git clone git@github.com:pauloricardson/spring-boot-triagem.git
```

Entre no projeto:

```bash
cd ~/spring-boot-triagem
```

Confirme os arquivos:

```bash
ls
```

A estrutura esperada inclui:

```text
README.md
backend
client
docker-compose.dev.yml
docker-compose.yml
docs
nginx
scripts
```

---

# 7. Configurar o arquivo `.env`

O arquivo `.env` deve existir no diretório principal do projeto.

Crie/edite:

```bash
nano .env
```

Preencha as variáveis conforme a configuração utilizada pela aplicação.

> **Atenção:** não coloque senhas reais no GitHub e não compartilhe o conteúdo do `.env`.

Depois salve o arquivo e proteja suas permissões:

```bash
chmod 600 .env
```

Confirme:

```bash
ls -la .env
```

---

# 8. Instalar e Confirmar Docker

## 8.1 Remover versões antigas

Antes de instalar o Docker, remova pacotes antigos ou conflitantes, caso existam:

```bash
sudo apt remove -y docker.io docker-doc docker-compose podman-docker containerd runc
```

## 8.2 Atualizar o sistema e instalar pré-requisitos

Atualize os índices de pacotes:

```bash
sudo apt update
```

Instale os pacotes necessários para adicionar o repositório oficial do Docker:

```bash
sudo apt install -y ca-certificates curl
```

## 8.3 Adicionar a chave oficial do Docker

Crie o diretório para as chaves de repositórios:

```bash
sudo install -m 0755 -d /etc/apt/keyrings
```

Baixe a chave oficial:

```bash
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg   -o /etc/apt/keyrings/docker.asc
```

Ajuste a permissão da chave:

```bash
sudo chmod a+r /etc/apt/keyrings/docker.asc
```

## 8.4 Adicionar o repositório oficial do Docker

Execute:

```bash
echo   "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu   $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" |   sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
```

Atualize novamente os índices de pacotes:

```bash
sudo apt update
```

## 8.5 Instalar Docker Engine e Docker Compose

Instale o Docker Engine, CLI, containerd, Buildx e o plugin do Docker Compose:

```bash
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

## 8.6 Iniciar o serviço Docker

Configure o Docker para iniciar automaticamente com o sistema:

```bash
sudo systemctl enable docker
```

Inicie o serviço:

```bash
sudo systemctl start docker
```

Ou, de forma equivalente, habilite e inicie em um único comando:

```bash
sudo systemctl enable --now docker
```

## 8.7 Permitir executar Docker sem `sudo`

Para permitir que o usuário `ubuntu` execute comandos Docker sem precisar utilizar `sudo`, adicione-o ao grupo `docker`:

```bash
sudo usermod -aG docker ubuntu
```

**Importante:** a alteração do grupo só será aplicada a uma nova sessão. Saia da sessão SSH e conecte-se novamente:

```bash
exit
```

Depois faça o login novamente no servidor.

Confira os grupos do usuário:

```bash
groups
```

O grupo `docker` deverá aparecer na lista.

## 8.8 Confirmar Docker

Verifique se o Docker está instalado:

```bash
docker --version
```

Verifique o Docker Compose:

```bash
docker compose version
```

Teste o acesso ao Docker sem `sudo`:

```bash
docker ps
```

Se o comando funcionar, a configuração do grupo `docker` está correta.

## 8.9 Testar a instalação

Execute o container oficial de teste:

```bash
docker run hello-world
```

Se a instalação estiver correta, será exibida a mensagem:

```text
Hello from Docker!
```

## 8.10 Confirmar o serviço Docker

Verifique o estado do serviço:

```bash
sudo systemctl status docker
```

O serviço deve estar:

```text
active (running)
```

Também é possível verificar de forma objetiva:

```bash
systemctl is-active docker
```

O resultado esperado é:

```text
active
```

## 8.11 Comandos de verificação resumidos

Após a instalação, os principais comandos para confirmar o ambiente são:

```bash
docker --version
docker compose version
docker ps
systemctl is-active docker
```

Se todos funcionarem corretamente, o Docker e o Docker Compose estão prontos para executar a aplicação.

> **Observação de segurança:** adicionar o usuário ao grupo `docker` permite executar comandos com privilégios equivalentes aos do sistema Docker. Portanto, esse acesso deve ser concedido somente a usuários confiáveis.

---

# 9. Configurar firewall

Se o servidor utilizar UFW, libere somente as portas necessárias:

```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
```

Ative:

```bash
sudo ufw enable
```

Confira:

```bash
sudo ufw status
```

## Portas que NÃO devem ser publicadas

Não é necessário liberar publicamente:

```text
3306 - MariaDB
5000 - Spring Boot
```

O acesso externo deve ocorrer pelo Nginx.

---

# 10. Confirmar DNS

Antes de configurar o certificado, o domínio precisa resolver para o IP público do servidor.

Execute:

```bash
nslookup triagem-odonto.sytes.net
```

Confirme se o endereço retornado é o IP público correto do servidor.

**Não avance para o Let's Encrypt se o DNS estiver incorreto.**

---

# 11. Criar certificado provisório

O Nginx da aplicação precisa dos arquivos:

```text
nginx/certs/fullchain.pem
nginx/certs/privkey.pem
```

Na primeira instalação, esses arquivos ainda podem não existir.

O projeto possui um script para criar certificados provisórios:

```bash
sudo bash nginx/gerar-cert-dev.sh
```

Confira:

```bash
ls -la nginx/certs/
```

Devem existir:

```text
fullchain.pem
privkey.pem
```

> O certificado criado neste passo é apenas provisório. Ele serve para permitir que o Nginx suba antes da emissão do certificado oficial.

---

# 12. Construir os containers

Ainda dentro de:

```text
~/spring-boot-triagem
```

execute:

```bash
sudo docker compose -f docker-compose.yml build
```

Aguarde a conclusão.

Se o build terminar com erro, **não avance**. Corrija o erro antes de iniciar os containers.

---

# 13. Iniciar a aplicação

Execute:

```bash
sudo docker compose -f docker-compose.yml up -d
```

Confira:

```bash
sudo docker ps
```

Devem existir quatro serviços principais:

```text
nginx_tls
client_react
backend_spring
mariadb_db
```

O banco deve aparecer como:

```text
Up (healthy)
```

---

# 14. Verificar o MariaDB

Execute:

```bash
sudo docker logs mariadb_db --tail 50
```

Procure uma mensagem indicando:

```text
ready for connections
```

Também confira:

```bash
sudo docker ps
```

O container `mariadb_db` deve estar `healthy`.

**Não avance se o MariaDB não estiver saudável.**

---

# 15. Verificar o Spring Boot

Execute:

```bash
sudo docker logs backend_spring --tail 100
```

O backend deve iniciar sem erros e conseguir conectar ao banco.

O ambiente utilizado apresentou:

```text
HikariPool-1 - Start completed
```

e a aplicação Spring Boot iniciou corretamente.

Se houver erro de banco, confira principalmente:

- `.env`;
- nome do banco;
- usuário;
- senha;
- endereço do banco;
- configuração do Docker Compose.

**Não avance para o HTTPS se o backend não estiver funcionando.**

---

# 16. Verificar o Nginx

Execute:

```bash
sudo docker logs nginx_tls --tail 100
```

O Nginx deve permanecer em execução.

Confira:

```bash
sudo docker ps
```

O container deve aparecer como:

```text
nginx_tls   Up
```

Se aparecer:

```text
Restarting
```

verifique os logs.

Um erro como:

```text
cannot load certificate "/etc/nginx/certs/fullchain.pem"
```

significa que os certificados esperados pelo Nginx não existem ou não estão disponíveis.

Nesse caso, volte para o passo 11.

---

# 17. Instalar o Certbot

Somente depois que o Nginx estiver funcionando, instale o Certbot:

```bash
sudo apt update
sudo apt install -y certbot
```

Confirme:

```bash
certbot --version
```

---

# 18. Emitir o certificado Let's Encrypt

Antes de executar, confirme novamente:

```bash
nslookup triagem-odonto.sytes.net
```

e:

```bash
sudo docker ps
```

O Nginx deve estar `Up`.

Agora execute o script do projeto:

```bash
sudo bash scripts/certificado-letsencrypt.sh triagem-odonto.sytes.net
```

**O domínio é obrigatório.**

Não execute:

```bash
scripts/certificado-letsencrypt.sh
```

O comando correto é:

```bash
sudo bash scripts/certificado-letsencrypt.sh triagem-odonto.sytes.net
```

---

# 19. Confirmar o certificado

Depois da emissão:

```bash
sudo ls -la /etc/letsencrypt/live/triagem-odonto.sytes.net/
```

Devem existir arquivos como:

```text
fullchain.pem
privkey.pem
```

O script do projeto também sincroniza esses arquivos para:

```text
~/spring-boot-triagem/nginx/certs/
```

Confira:

```bash
ls -la ~/spring-boot-triagem/nginx/certs/
```

---

# 20. Confirmar o Nginx após o certificado oficial

Execute:

```bash
sudo docker compose -f docker-compose.yml restart nginx_tls
```

Depois:

```bash
sudo docker ps
```

O resultado esperado é:

```text
nginx_tls       Up
client_react    Up
backend_spring  Up
mariadb_db      Up (healthy)
```

Confira os logs:

```bash
sudo docker logs nginx_tls --tail 50
```

Não deve existir erro de carregamento de certificado.

---

# 21. Testar HTTPS

Abra no navegador:

```text
https://triagem-odonto.sytes.net
```

Ou teste pelo terminal:

```bash
curl -I https://triagem-odonto.sytes.net
```

O servidor deve responder por HTTPS.

---

# 22. Configurar renovação automática do certificado

O certificado Let's Encrypt precisa ser renovado periodicamente.

Teste primeiro:

```bash
sudo certbot renew --dry-run
```

Se o teste for concluído sem erro, configure a renovação automática.

Edite o crontab do root:

```bash
sudo crontab -e
```

Adicione:

```cron
0 3 * * * certbot renew --webroot -w /home/ubuntu/spring-boot-triagem/acme-webroot --quiet --deploy-hook 'bash /home/ubuntu/spring-boot-triagem/scripts/certificado-sincronizar.sh triagem-odonto.sytes.net'
```

Isso verifica a renovação diariamente às 03:00.

---
# 23. Atualizar o Sistema em Produção

Após realizar alterações no repositório e executar `git push`, atualize manualmente a aplicação no Ubuntu Server.

## 23.1 Acessar o projeto

```bash
cd ~/spring-boot-triagem
```

## 23.2 Atualizar o código

```bash
git pull origin main
```

## 23.3 Recriar a aplicação

```bash
docker compose up -d --build
```

O `--build` garante que a imagem do Spring Boot seja reconstruída com o código atualizado.

## 23.4 Verificar os containers

```bash
docker compose ps
```

## 23.5 Verificar o backend

```bash
docker logs backend_spring --tail 100
```

Procure por:

```text
Started TriagemOdontoApplication
```

> **Importante:** não execute `docker compose down -v` durante uma atualização, pois isso pode remover os volumes utilizados pelo MariaDB e causar perda de dados.

---

# 24. Checklist final

O servidor só deve ser considerado pronto quando todos os itens abaixo estiverem OK:

- [ ] Ubuntu atualizado
- [ ] SSH funcionando
- [ ] Git instalado
- [ ] Chave SSH configurada no GitHub
- [ ] Repositório clonado
- [ ] `.env` configurado
- [ ] Docker funcionando
- [ ] Docker Compose funcionando
- [ ] Firewall configurado
- [ ] DNS apontando para o servidor
- [ ] Certificado provisório criado
- [ ] Containers construídos
- [ ] MariaDB `healthy`
- [ ] Spring Boot funcionando
- [ ] React funcionando
- [ ] Nginx funcionando
- [ ] Certbot instalado
- [ ] Certificado Let's Encrypt emitido
- [ ] Certificado sincronizado
- [ ] HTTPS funcionando
- [ ] Renovação automática configurada

---

# 24. Comandos essenciais de operação

## Ver containers

```bash
sudo docker ps
```

## Ver todos os containers

```bash
sudo docker ps -a
```

## Ver logs do backend

```bash
sudo docker logs backend_spring --tail 100
```

## Ver logs do frontend

```bash
sudo docker logs client_react --tail 100
```

## Ver logs do Nginx

```bash
sudo docker logs nginx_tls --tail 100
```

## Ver logs do MariaDB

```bash
sudo docker logs mariadb_db --tail 100
```

## Acompanhar logs do backend

```bash
sudo docker logs -f backend_spring
```

## Reiniciar a aplicação

```bash
cd ~/spring-boot-triagem
sudo docker compose -f docker-compose.yml restart
```

## Parar a aplicação

```bash
cd ~/spring-boot-triagem
sudo docker compose -f docker-compose.yml down
```

## Iniciar a aplicação

```bash
cd ~/spring-boot-triagem
sudo docker compose -f docker-compose.yml up -d
```

---

# 25. Atualizar a aplicação

Quando houver uma nova versão no GitHub:

```bash
cd ~/spring-boot-triagem
```

Atualize o código:

```bash
git pull
```

Reconstrua as imagens:

```bash
sudo docker compose -f docker-compose.yml build
```

Suba a nova versão:

```bash
sudo docker compose -f docker-compose.yml up -d
```

Confira:

```bash
sudo docker ps
```

E verifique os logs:

```bash
sudo docker logs backend_spring --tail 100
```

---

# 26. Ordem correta de implantação

A ordem resumida e obrigatória é:

```text
1. Ubuntu
   ↓
2. Atualização do sistema
   ↓
3. Ferramentas básicas
   ↓
4. SSH/GitHub
   ↓
5. Clone do projeto
   ↓
6. Configuração do .env
   ↓
7. Docker
   ↓
8. Firewall
   ↓
9. DNS
   ↓
10. Certificado provisório
   ↓
11. Build
   ↓
12. Subir containers
   ↓
13. Validar MariaDB
   ↓
14. Validar Spring Boot
   ↓
15. Validar Nginx
   ↓
16. Instalar Certbot
   ↓
17. Emitir Let's Encrypt
   ↓
18. Sincronizar certificado
   ↓
19. Reiniciar Nginx
   ↓
20. Testar HTTPS
   ↓
21. Configurar renovação automática
   ↓
22. Servidor em produção
```

**Regra principal:** se uma etapa apresentar erro, pare e corrija antes de continuar para a próxima.

---

# 27. Estrutura final esperada

```text
/home/ubuntu/
└── spring-boot-triagem/
    ├── .env
    ├── backend/
    ├── client/
    ├── docs/
    ├── nginx/
    │   └── certs/
    │       ├── fullchain.pem
    │       └── privkey.pem
    ├── scripts/
    ├── docker-compose.yml
    └── README.md
```

Containers:

```text
Internet
   |
   | :80 / :443
   v
+----------------+
|    nginx_tls   |
+-------+--------+
        |
        +------------------+
        |                  |
        v                  v
+---------------+   +---------------+
|  client_react |   | backend_spring|
+---------------+   +-------+-------+
                            |
                            v
                     +-------------+
                     | mariadb_db  |
                     |   healthy   |
                     +-------------+
```

Quando essa estrutura estiver funcionando e o acesso abaixo abrir corretamente:

```text
https://triagem-odonto.sytes.net
```

o servidor estará preparado para operação da aplicação.

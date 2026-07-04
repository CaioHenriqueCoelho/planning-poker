# 🃏 nexti-poker — Portal de Planning Poker

Portal interno com **Planning Poker** em tempo real (WebSockets) e login corporativo via **Google**. Monorepo com dois pacotes: `backend` (Node + Express + Socket.IO) e `frontend` (React + Vite).

---

## Estrutura

```
nexti-poker/
├── backend/                     # API + WebSocket (Node, ESM)
│   ├── server.js                # entry point
│   └── src/
│       ├── config.js            # variáveis de ambiente centralizadas
│       ├── app.js               # Express (rotas /health, /api/auth, static)
│       ├── logger.js
│       ├── routes/authRoutes.js # POST /api/auth/google, GET /api/auth/me
│       ├── services/            # authService, tokenService, googleVerifier, roomService
│       ├── domain/              # regras puras (auth, rooms, votes)
│       ├── store/roomStore.js   # estado em memória (salas)
│       └── sockets/             # io + handlers das salas
├── frontend/                    # React + Vite
│   └── src/
│       ├── auth/AuthContext.jsx # login Google + sessão (token)
│       ├── pages/               # Login, Dashboard, Home, Room
│       ├── components/          # Sidebar, Layout, ProtectedRoute
│       └── socket.js
├── Dockerfile                   # build multi-stage (frontend + backend)
├── docker-compose.yml           # sobe tudo em 1 container
└── package.json                 # scripts raiz (dev com concurrently)
```

Autenticação: o frontend obtém um **ID token do Google** (Google Identity Services), envia ao backend em `POST /api/auth/google`; o backend valida o token com o Google (assinatura, `aud`, `email_verified` e, opcionalmente, o domínio) e emite um **token de sessão próprio** (HMAC). Não usa Firebase.

---

## Pré-requisitos

- **Node.js 18+** (dev local) — o app usa ESM (`"type": "module"`).
- **Docker** + **Docker Compose** (para rodar em container / deploy).
- Um **Google OAuth Client ID** (tipo *Web application*).

---

## 1) Configurar o Google OAuth (obrigatório)

O login depende de um **OAuth Client ID** do Google Cloud.

1. Acesse o [Google Cloud Console](https://console.cloud.google.com) → **APIs e Serviços → Credenciais**.
2. Em **IDs do cliente OAuth 2.0**, use um cliente do tipo **Web** já existente ou crie um novo.
3. Copie o **Client ID** (formato `123456789-xxxx.apps.googleusercontent.com`).
4. Em **Origens JavaScript autorizadas**, adicione **todas** as URLs de onde o app roda:
   - Dev (npm): `http://localhost:4200`
   - Docker local: `http://localhost:3001`
   - Produção: `https://seu-dominio.com`  *(o Google **não** aceita IP puro nem `http://` fora de `localhost`)*
5. Salve (a propagação leva 1–2 minutos).

> O **mesmo** Client ID vai no frontend (`VITE_GOOGLE_CLIENT_ID`) e no backend (`GOOGLE_CLIENT_ID`).

---

## 2) Variáveis de ambiente

Há **dois** arquivos `.env` (um em cada pacote) — os mesmos são usados tanto em dev quanto no Docker. Não é preciso um `.env` na raiz.

### `backend/.env`

| Variável             | Obrigatória     | Padrão            | Descrição                                                        |
|----------------------|:---------------:|-------------------|------------------------------------------------------------------|
| `PORT`               | não             | `3001`            | Porta do servidor (no Docker é forçada para 3001).               |
| `NODE_ENV`           | não             | `development`     | Em `production` o backend serve o frontend buildado.             |
| `FRONTEND_URL`       | não             | `*`               | Origem permitida no CORS. Em prod, use a URL real (https).       |
| `GOOGLE_CLIENT_ID`   | **sim**         | —                 | Client ID do Google. Valida o `aud` do ID token.                 |
| `ALLOWED_DOMAIN`     | não             | `nexti.com`       | Domínio de e-mail permitido no login.                            |
| `ONLY_NEXTI_PLAYERS` | não             | `true`            | `true` = só `@ALLOWED_DOMAIN`; `false` = qualquer conta Google.  |
| `AUTH_SECRET`        | **sim (prod)**  | dev fallback      | Segredo HMAC dos tokens de sessão. **Defina** em produção.       |
| `AUTH_TOKEN_TTL`     | não             | `604800` (7 dias) | Validade do token de sessão, em segundos.                        |

Gere um `AUTH_SECRET` forte:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### `frontend/.env`

| Variável                 | Obrigatória | Descrição                                                                 |
|--------------------------|:-----------:|---------------------------------------------------------------------------|
| `VITE_GOOGLE_CLIENT_ID`  | **sim**     | Client ID do Google (mesmo do backend). Injetado no build.                |
| `VITE_SOCKET_URL`        | não         | URL do backend (socket+API). Vazio = mesma origem.                        |
| `VITE_API_URL`           | não         | URL só da API, se diferente do socket. Normalmente vazio.                 |

> Variáveis `VITE_*` são lidas **em tempo de build**. Ao alterá-las, refaça o build (`npm run build`) ou rebuilde a imagem Docker (`docker compose up --build`).

---

## 3) Rodar localmente (sem Docker)

```bash
# na raiz
npm install                 # instala o 'concurrently' da raiz
npm run install:all         # instala deps do backend e do frontend

# configure os .env (se ainda não tiver)
cp backend/.env.example  backend/.env    # preencha GOOGLE_CLIENT_ID e AUTH_SECRET
cp frontend/.env.example frontend/.env   # preencha VITE_GOOGLE_CLIENT_ID

npm run dev                 # sobe backend (3001) e frontend (4200) juntos
```

Acesse `http://localhost:4200`.

---

## 4) Rodar com Docker (um comando)

Container único: o backend serve a API, o WebSocket e o frontend buildado na mesma origem. **Reaproveita os `.env` que você já tem** — o `backend/.env` é lido em runtime (`env_file`) e o `frontend/.env` é lido no build do Vite.

Pré-requisitos: `backend/.env` e `frontend/.env` preenchidos (ver seção 2) e o Docker rodando.

```bash
docker compose up --build
```

Acesse **http://localhost:3001**.

Notas:
- O Compose força `NODE_ENV=production` e `PORT=3001` no container (sobrescreve o `backend/.env`).
- Background: `docker compose up --build -d` · Parar: `docker compose down` · Logs: `docker compose logs -f`.
- Tenha `http://localhost:3001` nas **Origens JavaScript autorizadas** do Google (a porta muda de 4200 → 3001 no Docker).
- Mudou o Client ID ou a URL? Rode com `--build` para reconstruir o frontend.

---

## 5) Deploy na AWS (EC2 + Docker + Nginx + HTTPS)

Roteiro completo em uma instância EC2 Ubuntu, com o app atrás de um Nginx com HTTPS
(o Google exige `https://` e um **domínio** — IP puro não é aceito no login).

### 5.1 Provisionar a instância

- **AMI:** Ubuntu Server 22.04 LTS · **Tipo:** `t3.small` (ou `t2.micro` para testar).
- **Security Group (entrada):** `22` (SSH), `80` (HTTP), `443` (HTTPS).
  A porta `3001` **não** precisa ser exposta — fica interna, atrás do Nginx.
- Associe um **Elastic IP** e aponte seu domínio (registro **A**) para ele, ex.: `poker.nexti.com`.

### 5.2 Instalar Docker

Conecte na instância (`ssh ubuntu@SEU_IP`). Jeito mais curto, pelo repositório do Ubuntu — como **root** (ou use `sudo` na frente de cada comando):

```bash
apt update
apt install -y docker.io docker-compose-v2 git
systemctl enable --now docker

docker --version
docker compose version
```

> O pacote `docker-compose-v2` é o que fornece o comando `docker compose`.
> Com um usuário comum (não root), use `sudo` e habilite o Docker sem `sudo` com:
> `sudo usermod -aG docker $USER && newgrp docker`.

<details>
<summary>Alternativa: repositório oficial do Docker (versão mais recente)</summary>

```bash
apt-get update
apt-get install -y ca-certificates curl gnupg git
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
chmod a+r /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```
</details>

### 5.3 Clonar o projeto e configurar os `.env`

```bash
git clone SEU_REPO nexti-poker
cd nexti-poker

cp backend/.env.example  backend/.env
cp frontend/.env.example frontend/.env

nano backend/.env
#   GOOGLE_CLIENT_ID=...           (mesmo do frontend)
#   AUTH_SECRET=...                (gere um forte)
#   FRONTEND_URL=https://poker.nexti.com
#   ONLY_NEXTI_PLAYERS=true

nano frontend/.env
#   VITE_GOOGLE_CLIENT_ID=...      (mesmo do backend)
```

### 5.4 Subir o container

```bash
docker compose up --build -d
docker compose logs -f          # Ctrl+C para sair dos logs
curl localhost:3001/health      # deve responder {"status":"ok",...}
```

### 5.5 Nginx como reverse proxy (com WebSocket)

```bash
sudo apt-get install -y nginx
sudo nano /etc/nginx/sites-available/nexti-poker
```

Conteúdo (troque `poker.nexti.com`):

```nginx
server {
    listen 80;
    server_name poker.nexti.com;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # necessário para o Socket.IO (WebSocket)
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/nexti-poker /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

### 5.6 HTTPS com Let's Encrypt (certbot)

```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d poker.nexti.com     # emite o certificado e ajusta o Nginx p/ 443
sudo certbot renew --dry-run                 # confirma a renovação automática
```

O certbot passa a servir em `https://` e redireciona `80 → 443` sozinho.

### 5.7 Finalizar no Google e testar

1. Google Cloud → **Credenciais** → seu **Web client** → **Origens JavaScript autorizadas**:
   adicione `https://poker.nexti.com` (e remova origens antigas se quiser).
2. Confirme `FRONTEND_URL=https://poker.nexti.com` no `backend/.env`.
   Se mudou algo, rode `docker compose up --build -d` de novo.
3. Acesse **https://poker.nexti.com** e faça login.

### 5.8 Atualizações futuras

```bash
cd nexti-poker
git pull
docker compose up --build -d
```

> Alternativas gerenciadas: **ECS/Fargate** ou **App Runner** com a mesma imagem, e **ALB + ACM**
> no lugar do Nginx/certbot para o HTTPS. Como o estado das salas é **em memória**, rode 1 instância
> (ou use sticky sessions + store externo para escalar horizontalmente).

---

## Notas de segurança

- Defina um `AUTH_SECRET` forte e único em produção (não use o fallback de dev).
- Mantenha `ONLY_NEXTI_PLAYERS=true` para restringir ao domínio corporativo.
- Sirva sob **HTTPS** em produção (exigido pelo login do Google).
- Nunca versione os arquivos `.env` (já estão no `.gitignore`).

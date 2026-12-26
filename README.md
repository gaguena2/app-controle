# App Controle

Monorepo do App Controle, um sistema de cadastro e controle de clientes.

## Estrutura

```
app-controle/
├── docker-compose.yml     # Banco de dados (MySQL 8.4; Postgres opcional)
├── app-controle-api/      # API REST (Node.js + Express + TypeORM)
└── app-controle-front/    # Frontend (React + Bootstrap)
```

| Projeto | Descrição | README |
|---|---|---|
| `app-controle-api` | API REST de clientes | [app-controle-api/README.md](app-controle-api/README.md) |
| `app-controle-front` | Interface web | [app-controle-front/README.md](app-controle-front/README.md) |

## Pré-requisitos

- Node.js 20+ e npm
- Docker e Docker Compose

## Subir tudo com Docker

```bash
docker compose up -d --build
```

| Serviço | Container | URL |
|---|---|---|
| Front (nginx) | `app-controle-front` | http://localhost:8080 |
| API | `app-controle-api` | http://localhost:3333/api |
| MySQL | `app-controle-mysql` | `localhost:3306` |

A API só inicia depois que o MySQL passa no healthcheck. No container, ela usa `DB_HOST=mysql` (o nome do serviço) e `DB_SYNCHRONIZE=true`.

A URL da API usada pelo front é fixada no build, pelo argumento `VITE_API_URL` no `docker-compose.yml`. Se mudar essa URL, gere a imagem de novo com `docker compose up -d --build front`.

```bash
docker compose logs -f api      # logs da API
docker compose up -d --build    # rebuild depois de alterar o código
docker compose down             # derruba tudo (os dados do banco continuam)
```

> Para desenvolver com `npm run dev`, suba só o banco (`docker compose up -d mysql`). Se o container da API estiver rodando, pare-o antes (`docker compose stop api`), porque os dois usam a porta 3333.

## Desenvolvimento local (sem Docker nas apps)

```bash
# 1. Subir só o banco de dados (MySQL na porta 3306)
docker compose up -d mysql

# 2. Configurar e iniciar a API
cd app-controle-api
cp .env.example .env
npm install
npm run dev
```

A API sobe em `http://localhost:3333/api`. Para testar:

```bash
curl http://localhost:3333/api/health
```

## Banco de dados

O `docker-compose.yml` cria o container `app-controle-mysql` com:

| Variável | Valor |
|---|---|
| Banco | `app_controle` |
| Usuário / senha | `app` / `app` |
| Root | `root` |
| Porta | `3306` |

Os dados ficam no volume `mysql_data`.

Para usar Postgres, descomente o serviço `postgres` no `docker-compose.yml` e, no `.env` da API, use `DB_TYPE=postgres` e `DB_PORT=5432`. Também é preciso instalar o driver: `npm install pg`.

Comandos úteis:

```bash
docker compose up -d mysql  # sobe só o banco
docker compose down         # para o banco (os dados continuam no volume)
docker compose down -v      # para o banco e APAGA os dados
```

A partir da pasta da API também dá para usar `npm run db:up` e `npm run db:down`, que sobem e param só o MySQL.

## Frontend

```bash
cd app-controle-front
cp .env.example .env
npm install
npm run dev               # http://localhost:5173
```

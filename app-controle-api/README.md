# App Controle — API

API REST para cadastro de clientes, feita com Node.js, Express 5 e TypeORM.

## Stack

- **Node.js + TypeScript** (ESM). Em desenvolvimento roda com `tsx`.
- **Express 5**: servidor HTTP.
- **TypeORM**: ORM e migrations. Suporta MySQL, MariaDB, Postgres, Oracle e SQL Server.
- **Zod**: validação do `.env` e dos dados das requisições.
- **mysql2**: driver do MySQL/MariaDB, já instalado.

## Como iniciar

```bash
# Na raiz do monorepo, suba o banco
npm run db:up                # ou: docker compose -f ../docker-compose.yml up -d

# Configure o ambiente
cp .env.example .env

# Instale e rode
npm install
npm run dev
```

A API fica em `http://localhost:3333/api`.

### Scripts

| Script | O que faz |
|---|---|
| `npm run dev` | Roda em modo desenvolvimento, reiniciando a cada alteração (`tsx watch`) |
| `npm run build` | Compila o TypeScript para `dist/` |
| `npm start` | Roda a versão compilada (`dist/server.js`) |
| `npm run db:up` | Sobe o banco via Docker Compose |
| `npm run db:down` | Para o banco |

## Variáveis de ambiente (`.env`)

| Variável | Padrão | Descrição |
|---|---|---|
| `PORT` | `3333` | Porta da API |
| `DB_TYPE` | `mysql` | `mysql`, `mariadb`, `postgres`, `oracle` ou `mssql` |
| `DB_HOST` | `localhost` | Host do banco |
| `DB_PORT` | porta padrão do banco | 3306, 5432, 1521 ou 1433 |
| `DB_USER` | obrigatório | Usuário do banco |
| `DB_PASSWORD` | obrigatório | Senha do banco |
| `DB_NAME` | obrigatório | Nome do banco |
| `DB_SERVICE_NAME` | — | Só para Oracle (ex.: `XEPDB1`). Se vazio, usa `DB_NAME` |
| `DB_SYNCHRONIZE` | `false` | Cria e altera as tabelas a partir das entidades. **Use só em desenvolvimento** |
| `DB_LOGGING` | `false` | Mostra no console o SQL executado |

Cada banco precisa do seu driver: `mysql2` (já instalado), `pg`, `oracledb` ou `mssql`.

## Estrutura

```
src/
├── server.ts              # Bootstrap: conecta no banco e sobe o servidor
├── app.ts                 # Express: cors, json, rotas em /api, tratamento de erros
├── config/
│   ├── env.ts             # Lê e valida o .env com Zod
│   └── data-source.ts     # DataSource do TypeORM (escolhe o banco por DB_TYPE)
├── entities/              # Client (tabela clients) e Address (tabela addresses)
├── repositories/          # Repositórios do TypeORM
├── services/              # Regras de negócio (paginação, unicidade, etc.)
├── controllers/           # Recebem a requisição, validam e respondem
├── validators/            # Schemas Zod
├── utils/document.ts      # Limpeza e validação de CPF/CNPJ
├── routes/                # Definição das rotas
├── middlewares/           # errorHandler
└── errors/AppError.ts     # Erros HTTP (NotFound, Conflict...)
```

O fluxo de uma requisição é: **rota → controller (valida com Zod) → service (regras) → repository (TypeORM)**.

## Endpoints

Todas as rotas usam o prefixo `/api`.

| Método | Rota | Descrição |
|---|---|---|
| GET | `/health` | Verifica se a API está no ar |
| GET | `/clients?page=1&limit=10&search=` | Lista clientes com paginação. `search` filtra por nome ou e-mail |
| GET | `/clients/:id` | Busca um cliente pelo id (UUID) |
| POST | `/clients` | Cria um cliente |
| PUT | `/clients/:id` | Atualiza um cliente. Aceita só parte dos campos |
| DELETE | `/clients/:id` | Remove um cliente (responde 204) |

### Cliente

| Campo | Tipo | Regras |
|---|---|---|
| `id` | uuid | gerado pelo banco |
| `name` | string | obrigatório, de 2 a 150 caracteres |
| `email` | string \| null | opcional, e-mail válido, único, salvo em minúsculas |
| `phone` | string \| null | até 20 caracteres |
| `personType` | `PF` \| `PJ` | deduzido do documento, quando houver. `null` em cadastros antigos |
| `document` | string \| null | CPF ou CNPJ válido (inclusive CNPJ com letras), único, salvo sem pontuação |
| `municipalRegistration` | string \| null | inscrição municipal, até 30 caracteres |
| `addresses` | Address[] | endereços do cliente, com o principal primeiro |
| `active` | boolean | padrão `true` |
| `createdAt` / `updatedAt` | date | preenchidos automaticamente |

### Endereço (`addresses`)

| Campo | Tipo | Regras |
|---|---|---|
| `id` | uuid | gerado pelo banco. No PUT, envie para manter ou editar um endereço existente |
| `street`, `district`, `city` | string | obrigatórios |
| `number` | string | obrigatório, até 20 caracteres. Use `SN` se não houver |
| `complement` | string \| null | até 100 caracteres |
| `state` | string | obrigatório, sigla da UF |
| `zipCode` | string | obrigatório, 8 dígitos, salvo sem pontuação |
| `cityIbgeCode` | string \| null | código IBGE do município, 7 dígitos |
| `isPrimary` | boolean | só um por cliente. Se nenhum for marcado, vale o primeiro |

No PUT, a lista `addresses` **substitui** a atual: endereços que ficarem de fora são excluídos. Se `addresses` não for enviado, nada muda. Ao excluir o cliente, os endereços são excluídos junto.

Exemplo:

```bash
curl -X POST http://localhost:3333/api/clients \
  -H "Content-Type: application/json" \
  -d '{"name":"Maria Silva","email":"maria@exemplo.com","phone":"11999999999"}'
```

A listagem responde neste formato:

```json
{ "data": [ ... ], "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 } }
```

### Erros

| Status | Quando acontece | Corpo |
|---|---|---|
| 400 | Falha de validação (Zod) | `{ "error": "Validation failed", "details": [{ "field", "message" }] }` |
| 404 | Cliente não encontrado | `{ "error": "Client not found" }` |
| 409 | E-mail ou documento já cadastrado | `{ "error": "Email already in use" }` |
| 500 | Erro inesperado | `{ "error": "Internal server error" }` |

## Migrations (TypeORM)

Hoje o schema é criado pelo `DB_SYNCHRONIZE=true`, que altera as tabelas sozinho a partir das entidades. Isso serve em desenvolvimento, mas **em produção use migrations** e deixe `DB_SYNCHRONIZE=false`.

O TypeORM já traz migrations, então não é preciso instalar outra biblioteca. Para configurar:

**1.** Em `src/config/data-source.ts`, adicione as migrations ao objeto `common`:

```ts
migrations: ["src/migrations/*.ts"],
```

**2.** No `package.json`, adicione os scripts. Como o projeto é ESM, o CLI roda via `tsx`:

```json
"typeorm": "tsx ./node_modules/typeorm/cli.js -d src/config/data-source.ts",
"migration:generate": "npm run typeorm -- migration:generate src/migrations/Migration",
"migration:create": "tsx ./node_modules/typeorm/cli.js migration:create src/migrations/Migration",
"migration:run": "npm run typeorm -- migration:run",
"migration:revert": "npm run typeorm -- migration:revert",
"migration:show": "npm run typeorm -- migration:show"
```

**3.** Use:

| Comando | O que faz |
|---|---|
| `npm run migration:generate` | Compara as entidades com o banco e gera uma migration com a diferença |
| `npm run migration:create` | Cria uma migration vazia, para escrever o SQL à mão |
| `npm run migration:run` | Aplica as migrations pendentes |
| `npm run migration:revert` | Desfaz a última migration aplicada |
| `npm run migration:show` | Lista as migrations e diz quais já foram aplicadas |

> **Atenção:** se as tabelas já foram criadas pelo `synchronize`, a primeira migration gerada pode sair vazia. Gere a migration inicial com o banco vazio (`docker compose down -v` e depois `up -d`) e com `DB_SYNCHRONIZE=false`.

Outras opções de migrations em Node.js, caso não use TypeORM: Prisma Migrate, Knex, Sequelize CLI, node-pg-migrate e Umzug.

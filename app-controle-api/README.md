# App Controle — API

API REST de clientes, vendas, notas (NFS-e) e usuários, feita com Node.js, Express 5 e TypeORM.

## Stack

- **Node.js + TypeScript** (ESM). Em desenvolvimento roda com `tsx`.
- **Express 5**: servidor HTTP.
- **TypeORM**: ORM e migrations. Suporta MySQL, MariaDB, Postgres, Oracle e SQL Server.
- **Zod**: validação do `.env` e dos dados das requisições.
- **jsonwebtoken**: tokens de login.
- **unpdf**: leitura do texto das notas em PDF.
- **mysql2**: driver do MySQL/MariaDB, já instalado.

## Como iniciar

```bash
# Na raiz do monorepo, suba o banco
npm run db:up                # ou: docker compose -f ../docker-compose.yml up -d mysql
# (o compose exige o .env da raiz: veja o README de lá)

# Configure o ambiente (preencha o JWT_SECRET: openssl rand -hex 32)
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
| `UPLOADS_DIR` | `uploads` | Pasta onde ficam os PDFs das notas |
| `JWT_SECRET` | obrigatório | Chave que assina os tokens, com no mínimo 32 caracteres. Trocá-la desconecta todos |
| `JWT_EXPIRES_HOURS` | `8` | Validade do login, em horas |

Cada banco precisa do seu driver: `mysql2` (já instalado), `pg`, `oracledb` ou `mssql`.

## Estrutura

```
src/
├── server.ts              # Bootstrap: conecta no banco e sobe o servidor
├── app.ts                 # Express: cors, json, rotas em /api, tratamento de erros
├── config/
│   ├── env.ts             # Lê e valida o .env com Zod
│   └── data-source.ts     # DataSource do TypeORM (escolhe o banco por DB_TYPE)
├── entities/              # Client, Address, Invoice (PDF), Sale, User, Employee, EmployeeRate, WorkDay e Bill
├── migrations/            # Tabelas de usuários (com o primeiro usuário) e de funcionários
├── repositories/          # Repositórios do TypeORM
├── services/              # Regras de negócio (paginação, unicidade, etc.)
├── controllers/           # Recebem a requisição, validam e respondem
├── validators/            # Schemas Zod
├── utils/
│   ├── document.ts        # Limpeza e validação de CPF/CNPJ
│   ├── pdfText.ts         # Texto dos PDFs, com posição
│   ├── danfse.ts          # Leitura dos campos da NFS-e
│   ├── boleto.ts          # Leitura dos boletos
│   ├── digitableLine.ts   # Validação da linha digitável, valor e vencimento
│   ├── billStorage.ts     # PDFs das contas em disco
│   ├── invoiceStorage.ts  # PDFs em disco
│   ├── pay.ts             # Valor da hora vigente no dia e cálculo do pagamento
│   ├── password.ts        # Hash das senhas (scrypt)
│   └── token.ts           # Token JWT
├── routes/                # Definição das rotas
├── middlewares/           # auth (exige o token) e errorHandler
└── errors/AppError.ts     # Erros HTTP (NotFound, Conflict...)
```

O fluxo de uma requisição é: **rota → controller (valida com Zod) → service (regras) → repository (TypeORM)**.

## Endpoints

Todas as rotas usam o prefixo `/api`.

### Autenticação

Só `/health` e `/auth/login` são públicas. As demais exigem o header `Authorization: Bearer <token>`. Rotas novas em `src/routes/index.ts`, abaixo do `authenticate`, já nascem protegidas.

Enquanto o usuário estiver com senha provisória (`mustChangePassword`), só `/auth/me` e `/auth/password` funcionam. As outras respondem 403 com `code: "PASSWORD_CHANGE_REQUIRED"`.

| Método | Rota | Descrição |
|---|---|---|
| POST | `/auth/login` | Recebe `{ username, password }` e devolve `{ token, user }` |
| GET | `/auth/me` | Usuário logado |
| PUT | `/auth/password` | Recebe `{ currentPassword, newPassword }` e devolve um token novo. Os anteriores deixam de valer |

### Usuários

Não há perfis: todo usuário ativo acessa tudo, inclusive esta parte.

| Método | Rota | Descrição |
|---|---|---|
| GET | `/users?page=1&limit=10&search=` | Lista usuários. `search` filtra por nome ou login |
| GET | `/users/:id` | Busca um usuário |
| POST | `/users` | Recebe `{ name, username, password, active? }`. A senha é provisória |
| PUT | `/users/:id` | Aceita só parte dos campos. Enviar `password` redefine a senha como provisória |
| DELETE | `/users/:id` | Remove um usuário |

Ninguém consegue excluir, desativar ou redefinir a senha do próprio usuário por aqui. Ao desativar, excluir ou redefinir a senha de alguém, o acesso dessa pessoa cai na hora.

### Clientes

| Método | Rota | Descrição |
|---|---|---|
| GET | `/health` | Verifica se a API está no ar |
| GET | `/clients?page=1&limit=10&search=` | Lista clientes com paginação. `search` filtra por nome, e-mail ou CNPJ/CPF |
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

Exemplo, com o token devolvido pelo login:

```bash
TOKEN=cole-o-token-aqui
curl -X POST http://localhost:3333/api/clients \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Maria Silva","email":"maria@exemplo.com","phone":"11999999999"}'
```

A listagem responde neste formato:

```json
{ "data": [ ... ], "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 } }
```

### Notas do cliente (PDF)

| Método | Rota | Descrição |
|---|---|---|
| GET | `/clients/:clientId/invoices` | Lista as notas, da mais nova para a mais antiga |
| POST | `/clients/:clientId/invoices?fileName=nota.pdf` | Envia um PDF de até 10 MB. O corpo é o próprio arquivo, com `Content-Type: application/pdf` |
| GET | `/clients/:clientId/invoices/:id/file` | Devolve o PDF |
| GET | `/clients/:clientId/invoices/:id/data` | Lê os dados impressos na NFS-e, para preencher a venda. O que não for encontrado vem `null` |
| DELETE | `/clients/:clientId/invoices/:id` | Exclui a nota e o arquivo. Se houver venda ligada, ela continua, sem PDF |

A leitura entende só o layout nacional da NFS-e (DANFSe), com texto. PDF escaneado ou de outro layout vem com tudo `null`.

O arquivo fica em `UPLOADS_DIR/<id do cliente>/<id da nota>.pdf`, e o banco guarda só nome, tamanho e data. Excluir o cliente pela API apaga a pasta dele. Excluir direto por SQL remove os registros, mas deixa os arquivos.

### Importar nota

`POST /invoices/import?fileName=nota.pdf`, com o PDF no corpo, cadastra tudo a partir da nota:

- acha o cliente pelo CNPJ/CPF do tomador ou, se não existir, cadastra com o endereço. Um cliente existente não é alterado;
- cria a venda e guarda o PDF. Se algo falhar, nada fica gravado.

| Resposta | Quando |
|---|---|
| 201 `{ status: "created", client, clientCreated, emailInUse, sale }` | Tudo cadastrado. `emailInUse`: o e-mail da nota já é de outro cliente e ficou de fora |
| 200 `{ status: "incomplete", data, client }` | Faltou algum dado obrigatório. **Nada foi gravado**; `data` traz o que foi lido |
| 409 `ACCESS_KEY_IN_USE` | A nota já está cadastrada |

### Vendas do cliente

| Método | Rota | Descrição |
|---|---|---|
| GET | `/clients/:clientId/sales` | Lista as vendas, da mais nova para a mais antiga, com a nota ligada (`invoice`) |
| POST | `/clients/:clientId/sales` | Cadastra uma venda |
| PUT | `/clients/:clientId/sales/:id` | Aceita só parte dos campos |
| DELETE | `/clients/:clientId/sales/:id` | Exclui a venda. O PDF continua no cliente |

| Campo | Regras |
|---|---|
| `saleDate` | obrigatório, `AAAA-MM-DD` (na nota, a competência) |
| `description` | obrigatório, até 1000 caracteres |
| `amount` | obrigatório, valor do serviço |
| `netAmount` | valor líquido. Se não for enviado no cadastro, é igual a `amount` |
| `issAmount`, `serviceCode`, `invoiceNumber` | opcionais |
| demais campos da NFS-e | opcionais: emissão, DPS, NBS, locais, base, alíquota e retenção do ISS, tributos federais, descontos e IBS/CBS (veja `entities/Sale.ts`) |
| `accessKey` | opcional, 50 caracteres, única: a mesma nota não entra duas vezes |
| `invoiceId` | opcional, PDF já enviado para o mesmo cliente e ainda sem venda |

Cliente com vendas não pode ser excluído (409, `CLIENT_HAS_SALES`). Desative-o.

### Funcionários

| Método | Rota | Descrição |
|---|---|---|
| GET | `/employees?page=1&limit=10&search=` | Lista funcionários, com os valores da hora (`rates`) |
| GET | `/employees/:id` | Busca um funcionário |
| POST | `/employees` | Recebe `{ name, active?, dailyMinutes?, rates: [{ startDate, hourlyRate }] }`, com ao menos um valor |
| PUT | `/employees/:id` | Aceita só parte dos campos. A lista `rates` **substitui** a atual: envie o `id` dos valores que ficam |
| DELETE | `/employees/:id` | Remove. Com horas lançadas responde 409 (`EMPLOYEE_HAS_HOURS`): desative-o |

Cada valor vale a partir de `startDate` (`AAAA-MM-DD`), até o próximo começar, e pode subir ou descer. Remover um valor já usado em horas lançadas responde 409 (`RATE_IN_USE`). Editar um valor existente recalcula os dias pagos com ele.

`dailyMinutes` é a jornada em minutos (padrão 480). Serve só para o front preencher as horas.

### Horas e pagamento

| Método | Rota | Descrição |
|---|---|---|
| GET | `/timesheets/:month` | Horas e valores de um mês (`AAAA-MM`), por dia e funcionário, com totais por quinzena e mês |
| PUT | `/timesheets/:month/employees/:employeeId` | Recebe `{ days: [{ date, minutes }] }`, que **substitui** os dias do funcionário no mês, e devolve o mês atualizado |

O tempo é guardado em minutos: `0` é falta, e dia ausente da lista ainda não foi lançado. O valor de cada dia é arredondado em centavos, e os totais são a soma dos dias. `rates` traz os valores vigentes no mês. No dia, `hourlyRate` vem `null` se nenhum valor tinha começado.

### Contas a pagar

| Método | Rota | Descrição |
|---|---|---|
| GET | `/bills?page=1&limit=10&search=&status=` | Lista contas. `status`: `open` (inclui vencidas), `overdue`, `paid` ou `all` (padrão). `search` filtra por fornecedor, CNPJ/CPF, descrição ou número do documento |
| GET | `/bills/summary` | Quantidade e valor: em aberto, vencidas, a vencer em 7 dias e pagas no mês |
| GET | `/bills/:id` | Busca uma conta |
| POST | `/bills` | Cadastra à mão |
| POST | `/bills/import?fileName=boleto.pdf` | Cadastra a partir do PDF, enviado no corpo |
| PUT | `/bills/:id` | Aceita só parte dos campos. `paidDate` registra o pagamento, e `paidDate: null` desfaz |
| DELETE | `/bills/:id` | Exclui a conta e o PDF |
| GET, PUT | `/bills/:id/file` | Baixa o PDF, ou envia e troca (`?fileName=`) |

| Campo | Regras |
|---|---|
| `supplierName`, `dueDate`, `amount` | obrigatórios |
| `supplierDocument` | opcional, CPF ou CNPJ válido |
| `digitableLine` | opcional, única, 47 dígitos (boleto) ou 48 (consumo e impostos), com dígitos verificadores conferidos |
| `documentNumber`, `description` | opcionais |
| `paidDate`, `paidAmount` | `paidAmount` é igual a `amount` se não for enviado |

A importação responde 201 `{ status: "created", bills, skipped }` ou 200 `{ status: "incomplete", data, skipped }`, quando falta algo e **nada foi gravado**. Um carnê gera uma conta por boleto, cada uma com cópia do PDF; `skipped` conta os que já estavam cadastrados. Se todos já estavam, responde 409 (`DIGITABLE_LINE_IN_USE`).

Valor e vencimento vêm da linha digitável. Contas de consumo não trazem o vencimento nela, então ele é lido do texto. O nome do fornecedor segue o último usado para o mesmo CNPJ/CPF. Os PDFs ficam em `UPLOADS_DIR/bills`.

### Erros

| Status | Quando acontece | Corpo |
|---|---|---|
| 400 | Falha de validação (Zod) | `{ "error": "Validation failed", "details": [{ "field", "message" }] }` |
| 401 | Sem token, token inválido ou expirado, ou login incorreto | `{ "error": "Invalid or expired token" }` |
| 403 | Troca de senha pendente | `{ "error": "Password change required", "code": "PASSWORD_CHANGE_REQUIRED" }` |
| 404 | Cliente não encontrado | `{ "error": "Client not found" }` |
| 409 | E-mail, documento, usuário ou nota já cadastrados, PDF já ligado a outra venda ou cliente com vendas | `{ "error": "Email already in use" }`, às vezes com `code` |
| 413 | PDF maior que 10 MB | `{ "error": "File too large", "code": "FILE_TOO_LARGE" }` |
| 500 | Erro inesperado | `{ "error": "Internal server error" }` |

## Migrations (TypeORM)

As migrations pendentes rodam sozinhas quando a API sobe. Hoje há quatro, testadas só no MySQL: `CreateUsers`, que cria a tabela `users` e o primeiro usuário (`admin` / `admin`); `CreateEmployees`, que cria `employees`, `employee_rates` e `work_days`; `AddDailyMinutes`, que inclui a jornada em `employees`; e `CreateBills`, que cria `bills`.

As tabelas `clients`, `addresses`, `invoices` e `sales` ainda são criadas pelo `DB_SYNCHRONIZE=true`, que serve em desenvolvimento. **Em produção, crie migrations também para elas** e use `DB_SYNCHRONIZE=false`.

Para criar uma migration, escreva a classe em `src/migrations` (use a `CreateUsers` como modelo) e inclua-a na lista `migrations` de `src/config/data-source.ts`.

Outras opções de migrations em Node.js, caso não use TypeORM: Prisma Migrate, Knex, Sequelize CLI, node-pg-migrate e Umzug.

# App Controle

Monorepo do App Controle, um sistema de controle de clientes e vendas de serviço, alimentado pelas notas da prefeitura (NFS-e).

## O que o sistema faz

- **Enviar nota**: na tela inicial, a partir do PDF da NFS-e, cadastra o cliente (se não existir) e gera a venda. Se a leitura ficar incompleta, abre os formulários com o que foi lido.
- **Clientes**: cadastro de pessoa física ou jurídica, com vários endereços.
- **Vendas**: cada cliente tem várias, com os campos da nota e o PDF anexado.
- **Funcionários**: cadastro com o histórico do valor da hora.
- **Horas e pagamento**: horas de cada dia, lançadas por funcionário e já preenchidas com a jornada dele, e balanço do mês, com o total a pagar.
- **Contas a pagar**: cadastro pelo PDF do boleto ou à mão, com vencimento, pagamento e o PDF guardado.
- **Usuários**: login obrigatório em todas as telas e rotas. Todos os usuários têm acesso total.

### Regras atuais

Decisões que podem mudar mais à frente:

- cada venda aceita uma nota só;
- o sistema não confere quem é o prestador, então envie só notas emitidas por você;
- a leitura entende o layout nacional da NFS-e (DANFSe), em PDF com texto. Nota escaneada é preenchida à mão;
- cliente já cadastrado não é alterado pelos dados da nota;
- o valor da hora vale a partir de uma data, até o próximo começar, e pode subir ou descer. Cada dia é pago pelo valor vigente nele;
- a jornada preenche de segunda a sexta, até o dia atual, e só conta no pagamento depois de salva;
- funcionário com horas lançadas não pode ser excluído, só desativado;
- boleto lido por completo é cadastrado direto; faltando algo, abre o formulário com o que foi lido. O mesmo boleto não entra duas vezes;
- valor e vencimento vêm da linha digitável, que tem dígitos verificadores. Fornecedor e número do documento dependem do layout, então confira;
- registrar o pagamento só dá baixa na conta. O sistema não paga o boleto;
- cliente com vendas não pode ser excluído, só desativado.

### Próximos passos

- Relatório de vendas, por período e por cliente.
- Antes de expor na internet: HTTPS, limite de tentativas de login e migrations para todas as tabelas.

## Estrutura

```
app-controle/
├── docker-compose.yml     # Sobe banco (MySQL 8.4), API e front
├── .env.example           # Modelo do .env da raiz (JWT_SECRET)
├── uploads/               # PDFs das notas (fora do git)
├── app-controle-api/      # API REST (Node.js + Express + TypeORM)
└── app-controle-front/    # Frontend (React + Bootstrap)
```

| Projeto | Descrição | README |
|---|---|---|
| `app-controle-api` | API REST de clientes, vendas, notas e usuários | [app-controle-api/README.md](app-controle-api/README.md) |
| `app-controle-front` | Interface web | [app-controle-front/README.md](app-controle-front/README.md) |

## Pré-requisitos

- Node.js 20+ e npm
- Docker e Docker Compose

## Subir tudo com Docker

```bash
cp .env.example .env            # e preencha o JWT_SECRET (openssl rand -hex 32)
docker compose up -d --build
```

No primeiro acesso, entre com `admin` / `admin`. O sistema pede uma senha nova antes de continuar.

| Serviço | Container | URL |
|---|---|---|
| Front (nginx) | `app-controle-front` | http://localhost:8080 |
| API | `app-controle-api` | http://localhost:3333/api |
| MySQL | `app-controle-mysql` | `localhost:3306` |

A API só inicia depois que o MySQL passa no healthcheck. No container, ela usa `DB_HOST=mysql` (o nome do serviço) e `DB_SYNCHRONIZE=true`.

No Docker, o front chama a API em `/api`, no mesmo endereço do site, e o nginx do front repassa para o container da API. Por isso funciona em qualquer servidor ou domínio, sem configurar URL. O valor fica no argumento `VITE_API_URL` do `docker-compose.yml` e entra no build: se mudar, rode `docker compose up -d --build front`.

```bash
docker compose logs -f api               # logs da API
docker compose up -d --build api front   # atualiza depois de alterar o código (o banco continua no ar)
docker compose down                      # derruba tudo (os dados do banco continuam)
```

> Para desenvolver com `npm run dev`, suba só o banco (`docker compose up -d mysql`). Se o container da API estiver rodando, pare-o antes (`docker compose stop api`), porque os dois usam a porta 3333.

## Desenvolvimento local (sem Docker nas apps)

```bash
# 1. Subir só o banco de dados (MySQL na porta 3306)
#    O compose exige o .env da raiz, mesmo só para o banco
cp .env.example .env      # preencha o JWT_SECRET (openssl rand -hex 32)
docker compose up -d mysql

# 2. Configurar e iniciar a API
cd app-controle-api
cp .env.example .env      # preencha o JWT_SECRET (openssl rand -hex 32)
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

Os PDFs das notas **não ficam no banco**: ficam na pasta `uploads/`, na raiz. O container da API grava nela com o usuário 1000; se o seu for outro (`id -u`), dê a ele permissão de escrita.

### Backup

```bash
docker exec app-controle-mysql sh -c 'exec mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" app_controle' > ~/backup-app-controle.sql
tar czf ~/backup-notas.tar.gz uploads
```

### Dados de teste

`app-controle-api/sql/clientes-teste.sql` cria 30 clientes fictícios, com "TESTE" no nome. Rodar de novo apaga e recria esses clientes, **com as vendas deles**. Não envie notas reais para eles: os PDFs ficariam soltos em `uploads/`.

```bash
mysql -h 127.0.0.1 -P 3306 -uroot -p app_controle < app-controle-api/sql/clientes-teste.sql
```

Comandos úteis:

```bash
docker compose up -d mysql  # sobe só o banco
docker compose down         # para tudo (os dados continuam no volume)
docker compose down -v      # para tudo e APAGA o banco inteiro
```

A partir da pasta da API também dá para usar `npm run db:up` e `npm run db:down`, que sobem e param só o MySQL.

## Frontend

```bash
cd app-controle-front
cp .env.example .env
npm install
npm run dev               # http://localhost:5173
```

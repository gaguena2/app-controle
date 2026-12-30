# App Controle — Front

Interface web do App Controle, para enviar notas e gerenciar clientes, vendas e usuários.

## Stack

- **React 19 + TypeScript**, com build pelo **Vite**
- **Bootstrap 5**: layout e componentes
- **Bootstrap Icons**: ícones
- **React Router**: navegação entre as telas

## Como iniciar

```bash
cp .env.example .env
npm install
npm run dev
```

A aplicação abre em `http://localhost:5173`.

| Script | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento, que atualiza a tela a cada alteração |
| `npm run build` | Verifica os tipos e gera o build de produção em `dist/` |
| `npm run preview` | Serve o build de produção localmente |
| `npm run lint` | Lint com oxlint |

## Estrutura

```
src/
├── main.tsx               # Entrada: importa o Bootstrap, os ícones e o CSS global, e liga o Router
├── App.tsx                # Exige o login e monta o layout (Header + rotas + Footer)
├── index.css              # Tema escuro, gradientes e estilos dos cards
├── data/services.ts       # Lista de serviços da tela inicial (título, ícone, rota, cor, disponível)
├── services/
│   ├── api.ts             # fetch com a URL base (VITE_API_URL) e o token, e ApiError (status, details e code)
│   ├── clientService.ts   # Chamadas de /clients (list, get, create, update, remove)
│   ├── invoiceService.ts  # Importar, enviar, ler e baixar notas
│   ├── saleService.ts     # Chamadas de /clients/:id/sales
│   ├── authService.ts     # Login, usuário logado e troca de senha
│   ├── userService.ts     # Chamadas de /users
│   ├── employeeService.ts # Chamadas de /employees
│   ├── billService.ts     # Chamadas de /bills
│   ├── timesheetService.ts  # Horas do mês
│   └── token.ts           # Guarda o token no localStorage
├── contexts/AuthContext.tsx  # Usuário logado (useAuth)
├── types/                 # Tipos de cliente, venda, nota e usuário
├── utils/                 # document (CPF/CNPJ e CEP), format (valores e datas), time (horas e meses), rates (valor da hora) e timesheet (dias a lançar)
├── hooks/useDebounce.ts   # Espera a digitação parar antes de buscar
├── components/
│   ├── Header.tsx         # Navbar fixa, com menu de serviços, botão "Novo cliente" e menu do usuário
│   ├── Footer.tsx         # Rodapé
│   ├── ServiceCard.tsx    # Card/botão de cada serviço
│   ├── Modal.tsx          # Modal do Bootstrap controlado pelo React
│   ├── Toasts.tsx         # Notificações de sucesso e erro (useToast)
│   ├── AuthCard.tsx       # Cartão das telas de login e de senha
│   ├── clients/
│   │   ├── ClientFormModal.tsx  # Cadastro e edição, também preenchido pela nota
│   │   └── AddressFields.tsx    # Campos de um endereço
│   ├── invoices/
│   │   ├── InvoiceImport.tsx    # "Enviar nota" da tela inicial
│   │   └── InvoiceViewer.tsx    # Mostra e baixa o PDF
│   ├── sales/
│   │   ├── SalesPanel.tsx       # Vendas e notas de um cliente
│   │   └── SaleFormModal.tsx    # Formulário da venda, com os campos da nota
│   ├── PdfViewer.tsx        # Mostra e baixa um PDF
│   ├── bills/               # BillImport (envio), BillFormModal e BillPaymentModal
│   ├── employees/EmployeeFormModal.tsx  # Cadastro e histórico do valor da hora
│   ├── timesheet/           # BalanceTable (balanço) e HoursFormModal (lançamento por funcionário)
│   └── users/UserFormModal.tsx  # Cadastro e edição de usuário
└── pages/
    ├── Home.tsx           # Tela inicial: envio de notas e serviços
    ├── Clients.tsx        # /clientes: listagem, busca, paginação, edição e exclusão
    ├── Login.tsx          # Aparece em qualquer rota quando não há login
    ├── ChangePassword.tsx # Primeiro acesso (obrigatória) e /senha
    ├── Users.tsx          # /admin/usuarios: cadastro de usuários
    ├── Bills.tsx          # /contas-a-pagar
    ├── Employees.tsx      # /funcionarios: cadastro e valor da hora
    ├── Timesheet.tsx      # /horas: lançamento e balanço do mês
    ├── ClientDetail.tsx   # /clientes/:id: dados do cliente e vendas
    ├── ComingSoon.tsx     # Tela provisória dos serviços que ainda não existem
    └── NotFound.tsx       # 404
```

**Para adicionar um serviço**, inclua um item em `src/data/services.ts`. O card, o item no menu e a rota são criados automaticamente. Quando a tela real existir, troque a rota provisória em `App.tsx` pela página nova.

Os ícones usam as classes do [Bootstrap Icons](https://icons.getbootstrap.com), por exemplo `bi-people-fill`.

## Telas

**Clientes (`/clientes`)**: pronta. Permite:

- listar clientes, com paginação e busca por nome, e-mail ou CNPJ/CPF
- abrir a página de um cliente, clicando nele
- cadastrar e editar clientes (pessoa física ou jurídica, nome, CPF/CNPJ, inscrição municipal, e-mail, telefone, ativo e um ou mais endereços)
- remover clientes sem vendas, com confirmação

O botão "Novo cliente" do header abre `/clientes?novo=1`, que já mostra o formulário aberto. Os outros serviços ainda usam a tela provisória "Em breve".

**Início (`/`)**: tem o envio de notas. O cliente e a venda são cadastrados direto a partir do PDF. Se a leitura ficar incompleta, o botão "Completar" abre o cliente e depois a venda, preenchidos com o que foi lido.

**Cliente (`/clientes/:id`)**: abre ao clicar no cliente, na lista. Mostra os dados, os endereços e as vendas. Ao enviar uma nota em PDF, a venda abre preenchida com os dados lidos dela, para conferência. Se várias forem enviadas de uma vez, ficam em "Notas sem venda" até o cadastro. Também dá para cadastrar venda sem nota e anexar o PDF depois.

**Funcionários (`/funcionarios`)**: cadastro, edição, desativação e exclusão, com as horas por dia e o histórico do valor da hora, a partir de cada data.

**Horas e pagamento (`/horas`)**: balanço do mês, com horas, quinzenas e total a pagar. As horas são lançadas por funcionário, em um formulário que já vem preenchido com a jornada (segunda a sexta, até hoje). Só contam depois de salvas. Aceita `8`, `8:30` ou `8,5`, e dia útil vazio é falta.

**Contas a pagar (`/contas-a-pagar`)**: envio de boletos em PDF (vários de uma vez, inclusive carnês) ou cadastro à mão, totais por situação, busca, registro do pagamento, cópia da linha digitável e visualização do PDF.

**Usuários (`/admin/usuarios`)**: cadastro, edição, desativação, redefinição de senha e exclusão. Fica no card "Administração".

Nenhuma tela abre sem login. O controle fica no `Shell`, em `App.tsx`, então páginas novas já nascem protegidas. O token vai em todas as chamadas feitas por `services/api.ts`, e um 401 volta para o login.

## API consumida

URL base em desenvolvimento: `http://localhost:3333/api`. A API já aceita requisições de outras origens (CORS liberado).

| Método | Rota | Uso |
|---|---|---|
| GET | `/clients?page=&limit=&search=` | Listagem. Responde `{ data, meta: { page, limit, total, totalPages } }` |
| GET | `/clients/:id` | Detalhes |
| POST | `/clients` | Cadastro |
| PUT | `/clients/:id` | Edição |
| DELETE | `/clients/:id` | Remoção |
| POST | `/invoices/import?fileName=` | Cadastra cliente e venda a partir do PDF |
| GET, POST, DELETE | `/clients/:id/invoices` | PDFs do cliente (também `/:id/file` e `/:id/data`) |
| GET, POST, PUT, DELETE | `/clients/:id/sales` | Vendas do cliente |
| POST, GET, PUT | `/auth/login`, `/auth/me`, `/auth/password` | Login, usuário logado e troca de senha |
| GET, POST, PUT, DELETE | `/employees` | Funcionários e valores da hora |
| GET, POST, PUT, DELETE | `/bills` | Contas a pagar (também `/import`, `/summary` e `/:id/file`) |
| GET, PUT | `/timesheets/:month`, `/timesheets/:month/employees/:id` | Horas do mês e lançamento por funcionário |
| GET, POST, PUT, DELETE | `/users` | Usuários |

Erros de validação voltam com status 400 neste formato: `{ error, details: [{ field, message }] }`. Use os `details` para mostrar a mensagem ao lado de cada campo. Duplicados voltam com status 409. Alguns erros trazem também um `code`, para o front traduzir a mensagem.

A documentação completa está em [../app-controle-api/README.md](../app-controle-api/README.md).

Antes de usar o front, deixe o banco e a API rodando. Veja o [README da raiz](../README.md).

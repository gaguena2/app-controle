# App Controle — Front

Interface web do App Controle, para cadastrar e gerenciar clientes.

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
├── App.tsx                # Layout (Header + rotas + Footer)
├── index.css              # Tema escuro, gradientes e estilos dos cards
├── data/services.ts       # Lista de serviços da tela inicial (título, ícone, rota, cor, disponível)
├── services/
│   ├── api.ts             # fetch com a URL base (VITE_API_URL) e ApiError (status + details)
│   └── clientService.ts   # Chamadas de /clients (list, create, update, remove)
├── types/client.ts        # Tipos Client, ClientInput e Paginated
├── hooks/useDebounce.ts   # Espera a digitação parar antes de buscar
├── components/
│   ├── Header.tsx         # Navbar fixa, com menu de serviços e botão "Novo cliente"
│   ├── Footer.tsx         # Rodapé
│   ├── ServiceCard.tsx    # Card/botão de cada serviço
│   ├── Modal.tsx          # Modal do Bootstrap controlado pelo React
│   ├── Toasts.tsx         # Notificações de sucesso e erro (useToast)
│   └── clients/
│       ├── ClientFormModal.tsx  # Formulário de cadastro e edição
│       └── AddressFields.tsx    # Campos de um endereço
└── pages/
    ├── Home.tsx           # Tela inicial com os serviços centralizados
    ├── Clients.tsx        # /clientes: listagem, busca, paginação, edição e exclusão
    ├── ComingSoon.tsx     # Tela provisória dos serviços que ainda não existem
    └── NotFound.tsx       # 404
```

**Para adicionar um serviço**, inclua um item em `src/data/services.ts`. O card, o item no menu e a rota são criados automaticamente. Quando a tela real existir, troque a rota provisória em `App.tsx` pela página nova.

Os ícones usam as classes do [Bootstrap Icons](https://icons.getbootstrap.com), por exemplo `bi-people-fill`.

## Telas

**Clientes (`/clientes`)**: pronta. Permite:

- listar clientes, com paginação e busca por nome ou e-mail
- ver os detalhes de um cliente
- cadastrar e editar clientes (pessoa física ou jurídica, nome, CPF/CNPJ, inscrição municipal, e-mail, telefone, ativo e um ou mais endereços)
- remover clientes, com confirmação

O botão "Novo cliente" do header abre `/clientes?novo=1`, que já mostra o formulário aberto. Os outros serviços ainda usam a tela provisória "Em breve".

## API consumida

URL base em desenvolvimento: `http://localhost:3333/api`. A API já aceita requisições de outras origens (CORS liberado).

| Método | Rota | Uso |
|---|---|---|
| GET | `/clients?page=&limit=&search=` | Listagem. Responde `{ data, meta: { page, limit, total, totalPages } }` |
| GET | `/clients/:id` | Detalhes |
| POST | `/clients` | Cadastro |
| PUT | `/clients/:id` | Edição |
| DELETE | `/clients/:id` | Remoção |

Erros de validação voltam com status 400 neste formato: `{ error, details: [{ field, message }] }`. Use os `details` para mostrar a mensagem ao lado de cada campo. E-mail ou documento duplicado volta com status 409.

A documentação completa está em [../app-controle-api/README.md](../app-controle-api/README.md).

Antes de usar o front, deixe o banco e a API rodando. Veja o [README da raiz](../README.md).

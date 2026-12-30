export type Service = {
  title: string
  description: string
  icon: string // Bootstrap Icons class, ex.: "bi-people"
  path: string
  accent: string // cor de destaque do card
  available: boolean
}

export const services: Service[] = [
  {
    title: 'Cadastro de Clientes',
    description: 'Cadastre, edite e consulte seus clientes.',
    icon: 'bi-people-fill',
    path: '/clientes',
    accent: '#6366f1',
    available: true,
  },
  {
    title: 'Funcionários',
    description: 'Cadastro e valor da hora de cada um.',
    icon: 'bi-person-badge-fill',
    path: '/funcionarios',
    accent: '#f97316',
    available: true,
  },
  {
    title: 'Horas e pagamento',
    description: 'Lance as horas do dia e veja o total a pagar no mês.',
    icon: 'bi-clock-history',
    path: '/horas',
    accent: '#14b8a6',
    available: true,
  },
  {
    title: 'Contas a pagar',
    description: 'Boletos e despesas, com vencimento e pagamento.',
    icon: 'bi-receipt-cutoff',
    path: '/contas-a-pagar',
    accent: '#ef4444',
    available: true,
  },
  {
    title: 'Produtos',
    description: 'Catálogo de produtos e serviços.',
    icon: 'bi-box-seam-fill',
    path: '/produtos',
    accent: '#06b6d4',
    available: false,
  },
  {
    title: 'Pedidos',
    description: 'Acompanhe pedidos e vendas.',
    icon: 'bi-cart-check-fill',
    path: '/pedidos',
    accent: '#10b981',
    available: false,
  },
  {
    title: 'Financeiro',
    description: 'Contas a receber e resultado do mês.',
    icon: 'bi-cash-coin',
    path: '/financeiro',
    accent: '#f59e0b',
    available: false,
  },
  {
    title: 'Relatórios',
    description: 'Indicadores e relatórios gerenciais.',
    icon: 'bi-bar-chart-line-fill',
    path: '/relatorios',
    accent: '#ec4899',
    available: false,
  },
  {
    title: 'Administração',
    description: 'Usuários que acessam o sistema.',
    icon: 'bi-gear-fill',
    path: '/admin/usuarios',
    accent: '#8b5cf6',
    available: true,
  },
]

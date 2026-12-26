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
    description: 'Contas a pagar e a receber.',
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
    title: 'Configurações',
    description: 'Usuários e preferências do sistema.',
    icon: 'bi-gear-fill',
    path: '/configuracoes',
    accent: '#8b5cf6',
    available: false,
  },
]

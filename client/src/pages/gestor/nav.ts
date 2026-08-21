// Menu lateral da aba "Encaminhamentos" do painel do gestor
export const navEncaminhamentos = [
  {
    to: '/gestor/encaminhamentos',
    icone: 'fa-file-export',
    rotulo: 'Encaminhados',
    end: true,
  },
  {
    to: '/gestor/encaminhamentos/agendados',
    icone: 'fa-calendar-check',
    rotulo: 'Agendados',
  },
  {
    to: '/gestor/encaminhamentos/concluidos',
    icone: 'fa-circle-check',
    rotulo: 'Concluídos',
  },
  {
    to: '/gestor/encaminhamentos/cancelados',
    icone: 'fa-ban',
    rotulo: 'Cancelados',
  },
]

// Menu lateral da aba "Cadastro" do painel do gestor
export const navCadastro = [
  {
    to: '/gestor/cadastro/dentistas',
    icone: 'fa-user-doctor',
    rotulo: 'Dentistas/Profissionais',
  },
  {
    to: '/gestor/cadastro/unidades',
    icone: 'fa-hospital',
    rotulo: 'Unidades de Saúde',
  },
  {
    to: '/gestor/cadastro/especialidades',
    icone: 'fa-tooth',
    rotulo: 'Especialidades',
  },
  {
    to: '/gestor/cadastro/triagem',
    icone: 'fa-clipboard-question',
    rotulo: 'Formulário de Triagem',
  },
]

// Menu lateral da aba "Sistema" do painel do gestor
export function navSistema() {
  return [
    {
      to: '/gestor/sistema/configuracoes',
      icone: 'fa-sliders',
      rotulo: 'Configurações do Sistema',
    },
    {
      to: '/gestor/sistema/conta',
      icone: 'fa-user-gear',
      rotulo: 'Alterar senha/e-mail',
    },
  ]
}

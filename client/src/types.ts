// Tipos dos contratos da API (espelham os DTOs do backend Spring Boot)

export type Papel = 'admin' | 'gestor' | 'dentista'

export interface Usuario {
  _id: string
  nome: string
  cpf: string
  email?: string | null
  role: Papel
  funcao?: string | null
  instituicao?: string | null
  cro?: string | null
  unidadeSaude?: string | null
  endereco?: string | null
  dataNascimento?: string | null
  primeiroAcesso: boolean
  ativo: boolean
}

export interface Sessao {
  token: string
  user: Usuario
}

export interface Paciente {
  _id: string
  nome: string
  cpf: string
  sexo: 'masculino' | 'feminino'
  dataNascimento: string
  telefone: string
  nomeMae: string
  municipioNascimento: string
  createdAt?: string
}

export interface Especialidade {
  _id: string
  nome: string
  descricao: string
}

export interface Pergunta {
  _id: string
  texto: string
  pontos: number
  ordem: number
  ativo: boolean
}

export interface RegraClassificacao {
  minimo: number
  titulo: string
  nivel: string
  tempo: string
  fila: string
}

export interface ClassificacaoRisco {
  _id: string
  regras: RegraClassificacao[]
}

export interface Unidade {
  _id: string
  cnes: string
  apelido: string
  nome: string
  endereco: string
  ativo: boolean
  motivoInativo?: string | null
}

export interface Slide {
  _id: string
  tag?: string | null
  titulo: string
  descricao?: string | null
  textoCompleto?: string | null
  imagem: string
  ordem: number
}

export type StatusEncaminhamento =
  | 'pendente'
  | 'encaminhado'
  | 'agendado'
  | 'concluido'
  | 'cancelado'

export interface RespostaTriagem {
  perguntaId: string
  texto: string
  pontos: number
  resposta: 'sim' | 'nao'
}

export interface Encaminhamento {
  _id: string
  paciente: string
  pacienteId?: string | null
  cpf: string
  sexo: string
  dataNascimento: string
  telefone: string
  nomeMae: string
  municipioNascimento: string
  especialidade: string
  especialidadeNome?: string | null
  motivo: string
  hipoteseDiagnostico?: string | null
  observacoes?: string | null
  triagem: RespostaTriagem[]
  pontuacaoTriagem: number
  dentista: string
  dentistaId?: string | null
  codigoVerificador?: string | null
  status: StatusEncaminhamento
  dataAgendamento?: string | null
  createdAt: string
}

export interface Estatisticas {
  usuarios: number
  gestoresAtivos: number
  dentistas: number
  slides: number
  encaminhamentos: number
}

export interface ValidacaoGuia {
  valido: boolean
  guia?: {
    paciente: string
    cpf: string
    dataEmissao: string
    local: string
    status: StatusEncaminhamento
  }
}

export interface ItemNav {
  to: string
  icone: string
  rotulo: string
  end?: boolean
}

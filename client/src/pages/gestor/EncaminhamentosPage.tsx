import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Painel } from '../../components/Layout'
import { api } from '../../services/api'
import { formatarData as formatarDataLocal, hojeLocalISO } from '../../utils/data'
import GuiaEncaminhamento from '../../components/GuiaEncaminhamento'
import { navEncaminhamentos } from './nav'

// Regras padrão de classificação de risco (mesmas do servidor), usadas
// como fallback caso a metodologia configurada não esteja disponível
const regrasPadrao = [
  { minimo: 64, titulo: 'EMERGÊNCIA', nivel: 'Risco Altíssimo' },
  { minimo: 32, titulo: 'MUITO URGENTE', nivel: 'Risco Alto' },
  { minimo: 16, titulo: 'URGENTE', nivel: 'Risco Médio' },
  { minimo: 4, titulo: 'POUCO URGENTE', nivel: 'Risco Baixo' },
  { minimo: 0, titulo: 'NÃO URGENTE', nivel: 'Sem risco' },
]

function classificarRisco(pontuacao, regras) {
  const ordenadas = [...(regras?.length ? regras : regrasPadrao)].sort(
    (a, b) => b.minimo - a.minimo
  )
  for (const regra of ordenadas) {
    if (pontuacao >= regra.minimo) return regra
  }
  return ordenadas[ordenadas.length - 1]
}

function classeRisco(nivel) {
  if (!nivel) return 'arquivado'
  if (nivel.includes('Altíssimo')) return 'pendente'
  if (nivel.includes('Alto')) return 'risco-alto'
  if (nivel.includes('Médio')) return 'risco-medio'
  if (nivel.includes('Baixo')) return 'ok'
  return 'arquivado'
}

// Cada aba lateral corresponde a um filtro de status.
// "encaminhados" recebe todos os encaminhamentos enviados pelos dentistas.
const abas = {
  '/gestor/encaminhamentos': {
    titulo: 'Encaminhados',
    subtitulo: 'Encaminhamentos enviados pelos dentistas',
    filtro: (e) => e.status === 'encaminhado',
    // Campo usado no filtro por período: data de emissão da guia
    campoPeriodo: 'createdAt',
  },
  '/gestor/encaminhamentos/agendados': {
    titulo: 'Agendados',
    subtitulo: 'Encaminhamentos com consulta agendada',
    filtro: (e) => e.status === 'agendado',
    // Aqui o período filtra pela data da consulta agendada
    campoPeriodo: 'dataAgendamento',
  },
  '/gestor/encaminhamentos/concluidos': {
    titulo: 'Concluídos',
    subtitulo: 'Encaminhamentos concluídos',
    filtro: (e) => e.status === 'concluido',
    campoPeriodo: 'dataAgendamento',
  },
  '/gestor/encaminhamentos/cancelados': {
    titulo: 'Cancelados',
    subtitulo: 'Encaminhamentos cancelados',
    filtro: (e) => e.status === 'cancelado',
    campoPeriodo: 'createdAt',
  },
}

// Gravidade do encaminhamento conforme os níveis configurados na
// classificação de risco: 0 = nível mais grave (maior pontuação mínima).
function gravidadeRisco(encaminhamento, regras) {
  const regra = classificarRisco(encaminhamento.pontuacaoTriagem || 0, regras)
  const ordenadas = [...(regras?.length ? regras : regrasPadrao)].sort(
    (a, b) => b.minimo - a.minimo
  )
  const indice = ordenadas.findIndex((r) => r.nivel === regra?.nivel)
  return indice === -1 ? ordenadas.length : indice
}

// Comparadores da ordenação. O risco é a prioridade principal (ordem de
// gravidade dos níveis da classificação); o tempo desempata dentro do
// mesmo nível de risco ou ordena sozinho quando não há prioridade de risco.
const compararTempo = {
  recentes: (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  antigos: (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
}

function formatarData(valor) {
  return formatarDataLocal(valor)
}

// Data e hora da consulta agendada, ex.: 25/08/2026 às 14:30
function formatarDataAgendamento(valor) {
  const data = new Date(valor)
  if (isNaN(data.getTime())) return formatarDataLocal(valor)
  const dia = String(data.getDate()).padStart(2, '0')
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const hora = String(data.getHours()).padStart(2, '0')
  const minuto = String(data.getMinutes()).padStart(2, '0')
  return `${dia}/${mes}/${data.getFullYear()} às ${hora}:${minuto}`
}

export default function EncaminhamentosPage() {
  const [encaminhamentos, setEncaminhamentos] = useState([])
  const [regrasClassificacao, setRegrasClassificacao] = useState([])
  const [erro, setErro] = useState('')
  const [guia, setGuia] = useState(null)
  const [ordenacaoRisco, setOrdenacaoRisco] = useState('')
  const [ordenacaoTempo, setOrdenacaoTempo] = useState('recentes')
  const [mostrarFiltros, setMostrarFiltros] = useState(false)
  const [especialidades, setEspecialidades] = useState([])
  const [unidades, setUnidades] = useState([])
  // Movimentação de guias: modal aberto com a guia selecionada, etapa atual
  // (menu, agendamento ou cancelamento) e data/hora digitada pelo gestor
  const [movimentando, setMovimentando] = useState(null)
  const [modoMovimento, setModoMovimento] = useState('menu')
  const [dataAgenda, setDataAgenda] = useState('')
  const [horaAgenda, setHoraAgenda] = useState('')
  const [minutoAgenda, setMinutoAgenda] = useState('')
  const [idAgendamento, setIdAgendamento] = useState('')
  const [localAgenda, setLocalAgenda] = useState('')
  const [observacoesAgenda, setObservacoesAgenda] = useState('')
  const [erroAcao, setErroAcao] = useState('')
  const [filtros, setFiltros] = useState({
    especialidade: '',
    risco: '',
    unidade: '',
    inicio: '',
    fim: '',
  })
  const location = useLocation()

  const aba = abas[location.pathname] || abas['/gestor/encaminhamentos']

  // Troca de aba pelo menu lateral (Encaminhados, Agendados...): sai do resumo
  // da guia e mostra a lista da aba escolhida
  useEffect(() => {
    setGuia(null)
  }, [location.pathname])

  useEffect(() => {
    api('/encaminhamentos')
      .then(setEncaminhamentos)
      .catch(() => setErro('Não foi possível carregar os encaminhamentos.'))
    api('/classificacao-risco')
      .then((c) => setRegrasClassificacao(c?.regras || []))
      .catch(() => {})
    api('/especialidades')
      .then(setEspecialidades)
      .catch(() => {})
    api('/unidades')
      .then(setUnidades)
      .catch(() => {})
  }, [])

  const regrasAtivas = regrasClassificacao.length ? regrasClassificacao : regrasPadrao
  // Níveis de risco distintos oferecidos no filtro, na ordem definida na
  // metodologia (do mais grave para o menos grave)
  const niveisRisco = [...new Set(regrasAtivas.map((r) => r.nivel))].filter(
    Boolean
  )

  const filtrosAtivos = Object.values(filtros).filter(Boolean).length

  function passarFiltros(e) {
    if (filtros.especialidade) {
      const espId = String(e.especialidade?._id || e.especialidade || '')
      if (espId !== filtros.especialidade) return false
    }
    if (filtros.unidade && e.unidadeSaude !== filtros.unidade) {
      return false
    }
    if (filtros.risco) {
      const risco = classificarRisco(e.pontuacaoTriagem || 0, regrasAtivas)
      if (risco.nivel !== filtros.risco) return false
    }
    if (filtros.inicio || filtros.fim) {
      // O período filtra pela data relevante da aba: emissão da guia ou
      // data da consulta agendada
      const referencia = aba.campoPeriodo === 'dataAgendamento'
        ? e.dataAgendamento || e.createdAt
        : e.createdAt
      const data = new Date(referencia)
      if (filtros.inicio && data < new Date(`${filtros.inicio}T00:00:00`)) {
        return false
      }
      if (filtros.fim && data > new Date(`${filtros.fim}T23:59:59`)) {
        return false
      }
    }
    return true
  }

  const lista = [...encaminhamentos.filter((e) => aba.filtro(e) && passarFiltros(e))].sort(
    (a, b) => {
      if (ordenacaoRisco === 'graves' || ordenacaoRisco === 'leves') {
        const gravidade =
          ordenacaoRisco === 'graves'
            ? gravidadeRisco(a, regrasAtivas) - gravidadeRisco(b, regrasAtivas)
            : gravidadeRisco(b, regrasAtivas) - gravidadeRisco(a, regrasAtivas)
        if (gravidade !== 0) return gravidade
      }
      return compararTempo[ordenacaoTempo](a, b)
    }
  )
  const totalEncaminhados = encaminhamentos.filter(
    abas['/gestor/encaminhamentos'].filtro
  ).length

  function fecharAcoes() {
    setMovimentando(null)
    setModoMovimento('menu')
    setDataAgenda('')
    setHoraAgenda('')
    setMinutoAgenda('')
    setErroAcao('')
  }

  // Move a guia para "agendado" (com data e hora) ou "cancelado"; a lista
  // local é atualizada para que ela suma da aba atual e apareça na de destino
  async function moverGuia(id, corpo) {
    try {
      const atualizada = await api(`/encaminhamentos/${id}/status`, {
        method: 'PATCH',
        body: corpo,
      })
      setEncaminhamentos((listaAtual) =>
        listaAtual.map((e) =>
          e._id === id
            ? {
                ...e,
              status: atualizada.status,
              dataAgendamento: atualizada.dataAgendamento,
              idAgendamento: atualizada.idAgendamento,
              localAgendamento: atualizada.localAgendamento,
              observacoesAgendamento: atualizada.observacoesAgendamento,
            }
            : e
        )
      )
      // Se a guia movimentada estiver aberta na pré-visualização, mantém o
      // status exibido em sincronia
      setGuia((g) =>
        g && g._id === id
          ? {
              ...g,
              status: atualizada.status,
              dataAgendamento: atualizada.dataAgendamento,
              idAgendamento: atualizada.idAgendamento,
              localAgendamento: atualizada.localAgendamento,
              observacoesAgendamento: atualizada.observacoesAgendamento,
            }
          : g
      )
      fecharAcoes()
    } catch (err) {
      setErroAcao(err.message)
    }
  }

  function confirmarAgendamento(id) {
    if (!dataAgenda || !horaAgenda || !minutoAgenda) {
      setErroAcao('Informe a data e a hora da consulta.')
      return
    }
    const horario = `${horaAgenda}:${minutoAgenda}`
    // Não permite agendar em momento anterior ao atual
    if (new Date(`${dataAgenda}T${horario}`) < new Date()) {
      setErroAcao('Não é possível agendar em data/horário anterior ao atual.')
      return
    }
    moverGuia(id, {
      status: 'agendado',
      dataAgendamento: `${dataAgenda}T${horario}`,
      idAgendamento: idAgendamento.trim(),
      localAgendamento: localAgenda.trim(),
      observacoesAgendamento: observacoesAgenda.trim(),
    })
  }

  // Janela de movimentação (agendar/cancelar): compartilhada entre a lista e
  // a pré-visualização da guia
  const modalMovimentacao = (
    <div
      className={`modal-overlay ${movimentando ? 'aberto' : ''}`}
      onClick={(e) => {
        if ((e.target as HTMLElement).classList.contains('modal-overlay')) fecharAcoes()
      }}
    >
        {movimentando && (
          <div className="modal-content modal-movimentacao">
            <div className="modal-header">
              <h3>
                <i className="fa-solid fa-right-left"></i> Movimentação da guia
              </h3>
              <button type="button" className="modal-sair" onClick={fecharAcoes}>
                <i className="fa-solid fa-right-from-bracket"></i> Sair
              </button>
            </div>
            <div className="modal-body">
              <p className="modal-texto-confirmacao">
                Paciente <strong>{movimentando.paciente}</strong> —{' '}
                {movimentando.especialidadeNome ||
                  movimentando.especialidade?.nome ||
                  'especialidade não informada'}
              </p>

              {erroAcao && <span className="menu-acoes-erro">{erroAcao}</span>}

              {modoMovimento === 'menu' && (
                <div className="modal-botoes-confirmacao">
                  {movimentando.status === 'encaminhado' && (
                    <button
                      type="button"
                      className="btn-menu-acao"
                      onClick={() => {
                        setModoMovimento('agendar')
                        setDataAgenda('')
                        setHoraAgenda('')
                        setMinutoAgenda('')
                        setIdAgendamento('')
                        setLocalAgenda('')
                        setObservacoesAgenda('')
                        setErroAcao('')
                      }}
                    >
                      <i className="fa-solid fa-calendar-plus"></i> Agendar
                    </button>
                  )}
                  {movimentando.status === 'agendado' && (
                    <button
                      type="button"
                      className="btn-menu-acao"
                      onClick={() => setModoMovimento('desagendar')}
                    >
                      <i className="fa-solid fa-calendar-xmark"></i> Cancelar
                      agendamento
                    </button>
                  )}
                  {['encaminhado', 'agendado'].includes(
                    movimentando.status
                  ) && (
                    <button
                      type="button"
                      className="btn-menu-acao cancelar"
                      onClick={() => setModoMovimento('cancelar')}
                    >
                      <i className="fa-solid fa-ban"></i> Cancelar encaminhamento
                    </button>
                  )}
                </div>
              )}

              {modoMovimento === 'desagendar' && (
                <>
                  <p className="modal-texto-confirmacao">
                    Deseja realmente cancelar este agendamento? O paciente{' '}
                    <strong>{movimentando.paciente}</strong> retornará à lista
                    de espera nos encaminhamentos e poderá ser agendado
                    novamente.
                  </p>
                  <div className="modal-botoes-confirmacao">
                    <button
                      type="button"
                      className="btn-voltar-modal"
                      onClick={() => setModoMovimento('menu')}
                    >
                      Não, voltar
                    </button>
                    <button
                      type="button"
                      className="btn-confirmar-agendar"
                      onClick={() =>
                        moverGuia(movimentando._id, { status: 'encaminhado' })
                      }
                    >
                      <i className="fa-solid fa-calendar-xmark"></i> Sim,
                      cancelar agendamento
                    </button>
                  </div>
                </>
              )}

              {modoMovimento === 'agendar' && (
                <div className="form-agendar">
                  <div className="form-group">
                    <label htmlFor="agenda-modal-data">Data da consulta</label>
                    <input
                      id="agenda-modal-data"
                      type="date"
                      min={hojeLocalISO()}
                      value={dataAgenda}
                      onChange={(ev) => {
                        setDataAgenda(ev.target.value)
                        setErroAcao('')
                      }}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="agenda-modal-hora">Horário da consulta</label>
                    <div className="selecao-horario">
                      <select
                        id="agenda-modal-hora"
                        value={horaAgenda}
                        onChange={(ev) => {
                          setHoraAgenda(ev.target.value)
                          setErroAcao('')
                        }}
                      >
                        <option value="">Hora</option>
                        {Array.from({ length: 14 }, (_, i) => String(i + 7).padStart(2, '0')).map(
                          (h) => (
                            <option key={h} value={h}>
                              {h}h
                            </option>
                          )
                        )}
                      </select>
                      <select
                        aria-label="Minutos do horário da consulta"
                        value={minutoAgenda}
                        onChange={(ev) => {
                          setMinutoAgenda(ev.target.value)
                          setErroAcao('')
                        }}
                      >
                        <option value="">Min</option>
                        {['00', '15', '30', '45'].map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label htmlFor="agenda-modal-id">ID do Agendamento</label>
                    <input
                      id="agenda-modal-id"
                      type="text"
                      style={{ width: '100%' }}
                      value={idAgendamento}
                      onChange={(ev) => setIdAgendamento(ev.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="agenda-modal-local">Local</label>
                    <input
                      id="agenda-modal-local"
                      type="text"
                      style={{ width: '100%' }}
                      value={localAgenda}
                      onChange={(ev) => setLocalAgenda(ev.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="agenda-modal-obs">Observações</label>
                    <textarea
                      id="agenda-modal-obs"
                      style={{ width: '100%' }}
                      value={observacoesAgenda}
                      onChange={(ev) => setObservacoesAgenda(ev.target.value)}
                    />
                  </div>
                  <div className="form-agendar-botoes">
                    <button
                      type="button"
                      className="btn-confirmar-agendar"
                      disabled={!dataAgenda || !horaAgenda || !minutoAgenda}
                      onClick={() => confirmarAgendamento(movimentando._id)}
                    >
                      <i className="fa-solid fa-check"></i> Confirmar
                    </button>
                    <button
                      type="button"
                      className="btn-voltar-agendar"
                      onClick={() => {
                        setModoMovimento('menu')
                        setErroAcao('')
                      }}
                    >
                      Voltar
                    </button>
                  </div>
                </div>
              )}

              {modoMovimento === 'cancelar' && (
                <>
                  <p className="modal-texto-confirmacao">
                    Deseja realmente cancelar esta guia? O encaminhamento será
                    movido para a aba <strong>Cancelados</strong> e{' '}
                    <strong>esta ação não poderá ser desfeita</strong>.
                  </p>
                  <div className="modal-botoes-confirmacao">
                    <button
                      type="button"
                      className="btn-voltar-modal"
                      onClick={() => setModoMovimento('menu')}
                    >
                      Não, voltar
                    </button>
                    <button
                      type="button"
                      className="btn-confirmar-cancelamento"
                      onClick={() =>
                        moverGuia(movimentando._id, { status: 'cancelado' })
                      }
                    >
                      <i className="fa-solid fa-ban"></i> Sim, cancelar guia
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
  )

  // Pré-visualização da guia selecionada pela ação "Visualizar"
  if (guia) {
    return (
      <Painel
        titulo="Encaminhamentos"
        subtitulo="Pré-visualização da guia de encaminhamento"
        nav={navEncaminhamentos}
      >
        {/* Agendamento da consulta, quando já marcado pela regulação */}
        {guia.status === 'agendado' && guia.dataAgendamento && (
          <div className="msg-sucesso" style={{ marginBottom: 16 }}>
            <i className="fa-solid fa-calendar-check"></i>
            <span>
              Consulta agendada para <strong>{formatarDataAgendamento(guia.dataAgendamento)}</strong>.
              {guia.idAgendamento ? (
                <>
                  {' '}ID do agendamento: <strong>{guia.idAgendamento}</strong>.
                </>
              ) : null}
              {guia.observacoesAgendamento ? (
                <>
                  {' '}Observações: <strong>{guia.observacoesAgendamento}</strong>.
                </>
              ) : null}
            </span>
          </div>
        )}

        <GuiaEncaminhamento
          encaminhamento={guia}
          regrasClassificacao={regrasClassificacao}
          usuario={null}
          textoVoltar="Voltar para a lista"
          acoesTopo={
            ['encaminhado', 'agendado'].includes(guia.status) ? (
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setMovimentando(guia)
                  setModoMovimento('menu')
                  setErroAcao('')
                }}
              >
                <i className="fa-solid fa-right-left"></i>
                <span>Movimentar guia</span>
              </button>
            ) : undefined
          }
          onClose={() => setGuia(null)}
        />

        {modalMovimentacao}
      </Painel>
    )
  }

  return (
    <Painel
      titulo="Encaminhamentos"
      subtitulo="Acompanhe os encaminhamentos da regulação odontológica"
      nav={navEncaminhamentos}
      contadores={{
        '/gestor/encaminhamentos': totalEncaminhados,
      }}
    >
      {erro && (
        <div className="msg-erro">
          <i className="fa-solid fa-circle-exclamation"></i>
          <span>{erro}</span>
        </div>
      )}

      <div className="card">
        <h3>
          <i className="fa-solid fa-file-medical"></i> {aba.titulo}
        </h3>
        <p className="card-sub">{aba.subtitulo}</p>

        <div className="listagem-ferramentas">
          <div className="ordenacao-linha">
            <i
              className="fa-solid fa-arrow-down-wide-short"
              aria-hidden="true"
            ></i>
            <label htmlFor="ordenacao-risco">Ordenar por risco:</label>
            <select
              id="ordenacao-risco"
              value={ordenacaoRisco}
              onChange={(e) => setOrdenacaoRisco(e.target.value)}
            >
              <option value="">Sem prioridade de risco</option>
              <option value="graves">Mais graves primeiro</option>
              <option value="leves">Menos graves primeiro</option>
            </select>
            <label htmlFor="ordenacao-tempo">e por tempo:</label>
            <select
              id="ordenacao-tempo"
              value={ordenacaoTempo}
              onChange={(e) => setOrdenacaoTempo(e.target.value)}
            >
              <option value="recentes">Mais recentes primeiro</option>
              <option value="antigos">Mais antigos primeiro</option>
            </select>
          </div>

          <button
            type="button"
            className={`btn-filtros${filtrosAtivos > 0 ? ' ativo' : ''}`}
            onClick={() => setMostrarFiltros((m) => !m)}
            aria-expanded={mostrarFiltros}
          >
            <i className="fa-solid fa-filter" aria-hidden="true"></i>
            <span>Filtros</span>
            {filtrosAtivos > 0 && (
              <span className="filtros-contador">{filtrosAtivos}</span>
            )}
          </button>
        </div>

        {mostrarFiltros && (
          <div className="filtros-painel">
            <div className="filtro-campo">
              <label htmlFor="filtro-especialidade">Especialidade</label>
              <select
                id="filtro-especialidade"
                value={filtros.especialidade}
                onChange={(e) => {
                  setFiltros((f) => ({ ...f, especialidade: e.target.value }))
                  // Ao escolher uma especialidade, prioriza a ordem de
                  // atendimento: risco (mais grave primeiro) e, no mesmo
                  // nível, mais recente primeiro.
                  if (e.target.value && !ordenacaoRisco) {
                    setOrdenacaoRisco('graves')
                  }
                }}
              >
                <option value="">Todas as especialidades</option>
                {especialidades.map((esp) => (
                  <option key={esp._id} value={esp._id}>
                    {esp.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="filtro-campo">
              <label htmlFor="filtro-unidade">Unidade de saúde</label>
              <select
                id="filtro-unidade"
                value={filtros.unidade}
                onChange={(e) =>
                  setFiltros((f) => ({ ...f, unidade: e.target.value }))
                }
              >
                <option value="">Todas as unidades</option>
                {unidades.map((u) => (
                  <option key={u._id} value={u.apelido}>
                    {u.apelido}
                  </option>
                ))}
              </select>
            </div>

            <div className="filtro-campo">
              <label htmlFor="filtro-risco">Classificação de risco</label>
              <select
                id="filtro-risco"
                value={filtros.risco}
                onChange={(e) =>
                  setFiltros((f) => ({ ...f, risco: e.target.value }))
                }
              >
                <option value="">Todos os riscos</option>
                {niveisRisco.map((nivel) => (
                  <option key={nivel} value={nivel}>
                    {nivel}
                  </option>
                ))}
              </select>
            </div>

            <div className="filtro-campo">
              <label htmlFor="filtro-inicio">
                {aba.campoPeriodo === 'dataAgendamento'
                  ? 'Data da consulta — de'
                  : 'Período — de'}
              </label>
              <input
                id="filtro-inicio"
                type="date"
                value={filtros.inicio}
                max={filtros.fim || undefined}
                onChange={(e) =>
                  setFiltros((f) => ({ ...f, inicio: e.target.value }))
                }
              />
            </div>

            <div className="filtro-campo">
              <label htmlFor="filtro-fim">Até</label>
              <input
                id="filtro-fim"
                type="date"
                value={filtros.fim}
                min={filtros.inicio || undefined}
                onChange={(e) =>
                  setFiltros((f) => ({ ...f, fim: e.target.value }))
                }
              />
            </div>

            {filtrosAtivos > 0 && (
              <button
                type="button"
                className="btn-limpar-filtros"
                onClick={() =>
                  setFiltros({ especialidade: '', risco: '', unidade: '', inicio: '', fim: '' })
                }
              >
                <i className="fa-solid fa-xmark" aria-hidden="true"></i>
                Limpar filtros
              </button>
            )}
          </div>
        )}

        <div className="tabela-wrap">
          <table className="tabela">
            <thead>
              <tr>
                <th>Paciente</th>
                <th>Unidade de saúde</th>
                <th>Especialidade</th>
                <th>Risco</th>
                <th>Data</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((e) => {
                const risco = classificarRisco(e.pontuacaoTriagem || 0, regrasClassificacao)
                return (
                  <tr key={e._id}>
                    <td>{e.paciente}</td>
                    <td>{e.unidadeSaude || '—'}</td>
                    <td>{e.especialidadeNome || e.especialidade?.nome || '—'}</td>
                    <td>
                      <span className={`badge-papel ${classeRisco(risco.nivel)}`}>
                        {risco.nivel || risco.titulo}
                      </span>
                    </td>
                    <td>{formatarData(e.createdAt)}</td>
                    <td className="celula-acoes">
                      {['encaminhado', 'agendado'].includes(e.status) && (
                        <button
                          type="button"
                          className="botao-acao"
                          title="Movimentar guia (agendar/cancelar)"
                          onClick={() => {
                            setMovimentando(e)
                            setModoMovimento('menu')
                            setErroAcao('')
                          }}
                        >
                          <i className="fa-solid fa-right-left"></i>{' '}
                          Movimentação
                        </button>
                      )}{' '}
                      <button
                        type="button"
                        className="botao-acao"
                        title="Visualizar guia"
                        onClick={() => setGuia(e)}
                      >
                        <i className="fa-solid fa-eye"></i>
                      </button>
                    </td>
                  </tr>
                )
              })}
              {lista.length === 0 && (
                <tr>
                      <td colSpan={6}>
                    Nenhum encaminhamento {aba.titulo.toLowerCase()} até o
                    momento.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalMovimentacao}
    </Painel>
  )
}

import { useEffect, useState } from 'react'
import { Painel } from '../../components/Layout'
import GuiaEncaminhamento from '../../components/GuiaEncaminhamento'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../services/api'
import { maskCPF, isValidCPF, onlyDigits, cpfFormatado } from '../../utils/cpf'

// Classificação de risco (mesma lógica usada pelo painel do gestor)
function classificarRisco(pontuacao, regras) {
  const ordenadas = [...(regras?.length ? regras : [])].sort(
    (a, b) => b.minimo - a.minimo
  )
  for (const regra of ordenadas) {
    if (pontuacao >= regra.minimo) return regra
  }
  return ordenadas[ordenadas.length - 1]
}

// Cor de cada nível de risco no gráfico (do mais grave ao menos grave)
const coresRisco = {
  altissimo: 'var(--gov-red)',
  alto: '#1351b4',
  medio: '#f8c100',
  baixo: '#15803d',
}

function corDoNivel(nivel) {
  if (!nivel) return '#94a3b8'
  if (nivel.includes('Altíssimo')) return coresRisco.altissimo
  if (nivel.includes('Alto')) return coresRisco.alto
  if (nivel.includes('Médio')) return coresRisco.medio
  if (nivel.includes('Baixo')) return coresRisco.baixo
  return '#94a3b8'
}

export default function DentistaDashboardPage() {
  const { user } = useAuth()

  // Pacientes com consulta agendada (guias emitidas por este profissional)
  const [agendados, setAgendados] = useState([])
  const [aguardando, setAguardando] = useState(0)
  const [erroAgendados, setErroAgendados] = useState('')
  // Todas as guias do dentista + regras de risco para o gráfico
  const [minhasGuias, setMinhasGuias] = useState([])
  const [regrasRisco, setRegrasRisco] = useState([])

  useEffect(() => {
    api('/encaminhamentos')
      .then((lista) => {
        // Apenas guias emitidas por este profissional
        const minhas = lista.filter((e) => e.dentistaId === user?._id)
        setMinhasGuias(minhas)
        setAgendados(
          minhas
            .filter((e) => e.status === 'agendado' && e.dataAgendamento)
            .sort(
              (a, b) =>
                new Date(a.dataAgendamento).getTime() -
                new Date(b.dataAgendamento).getTime()
            )
        )
        // Aguardando agendamento: guias emitidas (pendente) ou já
        // encaminhadas à regulação, ambas ainda sem consulta marcada
        setAguardando(
          minhas.filter((e) => ['pendente', 'encaminhado'].includes(e.status))
            .length
        )
      })
      .catch(() => setErroAgendados('Não foi possível carregar os agendamentos.'))
    api('/classificacao-risco')
      .then((c) => setRegrasRisco(c?.regras || []))
      .catch(() => {})
  }, [user?._id])

  // Distribuição dos encaminhamentos do dentista por nível de risco,
  // na ordem de gravidade definida na matriz do gestor
  const regrasOrdenadas = [...(regrasRisco.length ? regrasRisco : [])].sort(
    (a, b) => b.minimo - a.minimo
  )
  const contagemPorNivel = regrasOrdenadas.map((regra) => ({
    nivel: regra.nivel,
    total: minhasGuias.filter(
      (e) => classificarRisco(e.pontuacaoTriagem || 0, regrasRisco)?.nivel === regra.nivel
    ).length,
  }))
  const totalGuias = minhasGuias.length
  // Monta o degradê circular do gráfico conforme a participação de cada nível
  let acumulado = 0
  const gradientes = contagemPorNivel.map(({ nivel, total }) => {
    const inicio = totalGuias ? (acumulado / totalGuias) * 100 : 0
    acumulado += total
    const fim = totalGuias ? (acumulado / totalGuias) * 100 : 0
    return `${corDoNivel(nivel)} ${inicio}% ${fim}%`
  })
  const gradienteRosca = gradientes.length
    ? `conic-gradient(${gradientes.join(', ')})`
    : 'conic-gradient(#94a3b8 0% 100%)'

  // Reimpressão de guia: busca por CPF + data de nascimento
  const [cpfReimpressao, setCpfReimpressao] = useState('')
  const [nascReimpressao, setNascReimpressao] = useState('')
  const [cpfInvalido, setCpfInvalido] = useState(false)
  const [buscando, setBuscando] = useState(false)
  const [erroReimpressao, setErroReimpressao] = useState('')

  // Resultado da busca: lista de guias do paciente + guia escolhida para impressão
  const [resultados, setResultados] = useState(null)
  const [guia, setGuia] = useState(null)
  const [regrasClassificacao, setRegrasClassificacao] = useState([])
  const [unidadeDentista, setUnidadeDentista] = useState(null)

  function handleCpfChange(valor) {
    setCpfReimpressao(maskCPF(valor))
    setCpfInvalido(false)
    setErroReimpressao('')
  }

  async function buscarGuia(e) {
    e.preventDefault()
    setErroReimpressao('')

    const cpf = onlyDigits(cpfReimpressao)
    if (!isValidCPF(cpf)) {
      setCpfInvalido(true)
      setErroReimpressao('CPF inválido. Verifique os dígitos digitados.')
      return
    }
    if (!nascReimpressao) {
      setErroReimpressao('Informe a data de nascimento do paciente.')
      return
    }

    try {
      setBuscando(true)
      const lista = await api(
        `/encaminhamentos/reimpressao?cpf=${cpf}&dataNascimento=${nascReimpressao}`
      )
      setResultados(lista)
    } catch (err) {
      setErroReimpressao(err.message)
    } finally {
      setBuscando(false)
    }
  }

  // Guia escolhida na lista: carrega os complementos e abre a pré-visualização
  async function selecionarGuia(enc) {
    setErroReimpressao('')

    // Mesmos complementos usados na emissão: metodologia de classificação
    // de risco e unidade do dentista para preencher a guia impressa
    const [classificacao, unidade] = await Promise.all([
      api('/classificacao-risco').catch(() => null),
      api('/unidades/minha').catch(() => null),
    ])

    setRegrasClassificacao(classificacao?.regras || [])
    setUnidadeDentista(unidade || null)
    setGuia(enc)
  }

  // Com a guia escolhida, apenas a pré-visualização é exibida
  if (guia) {
    return (
      <Painel
        titulo="Reimpressão de Guia"
        subtitulo="Pré-visualização da guia de encaminhamento"
      >
        <GuiaEncaminhamento
          encaminhamento={guia}
          regrasClassificacao={regrasClassificacao}
          unidade={unidadeDentista}
          usuario={user}
          mensagemSucesso="Guia localizada com sucesso! Confira os dados e imprima."
          textoVoltar="Nova busca"
          onClose={() => {
            setGuia(null)
            setResultados(null)
          }}
        />
      </Painel>
    )
  }

  // Busca concluída: lista as guias do paciente para escolher qual imprimir
  if (resultados) {
    return (
      <Painel
        titulo="Reimpressão de Guia"
        subtitulo="Encaminhamentos encontrados para o paciente"
      >
        <div className="card">
          <h3>
            <i className="fa-solid fa-list"></i> Encaminhamentos ({resultados.length})
          </h3>
          <p className="card-sub">
            Paciente <strong>{resultados[0]?.paciente}</strong> — selecione a guia que deseja imprimir.
          </p>

          {erroReimpressao && (
            <div className="msg-erro">
              <i className="fa-solid fa-circle-exclamation"></i>
              <span>{erroReimpressao}</span>
            </div>
          )}

          <div className="tabela-wrap">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Data/Hora</th>
                  <th>Especialidade</th>
                  <th>Motivo</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {resultados.map((enc) => (
                  <tr key={enc._id}>
                    <td>
                      {new Date(enc.createdAt).toLocaleString('pt-BR', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td>{enc.especialidadeNome || enc.especialidade?.nome || '—'}</td>
                    <td>{enc.motivo || '—'}</td>
                    <td>
                      <button
                        type="button"
                        className="btn-consultar"
                        style={{ width: 'auto', padding: '8px 16px' }}
                        onClick={() => selecionarGuia(enc)}
                      >
                        <i className="fa-solid fa-print"></i>
                        <span>Imprimir</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            className="btn-secundario"
            style={{ marginTop: 16 }}
            onClick={() => setResultados(null)}
          >
            <i className="fa-solid fa-arrow-left"></i>
            <span>Nova busca</span>
          </button>
        </div>
      </Painel>
    )
  }

  return (
    <Painel
      titulo="Painel do Dentista/Especialista"
      subtitulo="Área do profissional de saúde"
    >
      {/* Seção superior: pacientes agendados + gráfico de risco */}
      <div className="charts-grid">
        {/* Espaço dos pacientes agendados */}
        <div className="card">
          <h3>
            <i className="fa-solid fa-calendar-day"></i> Pacientes Agendados (
            {agendados.length})
          </h3>
          <p className="card-sub">
            Pacientes com consulta agendada, do mais próximo para o mais
            distante.
          </p>

          {erroAgendados && (
            <div className="msg-erro">
              <i className="fa-solid fa-circle-exclamation"></i>
              <span>{erroAgendados}</span>
            </div>
          )}

          <div className="tabela-wrap">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Paciente</th>
                  <th>CPF</th>
                  <th>Data/Hora do Agendamento</th>
                </tr>
              </thead>
              <tbody>
                {agendados.map((e) => (
                  <tr key={e._id}>
                    <td>{e.paciente}</td>
                    <td>{cpfFormatado(e.cpf)}</td>
                    <td>
                      {new Date(e.dataAgendamento).toLocaleString('pt-BR', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </td>
                  </tr>
                ))}
                {agendados.length === 0 && !erroAgendados && (
                  <tr>
                    <td colSpan={3}>Nenhum agendamento no momento.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Gráfico de classificação de risco */}
        <div>
          {/* Card com total de encaminhamentos aguardando agendamento */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="cabecalho-lista" style={{ marginBottom: 0 }}>
              <h3 style={{ margin: 0 }}>
                <i className="fa-solid fa-clock"></i> Aguardando Agendamento
              </h3>
              <span className="stat-value" style={{ fontSize: '1.75rem', fontWeight: 700, color: '#f8c100' }}>
                {aguardando}
              </span>
            </div>
            <p className="card-sub" style={{ marginTop: 8 }}>
              Encaminhamentos que ainda não possuem agendamento marcado.
            </p>
          </div>

          {/* Gráfico de rosca por classificação de risco */}
          <div className="card">
            <h3>
              <i className="fa-solid fa-chart-pie"></i> Encaminhamentos por Risco
              ({totalGuias})
            </h3>
            <p className="card-sub">
              Distribuição dos seus encaminhamentos por classificação de risco.
            </p>
            <div className="chart-donut-area">
              <div
                className="chart-donut"
                style={{ background: gradienteRosca }}
              ></div>
              <div className="donut-legend">
                {contagemPorNivel.map(({ nivel, total }) => (
                  <div className="donut-legend-item" key={nivel}>
                    <span
                      className="legend-dot"
                      style={{ backgroundColor: corDoNivel(nivel) }}
                    ></span>
                    {nivel} — {total}
                  </div>
                ))}
                {totalGuias === 0 && (
                  <div className="donut-legend-item">
                    <span
                      className="legend-dot"
                      style={{ backgroundColor: '#94a3b8' }}
                    ></span>
                    Nenhum encaminhamento ainda
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Seção inferior: guias e agenda */}
      <div className="card">
        <h3>
          <i className="fa-solid fa-print"></i> Reimpressão de Guia
        </h3>
        <p className="card-sub">
          Informe o CPF e a data de nascimento do paciente para localizar a guia
          de encaminhamento.
        </p>

        {erroReimpressao && (
          <div className="msg-erro">
            <i className="fa-solid fa-circle-exclamation"></i>
            <span>{erroReimpressao}</span>
          </div>
        )}

        <form onSubmit={buscarGuia} noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="cpfReimpressao">CPF do Paciente *</label>
              <div className="input-box">
                <i className="fa-solid fa-id-card input-icon"></i>
                <input
                  type="text"
                  id="cpfReimpressao"
                  placeholder="000.000.000-00"
                  maxLength={14}
                  autoComplete="off"
                  className={cpfInvalido ? 'is-invalid' : ''}
                  value={cpfReimpressao}
                  onChange={(e) => handleCpfChange(e.target.value)}
                  disabled={buscando}
                  required
                />
              </div>
              {cpfInvalido && (
                <div className="error-message">
                  CPF inválido. Verifique os dígitos digitados.
                </div>
              )}
            </div>
            <div className="form-group">
              <label htmlFor="nascReimpressao">Data de Nascimento *</label>
              <div className="input-box">
                <i className="fa-solid fa-calendar input-icon"></i>
                <input
                  type="date"
                  id="nascReimpressao"
                  value={nascReimpressao}
                  onChange={(e) => {
                    setNascReimpressao(e.target.value)
                    setErroReimpressao('')
                  }}
                  disabled={buscando}
                  required
                />
              </div>
            </div>
          </div>
          <button className="btn-consultar" disabled={buscando} style={{ marginTop: 12 }}>
            <i className={buscando ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-print'}></i>
            <span>{buscando ? 'Buscando...' : 'Buscar e Reimprimir'}</span>
          </button>
        </form>
      </div>
    </Painel>
  )
}

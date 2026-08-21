import { useState } from 'react'
import { Painel } from '../../components/Layout'
import GuiaEncaminhamento from '../../components/GuiaEncaminhamento'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../services/api'
import { maskCPF, isValidCPF, onlyDigits } from '../../utils/cpf'

export default function DentistaDashboardPage() {
  const { user } = useAuth()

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
            <i className="fa-solid fa-calendar-day"></i> Pacientes Agendados
            <span className="badge-prototype">
              <i className="fa-solid fa-hourglass-half"></i> Em breve
            </span>
          </h3>
          <p className="card-sub">
            Aqui serão exibidos os pacientes com agendamento confirmado para os
            próximos dias.
          </p>
          <div className="chart-bars" style={{ justifyContent: 'center', minHeight: 180 }}>
            <div className="notice-badge" style={{ maxWidth: 320, margin: '0 auto' }}>
              <i className="fa-solid fa-circle-info"></i>
              <span>Nenhum agendamento no momento.</span>
            </div>
          </div>
        </div>

        {/* Gráfico de classificação de risco */}
        <div>
          {/* Card com total de encaminhamentos aguardando agendamento */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="cabecalho-lista" style={{ marginBottom: 0 }}>
              <h3 style={{ margin: 0 }}>
                <i className="fa-solid fa-clock"></i> Aguardando Agendamento
                <span className="badge-prototype">
                  <i className="fa-solid fa-hourglass-half"></i> Em breve
                </span>
              </h3>
              <span className="stat-value" style={{ fontSize: '1.75rem', fontWeight: 700, color: '#f8c100' }}>
                0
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
              <span className="badge-prototype">
                <i className="fa-solid fa-hourglass-half"></i> Em breve
              </span>
            </h3>
            <p className="card-sub">Distribuição por classificação de risco (protótipo).</p>
            <div className="chart-donut-area">
              <div
                className="chart-donut"
                style={{
                  background:
                    'conic-gradient(#15803d 0% 30%, #f8c100 30% 55%, #1351b4 55% 80%, #94a3b8 80% 100%)',
                }}
              ></div>
              <div className="donut-legend">
                <div className="donut-legend-item">
                  <span className="legend-dot" style={{ backgroundColor: '#15803d' }}></span>
                  Baixo
                </div>
                <div className="donut-legend-item">
                  <span className="legend-dot" style={{ backgroundColor: '#f8c100' }}></span>
                  Médio
                </div>
                <div className="donut-legend-item">
                  <span className="legend-dot" style={{ backgroundColor: '#1351b4' }}></span>
                  Alto
                </div>
                <div className="donut-legend-item">
                  <span className="legend-dot" style={{ backgroundColor: '#94a3b8' }}></span>
                  Urgente
                </div>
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

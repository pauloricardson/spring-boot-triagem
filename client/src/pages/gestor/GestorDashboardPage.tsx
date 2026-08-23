import { useEffect, useState } from 'react'
import { Painel } from '../../components/Layout'
import { api } from '../../services/api'
import { cpfFormatado } from '../../utils/cpf'

export default function GestorDashboardPage() {
  const [totais, setTotais] = useState({
    usuarios: '—',
    gestoresAtivos: '—',
    dentistas: '—',
    slides: '—',
    encaminhamentos: '—',
  })

  // Todos os agendamentos ativos (qualquer unidade/profissional)
  const [agendados, setAgendados] = useState([])
  const [erroAgendados, setErroAgendados] = useState('')
  // Todas as guias: alimentam os gráficos do painel
  const [encaminhamentos, setEncaminhamentos] = useState([])

  useEffect(() => {
    api('/estatisticas')
      .then(setTotais)
      .catch(() => {})
    api('/encaminhamentos')
      .then((lista) => {
        setEncaminhamentos(lista)
        setAgendados(
          lista
            .filter((e) => e.status === 'agendado' && e.dataAgendamento)
            .sort(
              (a, b) =>
                new Date(a.dataAgendamento).getTime() -
                new Date(b.dataAgendamento).getTime()
            )
        )
      })
      .catch(() => setErroAgendados('Não foi possível carregar os agendamentos.'))
  }, [])

  // Barras: encaminhamentos emitidos por mês nos últimos 8 meses
  const mesesBarra = (() => {
    const hoje = new Date()
    const meses = []
    for (let i = 7; i >= 0; i--) {
      const ref = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1)
      meses.push({
        rotulo: ref.toLocaleDateString('pt-BR', { month: 'short' }),
        anoMes: `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, '0')}`,
        total: 0,
      })
    }
    for (const e of encaminhamentos) {
      const criado = new Date(e.createdAt)
      if (Number.isNaN(criado.getTime())) continue
      const anoMes = `${criado.getFullYear()}-${String(criado.getMonth() + 1).padStart(2, '0')}`
      const alvo = meses.find((m) => m.anoMes === anoMes)
      if (alvo) alvo.total++
    }
    return meses
  })()
  const maxBarra = Math.max(1, ...mesesBarra.map((m) => m.total))

  // Rosca: distribuição de todas as guias por status
  const coresStatus = {
    pendente: '#f8c100',
    encaminhado: '#1351b4',
    agendado: '#0f766e',
    concluido: '#15803d',
    cancelado: '#94a3b8',
  }
  const contagemStatus = Object.keys(coresStatus).map((status) => ({
    status,
    total: encaminhamentos.filter((e) => e.status === status).length,
  }))
  const totalGuias = encaminhamentos.length
  let acumuladoRosca = 0
  const gradientesRosca = contagemStatus.map(({ total }) => {
    const inicio = totalGuias ? (acumuladoRosca / totalGuias) * 100 : 0
    acumuladoRosca += total
    const fim = totalGuias ? (acumuladoRosca / totalGuias) * 100 : 0
    return `${inicio}% ${fim}%`
  })
  const gradienteRosca = totalGuias
    ? `conic-gradient(${contagemStatus
        .map(({ status }, i) => `${coresStatus[status]} ${gradientesRosca[i]}`)
        .join(', ')})`
    : 'conic-gradient(#94a3b8 0% 100%)'

  return (
    <Painel
      titulo="Início"
      subtitulo="Visão geral do sistema de regulação odontológica"
    >
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fa-solid fa-users"></i>
          </div>
          <div>
            <div className="stat-value">{totais.usuarios}</div>
            <div className="stat-label">Usuários cadastrados</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fa-solid fa-user-tie"></i>
          </div>
          <div>
            <div className="stat-value">{totais.gestoresAtivos}</div>
            <div className="stat-label">Gestores ativos</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fa-solid fa-user-doctor"></i>
          </div>
          <div>
            <div className="stat-value">{totais.dentistas}</div>
            <div className="stat-label">Dentistas/Profissionais</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fa-solid fa-images"></i>
          </div>
          <div>
            <div className="stat-value">{totais.slides}</div>
            <div className="stat-label">Informativos publicados</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">
            <i className="fa-solid fa-file-medical"></i>
          </div>
          <div>
            <div className="stat-value">{totais.encaminhamentos}</div>
            <div className="stat-label">Encaminhamentos</div>
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card">
          <h3>
            <i className="fa-solid fa-chart-column"></i> Encaminhamentos por
            período
          </h3>
          <p className="card-sub">
            Guias emitidas por mês nos últimos 8 meses (todas as unidades).
          </p>
          <div className="chart-bars">
            {mesesBarra.map((m) => (
              <div className="bar-col" key={m.anoMes} title={`${m.total} em ${m.rotulo}`}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#475569' }}>
                  {m.total}
                </span>
                <div
                  className="bar"
                  style={{
                    height: `${Math.max(4, (m.total / maxBarra) * 100)}%`,
                  }}
                ></div>
                <span className="bar-label">{m.rotulo}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3>
            <i className="fa-solid fa-chart-pie"></i> Situação dos
            encaminhamentos ({totalGuias})
          </h3>
          <p className="card-sub">
            Distribuição de todas as guias por status.
          </p>
          <div className="chart-donut-area">
            <div
              className="chart-donut"
              style={{ background: gradienteRosca }}
            ></div>
            <div className="donut-legend">
              {contagemStatus.map(({ status, total }) => (
                <div className="donut-legend-item" key={status}>
                  <span
                    className="legend-dot"
                    style={{ backgroundColor: coresStatus[status] }}
                  ></span>
                  {status === 'pendente'
                    ? 'Pendentes'
                    : status === 'encaminhado'
                      ? 'Encaminhados'
                      : status === 'agendado'
                        ? 'Agendados'
                        : status === 'concluido'
                          ? 'Concluídos'
                          : 'Cancelados'}{' '}
                  — {total}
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

      {/* Agendamentos de todos os encaminhamentos da regulação */}
      <div className="card">
        <h3>
          <i className="fa-solid fa-calendar-day"></i> Agendamentos (
          {agendados.length})
        </h3>
        <p className="card-sub">
          Todos os pacientes com consulta agendada, do mais próximo para o mais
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
                <th>Unidade de saúde</th>
                <th>Especialidade</th>
                <th>Data/Hora do Agendamento</th>
              </tr>
            </thead>
            <tbody>
              {agendados.map((e) => (
                <tr key={e._id}>
                  <td>{e.paciente}</td>
                  <td>{cpfFormatado(e.cpf)}</td>
                  <td>{e.unidadeSaude || '—'}</td>
                  <td>{e.especialidadeNome || e.especialidade?.nome || '—'}</td>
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
                  <td colSpan={5}>Nenhum agendamento no momento.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Painel>
  )
}

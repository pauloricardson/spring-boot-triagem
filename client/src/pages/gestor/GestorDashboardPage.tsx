import { useEffect, useState } from 'react'
import { Painel } from '../../components/Layout'
import { api } from '../../services/api'

export default function GestorDashboardPage() {
  const [totais, setTotais] = useState({
    usuarios: '—',
    gestoresAtivos: '—',
    dentistas: '—',
    slides: '—',
    encaminhamentos: '—',
  })

  useEffect(() => {
    api('/estatisticas')
      .then(setTotais)
      .catch(() => {})
  }, [])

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
            <span className="badge-prototype">
              <i className="fa-solid fa-hourglass-half"></i> Em breve
            </span>
          </h3>
          <p className="card-sub">
            Protótipo do gráfico — será alimentado com dados reais quando o
            módulo de encaminhamentos estiver ativo.
          </p>
          <div className="chart-bars">
            <div className="bar-col">
              <div className="bar" style={{ height: '35%' }}></div>
              <span className="bar-label">Jan</span>
            </div>
            <div className="bar-col">
              <div className="bar" style={{ height: '55%' }}></div>
              <span className="bar-label">Fev</span>
            </div>
            <div className="bar-col">
              <div className="bar" style={{ height: '42%' }}></div>
              <span className="bar-label">Mar</span>
            </div>
            <div className="bar-col">
              <div className="bar" style={{ height: '70%' }}></div>
              <span className="bar-label">Abr</span>
            </div>
            <div className="bar-col">
              <div className="bar" style={{ height: '58%' }}></div>
              <span className="bar-label">Mai</span>
            </div>
            <div className="bar-col">
              <div className="bar" style={{ height: '85%' }}></div>
              <span className="bar-label">Jun</span>
            </div>
            <div className="bar-col">
              <div className="bar" style={{ height: '64%' }}></div>
              <span className="bar-label">Jul</span>
            </div>
            <div className="bar-col">
              <div className="bar" style={{ height: '48%' }}></div>
              <span className="bar-label">Ago</span>
            </div>
          </div>
        </div>

        <div className="card">
          <h3>
            <i className="fa-solid fa-chart-pie"></i> Situação dos
            encaminhamentos
            <span className="badge-prototype">
              <i className="fa-solid fa-hourglass-half"></i> Em breve
            </span>
          </h3>
          <p className="card-sub">Distribuição por status (protótipo).</p>
          <div className="chart-donut-area">
            <div
              className="chart-donut"
              style={{
                background:
                  'conic-gradient(#1351b4 0% 45%, #f8c100 45% 70%, #15803d 70% 88%, #94a3b8 88% 100%)',
              }}
            ></div>
            <div className="donut-legend">
              <div className="donut-legend-item">
                <span
                  className="legend-dot"
                  style={{ backgroundColor: '#1351b4' }}
                ></span>
                Pendentes
              </div>
              <div className="donut-legend-item">
                <span
                  className="legend-dot"
                  style={{ backgroundColor: '#f8c100' }}
                ></span>
                Encaminhados
              </div>
              <div className="donut-legend-item">
                <span
                  className="legend-dot"
                  style={{ backgroundColor: '#15803d' }}
                ></span>
                Concluídos
              </div>
              <div className="donut-legend-item">
                <span
                  className="legend-dot"
                  style={{ backgroundColor: '#94a3b8' }}
                ></span>
                Cancelados
              </div>
            </div>
          </div>
        </div>
      </div>
    </Painel>
  )
}

import { Painel } from '../../components/Layout'

export default function RelatoriosPage() {
  return (
    <Painel
      titulo="Relatórios"
      subtitulo="Relatórios e indicadores da regulação odontológica"
    >
      <div className="card">
        <h3>
          <i className="fa-solid fa-chart-line"></i> Relatórios
          <span className="badge-prototype">
            <i className="fa-solid fa-hourglass-half"></i> Em breve
          </span>
        </h3>
        <p className="card-sub">
          O módulo de relatórios será disponibilizado em breve. Por enquanto,
          utilize os indicadores e gráficos da aba <strong>Início</strong>.
        </p>
      </div>
    </Painel>
  )
}

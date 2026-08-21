import { Painel } from '../../components/Layout'

export default function ConsultaPacientePage() {
  return (
    <Painel
      titulo="Consulta de Paciente"
      subtitulo="Busca e visualização de dados de pacientes"
    >
      <div className="card">
        <h3>
          <i className="fa-solid fa-magnifying-glass"></i> Buscar Paciente
          <span className="badge-prototype">
            <i className="fa-solid fa-hourglass-half"></i> Em breve
          </span>
        </h3>
        <p className="card-sub">
          O módulo de consulta de pacientes será disponibilizado em breve.
          Enquanto isso, utilize a aba <strong>Encaminhamentos</strong> para
          acompanhar as guias emitidas por você.
        </p>
      </div>
    </Painel>
  )
}

import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Painel } from '../../components/Layout'
import { api } from '../../services/api'
import { formatarData as formatarDataLocal } from '../../utils/data'

const rotuloStatus = {
  encaminhado: 'Encaminhado',
  agendado: 'Agendado',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
}

// Cada status tem uma cor própria no badge (azul, laranja, verde e vermelho).
// Guias antigas criadas com o status inicial "pendente" aparecem como
// "Encaminhado", o mesmo critério da aba de encaminhados do gestor.
const classeStatus = {
  pendente: 'encaminhado',
  encaminhado: 'encaminhado',
  agendado: 'agendado',
  concluido: 'concluido',
  cancelado: 'cancelado',
}

function formatarData(valor) {
  return formatarDataLocal(valor)
}

export default function EncaminhamentosPage() {
  const navigate = useNavigate()
  const [encaminhamentos, setEncaminhamentos] = useState([])
  const [erro, setErro] = useState('')

  useEffect(() => {
    api('/encaminhamentos')
      .then(setEncaminhamentos)
      .catch(() => setErro('Não foi possível carregar os encaminhamentos.'))
  }, [])

  return (
    <Painel
      titulo="Encaminhamentos"
      subtitulo="Guias de referência emitidas por você na UBS"
    >
      {erro && (
        <div className="msg-erro">
          <i className="fa-solid fa-circle-exclamation"></i>
          <span>{erro}</span>
        </div>
      )}

      <div className="card">
        <div className="cabecalho-lista">
          <h3>
            <i className="fa-solid fa-file-medical"></i> Minhas guias de
            encaminhamento
          </h3>
          <button
            className="btn-consultar"
            onClick={() => navigate('/dentista/encaminhamentos/novo')}
          >
            <i className="fa-solid fa-plus"></i>
            <span>Novo Encaminhamento</span>
          </button>
        </div>
        <p className="card-sub">
          Apenas os encaminhamentos emitidos por você são exibidos aqui. A
          regulação municipal tem acesso a todas as guias.
        </p>

        <div className="tabela-wrap">
          <table className="tabela">
            <thead>
              <tr>
                <th>Paciente</th>
                <th>CPF</th>
                <th>Especialidade</th>
                <th>Motivo</th>
                <th>Status</th>
                <th>Data</th>
              </tr>
            </thead>
            <tbody>
              {encaminhamentos.map((e) => (
                <tr key={e._id}>
                  <td>{e.paciente}</td>
                  <td>{e.cpf ? e.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : '—'}</td>
                  <td>{e.especialidadeNome || e.especialidade?.nome || '—'}</td>
                  <td>{e.motivo || '—'}</td>
                  <td>
                    <span className={`badge-papel ${classeStatus[e.status] || 'encaminhado'}`}>
                      {rotuloStatus[e.status] || 'Encaminhado'}
                    </span>
                  </td>
                  <td>{formatarData(e.createdAt)}</td>
                </tr>
              ))}
              {encaminhamentos.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    Nenhum encaminhamento registrado até o momento.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="login-footer-links">
        <Link to="/dentista">
          <i className="fa-solid fa-arrow-left"></i>
          <span>Voltar ao início</span>
        </Link>
      </div>
    </Painel>
  )
}

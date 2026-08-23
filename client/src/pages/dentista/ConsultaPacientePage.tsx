import { useEffect, useState } from 'react'
import { Painel } from '../../components/Layout'
import GuiaEncaminhamento from '../../components/GuiaEncaminhamento'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../services/api'
import { isValidCPF, onlyDigits, cpfFormatado } from '../../utils/cpf'

const rotulosStatus = {
  pendente: 'Pendente',
  encaminhado: 'Encaminhado',
  agendado: 'Agendado',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
}

function formatarData(valor) {
  if (!valor) return '—'
  return new Date(`${String(valor).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR')
}

// Somente dados de contato/localização são editáveis; identificação
// (nome, CPF, sexo, nascimento) fica fixa para preservar o cadastro
const formVazio = {
  telefone: '',
  nomeMae: '',
  municipioNascimento: '',
  endereco: '',
}

export default function ConsultaPacientePage() {
  const { user } = useAuth()

  // Busca
  const [termo, setTermo] = useState('')
  const [resultados, setResultados] = useState(null)
  const [buscando, setBuscando] = useState(false)
  const [erro, setErro] = useState('')

  // Cidadão selecionado + edição de cadastro
  const [paciente, setPaciente] = useState(null)
  const [encaminhamentos, setEncaminhamentos] = useState([])
  const [editando, setEditando] = useState(false)
  const [form, setForm] = useState(formVazio)
  const [salvando, setSalvando] = useState(false)
  const [msgEdicao, setMsgEdicao] = useState(null)
  const [sucessoExclusao, setSucessoExclusao] = useState('')

  // Guia escolhida para visualização (mesma tela de impressão)
  const [guia, setGuia] = useState(null)
  const [regrasClassificacao, setRegrasClassificacao] = useState([])
  const [unidade, setUnidade] = useState(null)

  useEffect(() => {
    api('/classificacao-risco')
      .then((c) => setRegrasClassificacao(c?.regras || []))
      .catch(() => {})
    api('/unidades/minha')
      .then(setUnidade)
      .catch(() => {})
  }, [])

  async function buscar(e) {
    e.preventDefault()
    setErro('')
    setSucessoExclusao('')
    const consulta = termo.trim()
    if (!consulta) {
      setErro('Informe o CPF ou o nome do paciente.')
      return
    }
    const digitos = onlyDigits(consulta)
    if (digitos.length === 11 && !isValidCPF(digitos)) {
      setErro('CPF inválido. Verifique os dígitos digitados.')
      return
    }
    try {
      setBuscando(true)
      const lista = await api(`/pacientes/busca?q=${encodeURIComponent(consulta)}`)
      setResultados(lista)
    } catch (err) {
      setErro(err.message)
    } finally {
      setBuscando(false)
    }
  }

  async function abrirPaciente(p) {
    setPaciente(p)
    setEditando(false)
    setMsgEdicao(null)
    setErro('')
    try {
      const lista = await api('/encaminhamentos')
      // Encaminhamentos deste cidadão visíveis para o profissional logado
      setEncaminhamentos(
        lista.filter((e) => onlyDigits(e.cpf || '') === onlyDigits(p.cpf || ''))
      )
    } catch {
      setEncaminhamentos([])
    }
  }

  function voltarBusca() {
    setPaciente(null)
    setEditando(false)
    setGuia(null)
    setEncaminhamentos([])
  }

  function iniciarEdicao() {
    setForm({
      telefone: paciente.telefone || '',
      nomeMae: paciente.nomeMae || '',
      municipioNascimento: paciente.municipioNascimento || '',
      endereco: paciente.endereco || '',
    })
    setEditando(true)
    setMsgEdicao(null)
  }

  async function salvarEdicao(e) {
    e.preventDefault()
    setMsgEdicao(null)
    if (!form.telefone.trim()) {
      setMsgEdicao({ tipo: 'erro', texto: 'Informe o telefone/WhatsApp.' })
      return
    }
    try {
      setSalvando(true)
      // Dados de identificação são reenviados como estão (não editáveis)
      const atualizado = await api(`/pacientes/${paciente._id}`, {
        method: 'PUT',
        body: {
          nome: paciente.nome,
          cpf: paciente.cpf,
          sexo: paciente.sexo,
          dataNascimento: String(paciente.dataNascimento).slice(0, 10),
          telefone: form.telefone,
          nomeMae: form.nomeMae,
          municipioNascimento: form.municipioNascimento,
          endereco: form.endereco,
        },
      })
      setPaciente(atualizado)
      setEditando(false)
      setMsgEdicao({ tipo: 'sucesso', texto: 'Cadastro atualizado com sucesso.' })
      setResultados(null)
    } catch (err) {
      setMsgEdicao({ tipo: 'erro', texto: err.message })
    } finally {
      setSalvando(false)
    }
  }

  async function excluirPaciente() {
    const ok = window.confirm(
      `Excluir definitivamente o cadastro de ${paciente.nome}?\n\n` +
        'Esta ação não pode ser desfeita. Os encaminhamentos já emitidos ' +
        'continuarão existindo com a cópia dos dados da época.'
    )
    if (!ok) return
    try {
      await api(`/pacientes/${paciente._id}`, { method: 'DELETE' })
      voltarBusca()
      setSucessoExclusao(`Cadastro de ${paciente.nome} excluído com sucesso.`)
    } catch (err) {
      setMsgEdicao({ tipo: 'erro', texto: err.message })
    }
  }

  // Guia escolhida: mostra a mesma tela de visualização/impressão da guia
  if (guia) {
    return (
      <Painel
        titulo="Consulta de Cidadão"
        subtitulo="Detalhes do encaminhamento"
      >
        <GuiaEncaminhamento
          encaminhamento={guia}
          regrasClassificacao={regrasClassificacao}
          unidade={unidade}
          usuario={user}
          mensagemSucesso="Detalhes do encaminhamento."
          textoVoltar="Voltar para o cidadão"
          onClose={() => setGuia(null)}
        />
      </Painel>
    )
  }

  // Cidadão selecionado: dados cadastrais + encaminhamentos
  if (paciente) {
    return (
      <Painel
        titulo="Consulta de Cidadão"
        subtitulo="Dados do cidadão e encaminhamentos"
      >
        <div className="card">
          <div className="cabecalho-lista">
            <h3>
              <i className="fa-solid fa-user"></i> {paciente.nome}
            </h3>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn-mini" onClick={iniciarEdicao}>
                <i className="fa-solid fa-pen-to-square"></i>
                <span>{editando ? 'Editando...' : 'Editar cadastro'}</span>
              </button>
              <button className="btn-mini perigo" onClick={excluirPaciente}>
                <i className="fa-solid fa-trash"></i>
                <span>Excluir cadastro</span>
              </button>
              <button className="btn-secundario" onClick={voltarBusca}>
                <i className="fa-solid fa-arrow-left"></i>
                <span>Nova busca</span>
              </button>
            </div>
          </div>

          {msgEdicao && (
            <div className={`msg-${msgEdicao.tipo}`}>
              <i
                className={`fa-solid ${msgEdicao.tipo === 'sucesso' ? 'fa-circle-check' : 'fa-circle-exclamation'}`}
              ></i>
              <span>{msgEdicao.texto}</span>
            </div>
          )}

          {editando ? (
            <form onSubmit={salvarEdicao}>
              <p className="card-sub">
                Somente os dados de contato e endereço podem ser alterados. Para
                corrigir nome, CPF, sexo ou data de nascimento, procure a
                administração.
              </p>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="ed-tel">Telefone/WhatsApp *</label>
                  <input
                    id="ed-tel"
                    type="text"
                    value={form.telefone}
                    onChange={(e) =>
                      setForm({ ...form, telefone: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="ed-mae">Nome da mãe *</label>
                  <input
                    id="ed-mae"
                    type="text"
                    value={form.nomeMae}
                    onChange={(e) =>
                      setForm({ ...form, nomeMae: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="ed-municipio">Município de nascimento *</label>
                  <input
                    id="ed-municipio"
                    type="text"
                    value={form.municipioNascimento}
                    onChange={(e) =>
                      setForm({ ...form, municipioNascimento: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="form-group full">
                  <label htmlFor="ed-endereco">Endereço</label>
                  <input
                    id="ed-endereco"
                    type="text"
                    placeholder="Rua, número, bairro, cidade"
                    value={form.endereco}
                    onChange={(e) =>
                      setForm({ ...form, endereco: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="form-botoes">
                <button
                  type="submit"
                  className="btn-consultar"
                  disabled={salvando}
                >
                  <i className="fa-solid fa-floppy-disk"></i>
                  <span>{salvando ? 'Salvando...' : 'Salvar alterações'}</span>
                </button>
                <button
                  type="button"
                  className="btn-secundario"
                  onClick={() => setEditando(false)}
                >
                  <i className="fa-solid fa-ban"></i>
                  <span>Cancelar</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="guia-resumo-grid">
              <div className="guia-resumo-item">
                <span className="guia-resumo-rotulo">CPF</span>
                <span className="guia-resumo-valor">
                  {cpfFormatado(paciente.cpf)}
                </span>
              </div>
              <div className="guia-resumo-item">
                <span className="guia-resumo-rotulo">Data de nascimento</span>
                <span className="guia-resumo-valor">
                  {formatarData(paciente.dataNascimento)}
                </span>
              </div>
              <div className="guia-resumo-item">
                <span className="guia-resumo-rotulo">Sexo</span>
                <span className="guia-resumo-valor">
                  {paciente.sexo === 'feminino' ? 'Feminino' : 'Masculino'}
                </span>
              </div>
              <div className="guia-resumo-item">
                <span className="guia-resumo-rotulo">Telefone/WhatsApp</span>
                <span className="guia-resumo-valor">
                  {paciente.telefone || '—'}
                </span>
              </div>
              <div className="guia-resumo-item">
                <span className="guia-resumo-rotulo">Nome da mãe</span>
                <span className="guia-resumo-valor">
                  {paciente.nomeMae || '—'}
                </span>
              </div>
              <div className="guia-resumo-item">
                <span className="guia-resumo-rotulo">Município de nascimento</span>
                <span className="guia-resumo-valor">
                  {paciente.municipioNascimento || '—'}
                </span>
              </div>
              <div className="guia-resumo-item">
                <span className="guia-resumo-rotulo">Endereço</span>
                <span className="guia-resumo-valor">
                  {paciente.endereco || '—'}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <h3>
            <i className="fa-solid fa-file-waveform"></i> Encaminhamentos (
            {encaminhamentos.length})
          </h3>
          <p className="card-sub">
            Guias emitidas para este cidadão que você tem acesso, com o status
            atual de cada uma.
          </p>
          <div className="tabela-wrap">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Emissão</th>
                  <th>Especialidade</th>
                  <th>Motivo</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {encaminhamentos.map((e) => (
                  <tr key={e._id}>
                    <td>{formatarData(e.createdAt)}</td>
                    <td>{e.especialidadeNome || e.especialidade?.nome || '—'}</td>
                    <td>{e.motivo || '—'}</td>
                    <td>
                      <span
                        className={`badge-papel ${e.status === 'cancelado' ? 'pendente' : 'ok'}`}
                      >
                        {rotulosStatus[e.status] || e.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-mini"
                        onClick={() => setGuia(e)}
                      >
                        <i className="fa-solid fa-eye"></i>
                        <span>Ver detalhes</span>
                      </button>
                    </td>
                  </tr>
                ))}
                {encaminhamentos.length === 0 && (
                  <tr>
                    <td colSpan={5}>
                      Nenhum encaminhamento encontrado para este paciente.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Painel>
    )
  }

  // Tela inicial: busca por CPF ou nome
  return (
    <Painel
      titulo="Consulta de Cidadão"
      subtitulo="Busca e visualização de dados de cidadãos"
    >
      <div className="card">
        <h3>
          <i className="fa-solid fa-magnifying-glass"></i> Buscar Cidadão
        </h3>
        <p className="card-sub">
          Busque pelo CPF completo ou por parte do nome do paciente.
        </p>

        {erro && (
          <div className="msg-erro">
            <i className="fa-solid fa-circle-exclamation"></i>
            <span>{erro}</span>
          </div>
        )}
        {sucessoExclusao && (
          <div className="msg-sucesso">
            <i className="fa-solid fa-circle-check"></i>
            <span>{sucessoExclusao}</span>
          </div>
        )}

        <form onSubmit={buscar} className="form-grid">
          <div className="form-group full">
            <label htmlFor="busca-cidadão">CPF ou nome</label>
            <div className="input-box">
              <i className="fa-solid fa-id-card input-icon"></i>
              <input
                id="busca-cidadão"
                type="text"
                placeholder="000.000.000-00 ou nome do cidadão"
                value={termo}
                onChange={(e) => setTermo(e.target.value)}
              />
            </div>
          </div>
          <div className="form-botoes">
            <button type="submit" className="btn-consultar" disabled={buscando}>
              <i
                className={`fa-solid ${buscando ? 'fa-spinner fa-spin' : 'fa-magnifying-glass'}`}
              ></i>
              <span>{buscando ? 'Buscando...' : 'Buscar'}</span>
            </button>
          </div>
        </form>

        {resultados && (
          <div className="tabela-wrap">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Data de nascimento</th>
                  <th>CPF</th>
                </tr>
              </thead>
              <tbody>
                {resultados.map((p) => (
                  <tr
                    key={p._id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => abrirPaciente(p)}
                  >
                    <td>{p.nome}</td>
                    <td>{formatarData(p.dataNascimento)}</td>
                    <td>{cpfFormatado(p.cpf)}</td>
                  </tr>
                ))}
                {resultados.length === 0 && (
                  <tr>
                    <td colSpan={3}>
                      Nenhum cidadão encontrado com esse critério.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            {resultados.length > 0 && (
              <p className="card-sub" style={{ marginTop: 8 }}>
                Clique em um cidadão para ver os dados e os encaminhamentos.
              </p>
            )}
          </div>
        )}
      </div>
    </Painel>
  )
}

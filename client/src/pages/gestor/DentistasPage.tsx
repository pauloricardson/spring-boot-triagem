import { useEffect, useState } from 'react'
import { Painel } from '../../components/Layout'
import { api } from '../../services/api'
import { maskCPF, isValidCPF, cpfFormatado } from '../../utils/cpf'
import { navCadastro } from './nav'

const formVazio = {
  nome: '',
  cpf: '',
  dataNascimento: '',
  cro: '',
  croUf: '',
  especialidade: '',
  unidadeSaude: '',
  endereco: '',
  funcao: '',
  instituicao: '',
  email: '',
}

// Unidades da Federação — o CRO é emitido pelo conselho regional (UF)
const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
]

// Separa um CRO armazenado ("12345-CE") em número e UF
function separarCro(cro) {
  const valor = (cro || '').trim()
  const [numero, uf] = valor.split('-')
  return { numero: (numero || '').replace(/\D/g, ''), uf: uf || '' }
}

export default function DentistasPage() {
  const [dentistas, setDentistas] = useState([])
  const [form, setForm] = useState(formVazio)
  const [mostrandoForm, setMostrandoForm] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [carregando, setCarregando] = useState(false)

  // Unidades de saúde cadastradas (para vincular o profissional)
  const [unidades, setUnidades] = useState([])
  const [comboAberto, setComboAberto] = useState(false)
  const [comboEdicaoAberto, setComboEdicaoAberto] = useState(false)

  // Cadastro rápido de unidade (popup, sem sair da tela)
  const [modalUnidade, setModalUnidade] = useState(false)
  const [formUnidade, setFormUnidade] = useState({
    cnes: '',
    apelido: '',
    nome: '',
    endereco: '',
  })
  const [cnesVerificado, setCnesVerificado] = useState(null) // null | 'ok' | { duplicado }
  const [erroUnidade, setErroUnidade] = useState('')
  const [salvandoUnidade, setSalvandoUnidade] = useState(false)

  // Popup de gestão do profissional (ver/editar, inativar, redefinir, excluir)
  const [dentistaAberto, setDentistaAberto] = useState(null)
  const [editando, setEditando] = useState(false)
  const [formEdicao, setFormEdicao] = useState<any>({})
  const [msgModal, setMsgModal] = useState(null)
  const [salvandoModal, setSalvandoModal] = useState(false)

  async function carregarDentistas() {
    try {
      setDentistas(await api('/dentistas'))
    } catch {
      setErro('Não foi possível carregar a lista de dentistas.')
    }
  }

  useEffect(() => {
    carregarDentistas()
    carregarUnidades()
  }, [])

  async function carregarUnidades() {
    try {
      const lista = await api('/unidades')
      setUnidades(lista.filter((u) => u.ativo))
    } catch {
      // sem unidades cadastradas, o gestor pode cadastrar pelo popup
    }
  }

  const unidadesFiltradas = unidades.filter((u) =>
    u.apelido.toLowerCase().includes((form.unidadeSaude || '').toLowerCase())
  )

  const unidadesEdicaoFiltradas = unidades.filter((u) =>
    u.apelido.toLowerCase().includes((formEdicao.unidadeSaude || '').toLowerCase())
  )

  async function verificarCnes(cnes) {
    const limpo = String(cnes || '').replace(/\D/g, '')
    if (!limpo) {
      setCnesVerificado(null)
      return
    }
    try {
      const data = await api(`/unidades/verificar-cnes/${limpo}`)
      setCnesVerificado(data.existe ? data.unidade : 'ok')
    } catch {
      setCnesVerificado(null)
    }
  }

  function abrirModalUnidade(apelidoInicial?: string) {
    setFormUnidade({
      cnes: '',
      apelido: apelidoInicial || form.unidadeSaude || '',
      nome: '',
      endereco: '',
    })
    setCnesVerificado(null)
    setErroUnidade('')
    setComboAberto(false)
    setModalUnidade(true)
  }

  async function handleCadastrarUnidade(e) {
    e.preventDefault()
    setErroUnidade('')

    if (!formUnidade.cnes.trim()) {
      setErroUnidade('Informe o número do CNES da unidade.')
      return
    }
    if (!formUnidade.apelido.trim() || !formUnidade.nome.trim() || !formUnidade.endereco.trim()) {
      setErroUnidade('Informe CNES, apelido, nome e endereço da unidade.')
      return
    }
    if (cnesVerificado && cnesVerificado !== 'ok') {
      setErroUnidade('Este CNES já está cadastrado.')
      return
    }

    try {
      setSalvandoUnidade(true)
      const nova = await api('/unidades', { method: 'POST', body: formUnidade })
      setUnidades((lista) => [...lista, nova])
      setModalUnidade(false)
      atualizarCampo('unidadeSaude', nova.apelido)
      setSucesso(`Unidade "${nova.apelido}" cadastrada e vinculada ao formulário.`)
    } catch (err) {
      setErroUnidade(err.message)
    } finally {
      setSalvandoUnidade(false)
    }
  }

  function abrirForm() {
    setMostrandoForm(true)
    setErro('')
    setSucesso('')
  }

  function fecharForm() {
    setMostrandoForm(false)
    setForm(formVazio)
    setErro('')
    setSucesso('')
  }

  function atualizarCampo(campo, valor) {
    setForm((atual) => ({ ...atual, [campo]: valor }))
    setErro('')
  }

  async function handleCadastrar(e) {
    e.preventDefault()
    setErro('')
    setSucesso('')

    if (!form.nome.trim()) {
      setErro('Informe o nome completo.')
      return
    }
    if (!isValidCPF(form.cpf)) {
      setErro('CPF inválido. Verifique os dígitos digitados.')
      return
    }
    if (!form.cro.trim()) {
      setErro('Informe o número do CRO do profissional.')
      return
    }
    if (!form.croUf) {
      setErro('Informe a UF do CRO do profissional.')
      return
    }
    if (!form.unidadeSaude.trim()) {
      setErro('Informe a unidade de saúde do profissional.')
      return
    }

    try {
      setCarregando(true)
      await api('/dentistas', {
        method: 'POST',
        body: { ...form, cro: `${form.cro}-${form.croUf}` },
      })
      setSucesso(
        `Dentista/profissional cadastrado com sucesso! O primeiro acesso é feito com o CPF ${cpfFormatado(
          form.cpf
        )} e a senha padrão 12345 — a troca de senha será exigida no primeiro login.`
      )
      setForm(formVazio)
      setMostrandoForm(false)
      carregarDentistas()
    } catch (err) {
      setErro(err.message)
    } finally {
      setCarregando(false)
    }
  }

  function abrirDentista(d) {
    setDentistaAberto(d)
    setEditando(false)
    setMsgModal(null)
  }

  function iniciarEdicao() {
    const d = dentistaAberto
    const croPartes = separarCro(d.cro)
    setFormEdicao({
      nome: d.nome || '',
      cro: croPartes.numero,
      croUf: croPartes.uf,
      especialidade: d.especialidade || '',
      unidadeSaude: d.unidadeSaude || '',
      dataNascimento: d.dataNascimento ? d.dataNascimento.slice(0, 10) : '',
      funcao: d.funcao || '',
      endereco: d.endereco || '',
      instituicao: d.instituicao || '',
      email: d.email || '',
    })
    setEditando(true)
    setMsgModal(null)
  }

  async function handleSalvarEdicao(e) {
    e.preventDefault()
    setMsgModal(null)
    if (!formEdicao.nome.trim()) {
      setMsgModal({ tipo: 'erro', texto: 'Informe o nome completo.' })
      return
    }
    try {
      setSalvandoModal(true)
      const atualizado = await api(`/dentistas/${dentistaAberto._id}`, {
        method: 'PATCH',
        body: { ...formEdicao, cro: formEdicao.cro ? `${formEdicao.cro}-${formEdicao.croUf || ''}` : formEdicao.cro },
      })
      setDentistaAberto(atualizado)
      setDentistas((lista) =>
        lista.map((d) => (d._id === atualizado._id ? atualizado : d))
      )
      setEditando(false)
      setMsgModal({ tipo: 'sucesso', texto: 'Dados atualizados com sucesso.' })
    } catch (err) {
      setMsgModal({ tipo: 'erro', texto: err.message })
    } finally {
      setSalvandoModal(false)
    }
  }

  async function handleAlternarAtivo() {
    const acao = dentistaAberto.ativo ? 'inativar' : 'ativar'
    if (!window.confirm(`Deseja realmente ${acao} ${dentistaAberto.nome}?`)) return
    setMsgModal(null)
    try {
      const atualizado = await api(`/dentistas/${dentistaAberto._id}/ativo`, {
        method: 'PATCH',
      })
      setDentistaAberto(atualizado)
      setDentistas((lista) =>
        lista.map((d) => (d._id === atualizado._id ? atualizado : d))
      )
      setMsgModal({
        tipo: 'sucesso',
        texto: atualizado.ativo
          ? 'Profissional ativado.'
          : 'Profissional inativado — ele não consegue mais entrar no sistema.',
      })
    } catch (err) {
      setMsgModal({ tipo: 'erro', texto: err.message })
    }
  }

  async function handleRedefinirSenha() {
    if (
      !window.confirm(
        `Redefinir a senha de ${dentistaAberto.nome} para o padrão 12345?\n\nA troca de senha será exigida no próximo login dele.`
      )
    )
      return
    setMsgModal(null)
    try {
      const data = await api(`/dentistas/${dentistaAberto._id}/redefinir-senha`, {
        method: 'PATCH',
      })
      setMsgModal({ tipo: 'sucesso', texto: data.mensagem })
    } catch (err) {
      setMsgModal({ tipo: 'erro', texto: err.message })
    }
  }

  async function handleExcluir() {
    if (
      !window.confirm(
        `Excluir ${dentistaAberto.nome} definitivamente?\n\nOs encaminhamentos emitidos por ele permanecem no sistema. Esta ação não pode ser desfeita.`
      )
    )
      return
    setMsgModal(null)
    try {
      await api(`/dentistas/${dentistaAberto._id}`, { method: 'DELETE' })
      setDentistas((lista) => lista.filter((d) => d._id !== dentistaAberto._id))
      setDentistaAberto(null)
      setSucesso('Profissional excluído com sucesso.')
    } catch (err) {
      setMsgModal({ tipo: 'erro', texto: err.message })
    }
  }

  function campoEdicao(campo, valor) {
    setFormEdicao((atual) => ({ ...atual, [campo]: valor }))
  }

  return (
    <Painel
      titulo="Dentistas/Profissionais"
      subtitulo="Cadastre os dentistas e especialistas que atuam na rede municipal de saúde"
      nav={navCadastro}
    >
      <div className="card">
        <div className="cabecalho-lista">
          <div>
            <h3>
              <i className="fa-solid fa-user-doctor"></i> Profissionais
              cadastrados
            </h3>
            <p className="card-sub">
              {dentistas.length} dentista(s)/profissional(is) cadastrado(s).
            </p>
          </div>
          {mostrandoForm ? (
            <button className="btn-secundario" onClick={fecharForm}>
              <i className="fa-solid fa-xmark"></i>
              <span>Fechar cadastro</span>
            </button>
          ) : (
            <button className="btn-consultar" onClick={abrirForm}>
              <i className="fa-solid fa-user-plus"></i>
              <span>Cadastrar profissional</span>
            </button>
          )}
        </div>

        {erro && (
          <div className="msg-erro">
            <i className="fa-solid fa-circle-exclamation"></i>
            <span>{erro}</span>
          </div>
        )}
        {sucesso && (
          <div className="msg-sucesso">
            <i className="fa-solid fa-circle-check"></i>
            <span>{sucesso}</span>
          </div>
        )}

        {mostrandoForm && (
          <form onSubmit={handleCadastrar} noValidate>
            <h4 className="form-titulo">
              <i className="fa-solid fa-user-doctor"></i> Novo profissional
            </h4>
            <p className="card-sub">
              A senha padrão <strong>12345</strong> será criada automaticamente
              e a troca será obrigatória no primeiro acesso.
            </p>

            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="nomeDentista">Nome completo *</label>
                <div className="input-box">
                  <i className="fa-solid fa-user input-icon"></i>
                  <input
                    type="text"
                    id="nomeDentista"
                    placeholder="Nome do profissional"
                    value={form.nome}
                    onChange={(e) => atualizarCampo('nome', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="cpfDentista">CPF *</label>
                <div className="input-box">
                  <i className="fa-solid fa-id-card input-icon"></i>
                  <input
                    type="text"
                    id="cpfDentista"
                    placeholder="000.000.000-00"
                    maxLength={14}
                    value={form.cpf}
                    onChange={(e) =>
                      atualizarCampo('cpf', maskCPF(e.target.value))
                    }
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="croDentista">CRO *</label>
                <div style={{ display: 'flex', gap: 10 }}>
                  <div className="input-box" style={{ flex: 1 }}>
                    <i className="fa-solid fa-certificate input-icon"></i>
                    <input
                      type="text"
                      id="croDentista"
                      inputMode="numeric"
                      placeholder="Ex.: 12345"
                      maxLength={8}
                      value={form.cro}
                      onChange={(e) =>
                        atualizarCampo('cro', e.target.value.replace(/\D/g, ''))
                      }
                      required
                    />
                  </div>
                  <div className="input-box" style={{ width: 120 }}>
                    <i className="fa-solid fa-location-dot input-icon"></i>
                    <select
                      id="croDentistaUf"
                      value={form.croUf}
                      onChange={(e) => atualizarCampo('croUf', e.target.value)}
                      required
                    >
                      <option value="" disabled>
                        UF
                      </option>
                      {UFS.map((uf) => (
                        <option key={uf} value={uf}>
                          {uf}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <p className="form-hint">
                  Número do registro no Conselho Regional de Odontologia e a UF
                  emissora.
                </p>
              </div>

              <div className="form-group">
                <label htmlFor="especialidadeDentista">Especialidade do profissional (opcional)</label>
                <div className="input-box">
                  <i className="fa-solid fa-stethoscope input-icon"></i>
                  <input
                    type="text"
                    id="especialidadeDentista"
                    placeholder="Ex.: Ortodontia"
                    maxLength={120}
                    value={form.especialidade}
                    onChange={(e) => atualizarCampo('especialidade', e.target.value)}
                  />
                </div>
                <p className="form-hint">
                  Digite livremente a especialidade do profissional.
                </p>
              </div>

              <div className="form-group combo-unidade">
                <label htmlFor="unidadeDentista">Unidade de Saúde *</label>
                <div className="input-box">
                  <i className="fa-solid fa-hospital input-icon"></i>
                  <input
                    type="text"
                    id="unidadeDentista"
                    placeholder="Busque a unidade pelo apelido..."
                    autoComplete="off"
                    value={form.unidadeSaude}
                    onChange={(e) => {
                      atualizarCampo('unidadeSaude', e.target.value)
                      setComboAberto(true)
                    }}
                    onFocus={() => setComboAberto(true)}
                    onBlur={() =>
                      setTimeout(() => setComboAberto(false), 150)
                    }
                    required
                  />

                  {comboAberto && (
                    <div className="combo-lista">
                      {unidadesFiltradas.map((u) => (
                        <button
                          type="button"
                          key={u._id}
                          className="combo-item"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            atualizarCampo('unidadeSaude', u.apelido)
                            setComboAberto(false)
                          }}
                        >
                          <i className="fa-solid fa-hospital"></i>
                          <span>{u.apelido}</span>
                        </button>
                      ))}
                      {unidadesFiltradas.length === 0 && (
                        <button
                          type="button"
                          className="combo-item combo-cadastrar"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => abrirModalUnidade()}
                        >
                          <i className="fa-solid fa-plus"></i>
                          <span>
                            Cadastrar unidade
                            {form.unidadeSaude
                              ? ` "${form.unidadeSaude}"`
                              : ''}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <p className="form-hint">
                  Digite para buscar pelo apelido da unidade cadastrada.
                </p>
              </div>

              <div className="form-group">
                <label htmlFor="nascimentoDentista">Data de nascimento</label>
                <div className="input-box">
                  <i className="fa-solid fa-calendar-days input-icon"></i>
                  <input
                    type="date"
                    id="nascimentoDentista"
                    value={form.dataNascimento}
                    onChange={(e) =>
                      atualizarCampo('dataNascimento', e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="funcaoDentista">Função</label>
                <div className="input-box">
                  <i className="fa-solid fa-briefcase input-icon"></i>
                  <input
                    type="text"
                    id="funcaoDentista"
                    placeholder="Ex.: Dentista / Especialista em Endodontia"
                    value={form.funcao}
                    onChange={(e) => atualizarCampo('funcao', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group full">
                <label htmlFor="enderecoDentista">Endereço</label>
                <div className="input-box">
                  <i className="fa-solid fa-location-dot input-icon"></i>
                  <input
                    type="text"
                    id="enderecoDentista"
                    placeholder="Rua, número, bairro, cidade"
                    value={form.endereco}
                    onChange={(e) => atualizarCampo('endereco', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group full">
                <label htmlFor="instituicaoDentista">
                  Instituição / Organização / Secretaria
                </label>
                <div className="input-box">
                  <i className="fa-solid fa-building input-icon"></i>
                  <input
                    type="text"
                    id="instituicaoDentista"
                    placeholder="Ex.: Secretaria Municipal de Saúde"
                    value={form.instituicao}
                    onChange={(e) =>
                      atualizarCampo('instituicao', e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="form-group full">
                <label htmlFor="emailDentista">E-mail (opcional)</label>
                <div className="input-box">
                  <i className="fa-solid fa-envelope input-icon"></i>
                  <input
                    type="email"
                    id="emailDentista"
                    placeholder="profissional@iguatu.ce.gov.br"
                    value={form.email}
                    onChange={(e) => atualizarCampo('email', e.target.value)}
                  />
                </div>
                <p className="form-hint">
                  O próprio profissional pode cadastrar ou alterar o e-mail
                  depois, no perfil dele.
                </p>
              </div>
            </div>

            <div className="form-botoes">
              <button type="submit" className="btn-consultar" disabled={carregando}>
                <i className="fa-solid fa-user-plus"></i>
                <span>
                  {carregando ? 'Cadastrando...' : 'Cadastrar profissional'}
                </span>
              </button>
              <button type="button" className="btn-secundario" onClick={fecharForm}>
                <i className="fa-solid fa-ban"></i>
                <span>Cancelar</span>
              </button>
            </div>
          </form>
        )}

        <div className="tabela-wrap">
          <table className="tabela">
            <thead>
              <tr>
                <th>Nome</th>
                <th>CPF</th>
                <th>Situação</th>
                <th style={{ textAlign: 'center', width: 1, whiteSpace: 'nowrap' }}>
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {dentistas.map((d) => (
                <tr key={d._id} className={d.ativo ? undefined : 'linha-inativa'}>
                  <td>{d.nome}</td>
                  <td>{cpfFormatado(d.cpf)}</td>
                  <td>
                    <span className={`badge-papel ${d.ativo ? 'ok' : 'pendente'}`}>
                      {d.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      className="btn-link"
                      onClick={() => abrirDentista(d)}
                    >
                      <i className="fa-solid fa-pen-to-square"></i>
                      <span>Ver/Editar</span>
                    </button>
                  </td>
                </tr>
              ))}
              {dentistas.length === 0 && (
                <tr>
                  <td colSpan={4}>
                    Nenhum dentista/profissional cadastrado ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Popup de gestão do profissional */}
      <div
        className={`modal-overlay ${dentistaAberto ? 'aberto' : ''}`}
        onClick={(e) => {
          if ((e.target as HTMLElement).classList.contains('modal-overlay')) {
            setDentistaAberto(null)
          }
        }}
      >
        {dentistaAberto && (
          <div className="modal-content">
            <div className="modal-header">
              <h3>
                <i className="fa-solid fa-user-doctor"></i> {dentistaAberto.nome}
              </h3>
              <button
                className="modal-close"
                onClick={() => setDentistaAberto(null)}
              >
                &times;
              </button>
            </div>
            <div className="modal-body">
              {msgModal && (
                <div className={`msg-${msgModal.tipo}`}>
                  <i
                    className={`fa-solid ${msgModal.tipo === 'sucesso' ? 'fa-circle-check' : 'fa-circle-exclamation'}`}
                  ></i>
                  <span>{msgModal.texto}</span>
                </div>
              )}

              {!editando ? (
                <>
                  <div className="dado-item" style={{ marginBottom: 10 }}>
                    <strong>CPF</strong>
                    <span>{cpfFormatado(dentistaAberto.cpf)}</span>
                  </div>
                  <div className="dado-item" style={{ marginBottom: 10 }}>
                    <strong>CRO</strong>
                    <span>{dentistaAberto.cro || '—'}</span>
                  </div>
                  <div className="dado-item" style={{ marginBottom: 10 }}>
                    <strong>Especialidade</strong>
                    <span>{dentistaAberto.especialidade || '—'}</span>
                  </div>
                  <div className="dado-item" style={{ marginBottom: 10 }}>
                    <strong>Unidade de Saúde</strong>
                    <span>{dentistaAberto.unidadeSaude || '—'}</span>
                  </div>
                  <div className="dado-item" style={{ marginBottom: 10 }}>
                    <strong>Função</strong>
                    <span>{dentistaAberto.funcao || '—'}</span>
                  </div>
                  <div className="dado-item" style={{ marginBottom: 10 }}>
                    <strong>E-mail</strong>
                    <span>{dentistaAberto.email || '—'}</span>
                  </div>
                  <div className="dado-item" style={{ marginBottom: 10 }}>
                    <strong>Situação</strong>
                    <span
                      className={`badge-papel ${dentistaAberto.ativo ? 'ok' : 'pendente'}`}
                    >
                      {dentistaAberto.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>

                  <div
                    className="form-botoes"
                    style={{ marginTop: 16, alignItems: 'stretch' }}
                  >
                    <button
                      className="btn-consultar"
                      onClick={iniciarEdicao}
                    >
                      <i className="fa-solid fa-pen"></i>
                      <span>Editar dados</span>
                    </button>
                    <button
                      className="btn-secundario"
                      onClick={handleAlternarAtivo}
                    >
                      <i
                        className={`fa-solid ${dentistaAberto.ativo ? 'fa-user-slash' : 'fa-user-check'}`}
                      ></i>
                      <span>{dentistaAberto.ativo ? 'Inativar' : 'Ativar'}</span>
                    </button>
                    <button
                      className="btn-secundario"
                      onClick={handleRedefinirSenha}
                    >
                      <i className="fa-solid fa-key"></i>
                      <span>Redefinir senha</span>
                    </button>
                    <button
                      className="btn-secundario"
                      style={{ color: '#b91c1c' }}
                      onClick={handleExcluir}
                    >
                      <i className="fa-solid fa-trash"></i>
                      <span>Excluir</span>
                    </button>
                  </div>

                  <button
                    className="btn-login"
                    style={{
                      backgroundColor: 'var(--gov-blue-dark)',
                      width: '100%',
                      marginTop: 12,
                    }}
                    onClick={() => setDentistaAberto(null)}
                  >
                    <i className="fa-solid fa-xmark"></i>
                    <span>Fechar</span>
                  </button>
                </>
              ) : (
                <form onSubmit={handleSalvarEdicao} noValidate>
                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor="edNome">Nome completo *</label>
                      <div className="input-box">
                        <i className="fa-solid fa-user input-icon"></i>
                        <input
                          type="text"
                          id="edNome"
                          value={formEdicao.nome}
                          onChange={(e) => campoEdicao('nome', e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="edCRO">CRO *</label>
                      <div style={{ display: 'flex', gap: 10 }}>
                        <div className="input-box" style={{ flex: 1 }}>
                          <i className="fa-solid fa-certificate input-icon"></i>
                          <input
                            type="text"
                            id="edCRO"
                            inputMode="numeric"
                            placeholder="Ex.: 12345"
                            maxLength={8}
                            value={formEdicao.cro}
                            onChange={(e) =>
                              campoEdicao('cro', e.target.value.replace(/\D/g, ''))
                            }
                            required
                          />
                        </div>
                        <div className="input-box" style={{ width: 120 }}>
                          <i className="fa-solid fa-location-dot input-icon"></i>
                          <select
                            id="edCROUf"
                            value={formEdicao.croUf || ''}
                            onChange={(e) => campoEdicao('croUf', e.target.value)}
                            required
                          >
                            <option value="" disabled>
                              UF
                            </option>
                            {UFS.map((uf) => (
                              <option key={uf} value={uf}>
                                {uf}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="edEspecialidade">Especialidade do profissional (opcional)</label>
                      <div className="input-box">
                        <i className="fa-solid fa-stethoscope input-icon"></i>
                        <input
                          type="text"
                          id="edEspecialidade"
                          placeholder="Ex.: Ortodontia"
                          maxLength={120}
                          value={formEdicao.especialidade || ''}
                          onChange={(e) => campoEdicao('especialidade', e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="form-group combo-unidade">
                      <label htmlFor="edUnidade">Unidade de Saúde *</label>
                      <div className="input-box">
                        <i className="fa-solid fa-hospital input-icon"></i>
                        <input
                          type="text"
                          id="edUnidade"
                          placeholder="Busque a unidade pelo apelido..."
                          autoComplete="off"
                          value={formEdicao.unidadeSaude}
                          onChange={(e) => {
                            campoEdicao('unidadeSaude', e.target.value)
                            setComboEdicaoAberto(true)
                          }}
                          onFocus={() => setComboEdicaoAberto(true)}
                          onBlur={() =>
                            setTimeout(() => setComboEdicaoAberto(false), 150)
                          }
                          required
                        />

                        {comboEdicaoAberto && (
                          <div className="combo-lista">
                            {unidadesEdicaoFiltradas.map((u) => (
                              <button
                                type="button"
                                key={u._id}
                                className="combo-item"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                  campoEdicao('unidadeSaude', u.apelido)
                                  setComboEdicaoAberto(false)
                                }}
                              >
                                <i className="fa-solid fa-hospital"></i>
                                <span>{u.apelido}</span>
                              </button>
                            ))}
                            {unidadesEdicaoFiltradas.length === 0 && (
                              <button
                                type="button"
                                className="combo-item combo-cadastrar"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                  setComboEdicaoAberto(false)
                                  abrirModalUnidade(formEdicao.unidadeSaude)
                                }}
                              >
                                <i className="fa-solid fa-plus"></i>
                                <span>Cadastrar unidade</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="edNascimento">Data de nascimento</label>
                      <div className="input-box">
                        <i className="fa-solid fa-calendar-days input-icon"></i>
                        <input
                          type="date"
                          id="edNascimento"
                          value={formEdicao.dataNascimento}
                          onChange={(e) =>
                            campoEdicao('dataNascimento', e.target.value)
                          }
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="edFuncao">Função</label>
                      <div className="input-box">
                        <i className="fa-solid fa-briefcase input-icon"></i>
                        <input
                          type="text"
                          id="edFuncao"
                          value={formEdicao.funcao}
                          onChange={(e) => campoEdicao('funcao', e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="edEmail">E-mail</label>
                      <div className="input-box">
                        <i className="fa-solid fa-envelope input-icon"></i>
                        <input
                          type="email"
                          id="edEmail"
                          value={formEdicao.email}
                          onChange={(e) => campoEdicao('email', e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="form-group full">
                      <label htmlFor="edEndereco">Endereço</label>
                      <div className="input-box">
                        <i className="fa-solid fa-location-dot input-icon"></i>
                        <input
                          type="text"
                          id="edEndereco"
                          value={formEdicao.endereco}
                          onChange={(e) =>
                            campoEdicao('endereco', e.target.value)
                          }
                        />
                      </div>
                    </div>

                    <div className="form-group full">
                      <label htmlFor="edInstituicao">
                        Instituição / Organização / Secretaria
                      </label>
                      <div className="input-box">
                        <i className="fa-solid fa-building input-icon"></i>
                        <input
                          type="text"
                          id="edInstituicao"
                          value={formEdicao.instituicao}
                          onChange={(e) =>
                            campoEdicao('instituicao', e.target.value)
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div className="form-botoes">
                    <button
                      type="submit"
                      className="btn-consultar"
                      disabled={salvandoModal}
                    >
                      <i className="fa-solid fa-floppy-disk"></i>
                      <span>{salvandoModal ? 'Salvando...' : 'Salvar'}</span>
                    </button>
                    <button
                      type="button"
                      className="btn-secundario"
                      onClick={() => setEditando(false)}
                    >
                      <i className="fa-solid fa-arrow-left"></i>
                      <span>Voltar</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
      {/* Cadastro rápido de unidade de saúde, sem sair da tela */}
      <div
        className={`modal-overlay ${modalUnidade ? 'aberto' : ''}`}
        onClick={(e) => {
          if ((e.target as HTMLElement).classList.contains('modal-overlay')) {
            setModalUnidade(false)
          }
        }}
      >
        {modalUnidade && (
          <div className="modal-content">
            <div className="modal-header">
              <h3>
                <i className="fa-solid fa-hospital"></i> Cadastrar unidade de
                saúde
              </h3>
              <button
                className="modal-close"
                onClick={() => setModalUnidade(false)}
              >
                &times;
              </button>
            </div>
            <div className="modal-body">
              {erroUnidade && (
                <div className="msg-erro">
                  <i className="fa-solid fa-circle-exclamation"></i>
                  <span>{erroUnidade}</span>
                </div>
              )}

              <form onSubmit={handleCadastrarUnidade} noValidate>
                <div className="form-group">
                  <label htmlFor="cnesRapido">Número do CNES *</label>
                  <div className="input-box">
                    <i className="fa-solid fa-hashtag input-icon"></i>
                    <input
                      type="text"
                      id="cnesRapido"
                      placeholder="Ex.: 2314567"
                      autoComplete="off"
                      value={formUnidade.cnes}
                      onChange={(e) => {
                        setFormUnidade((atual) => ({
                          ...atual,
                          cnes: e.target.value,
                        }))
                        setCnesVerificado(null)
                        setErroUnidade('')
                      }}
                      onBlur={(e) => verificarCnes(e.target.value)}
                      required
                    />
                  </div>
                  {cnesVerificado === 'ok' && (
                    <p className="form-hint" style={{ color: '#15803d' }}>
                      <i className="fa-solid fa-circle-check"></i> CNES
                      disponível — nenhuma unidade cadastrada com este número.
                    </p>
                  )}
                  {cnesVerificado && cnesVerificado !== 'ok' && (
                    <p className="form-hint" style={{ color: '#b91c1c' }}>
                      <i className="fa-solid fa-circle-exclamation"></i> Este
                      CNES já pertence à unidade{' '}
                      <strong>{cnesVerificado.apelido}</strong>.
                      {cnesVerificado.ativo === false && (
                        <>
                          {' '}
                          Ela está <strong>inativada</strong>, por isso não
                          aparece nas buscas — reative-a em Cadastro → Unidades
                          de Saúde para poder usá-la.
                        </>
                      )}
                    </p>
                  )}
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="apelidoRapido">Apelido *</label>
                    <div className="input-box">
                      <i className="fa-solid fa-tag input-icon"></i>
                      <input
                        type="text"
                        id="apelidoRapido"
                        value={formUnidade.apelido}
                        onChange={(e) =>
                          setFormUnidade((atual) => ({
                            ...atual,
                            apelido: e.target.value,
                          }))
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="nomeRapido">Nome da unidade *</label>
                    <div className="input-box">
                      <i className="fa-solid fa-hospital input-icon"></i>
                      <input
                        type="text"
                        id="nomeRapido"
                        value={formUnidade.nome}
                        onChange={(e) =>
                          setFormUnidade((atual) => ({
                            ...atual,
                            nome: e.target.value,
                          }))
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group full">
                    <label htmlFor="enderecoRapido">Endereço *</label>
                    <div className="input-box">
                      <i className="fa-solid fa-location-dot input-icon"></i>
                      <input
                        type="text"
                        id="enderecoRapido"
                        value={formUnidade.endereco}
                        onChange={(e) =>
                          setFormUnidade((atual) => ({
                            ...atual,
                            endereco: e.target.value,
                          }))
                        }
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="form-botoes">
                  <button
                    type="submit"
                    className="btn-consultar"
                    disabled={salvandoUnidade}
                  >
                    <i className="fa-solid fa-hospital"></i>
                    <span>
                      {salvandoUnidade ? 'Cadastrando...' : 'Cadastrar unidade'}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn-secundario"
                    onClick={() => setModalUnidade(false)}
                  >
                    <i className="fa-solid fa-ban"></i>
                    <span>Cancelar</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Painel>
  )
}

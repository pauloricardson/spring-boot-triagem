import { useEffect, useState } from 'react'
import { Painel } from '../../components/Layout'
import { api } from '../../services/api'
import { navCadastro } from './nav'

const formVazio = {
  cnes: '',
  apelido: '',
  nome: '',
  endereco: '',
}

export default function UnidadesPage() {
  const [unidades, setUnidades] = useState([])
  const [form, setForm] = useState(formVazio)
  const [mostrandoForm, setMostrandoForm] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [carregando, setCarregando] = useState(false)

  // Popup de gestão da unidade (ver/editar, inativar, excluir)
  const [unidadeAberta, setUnidadeAberta] = useState(null)
  const [editando, setEditando] = useState(false)
  const [formEdicao, setFormEdicao] = useState<any>({})
  const [msgModal, setMsgModal] = useState(null)
  const [salvandoModal, setSalvandoModal] = useState(false)
  const [inativando, setInativando] = useState(false)
  const [motivo, setMotivo] = useState('')

  async function carregarUnidades() {
    try {
      setUnidades(await api('/unidades'))
    } catch {
      setErro('Não foi possível carregar a lista de unidades.')
    }
  }

  useEffect(() => {
    carregarUnidades()
  }, [])

  function atualizarCampo(campo, valor) {
    setForm((atual) => ({ ...atual, [campo]: valor }))
    setErro('')
  }

  async function handleCadastrar(e) {
    e.preventDefault()
    setErro('')
    setSucesso('')

    if (!form.cnes.trim()) {
      setErro('Informe o número do CNES da unidade.')
      return
    }
    if (!form.apelido.trim() || !form.nome.trim() || !form.endereco.trim()) {
      setErro('Informe apelido, nome e endereço da unidade.')
      return
    }

    try {
      setCarregando(true)
      await api('/unidades', { method: 'POST', body: form })
      setSucesso('Unidade de saúde cadastrada com sucesso!')
      setForm(formVazio)
      setMostrandoForm(false)
      carregarUnidades()
    } catch (err) {
      setErro(err.message)
    } finally {
      setCarregando(false)
    }
  }

  function abrirUnidade(u) {
    setUnidadeAberta(u)
    setEditando(false)
    setInativando(false)
    setMotivo('')
    setMsgModal(null)
  }

  function iniciarEdicao() {
    const u = unidadeAberta
    setFormEdicao({
      cnes: u.cnes || '',
      apelido: u.apelido || '',
      nome: u.nome || '',
      endereco: u.endereco || '',
    })
    setEditando(true)
    setMsgModal(null)
  }

  async function handleSalvarEdicao(e) {
    e.preventDefault()
    setMsgModal(null)
    try {
      setSalvandoModal(true)
      const atualizada = await api(`/unidades/${unidadeAberta._id}`, {
        method: 'PATCH',
        body: formEdicao,
      })
      setUnidadeAberta(atualizada)
      setUnidades((lista) =>
        lista.map((u) => (u._id === atualizada._id ? atualizada : u))
      )
      setEditando(false)
      setMsgModal({ tipo: 'sucesso', texto: 'Dados atualizados com sucesso.' })
    } catch (err) {
      setMsgModal({ tipo: 'erro', texto: err.message })
    } finally {
      setSalvandoModal(false)
    }
  }

  async function handleInativar(e) {
    e.preventDefault()
    setMsgModal(null)

    if (!motivo.trim()) {
      setMsgModal({ tipo: 'erro', texto: 'Informe o motivo da inativação.' })
      return
    }

    try {
      setSalvandoModal(true)
      const atualizada = await api(`/unidades/${unidadeAberta._id}/ativo`, {
        method: 'PATCH',
        body: { motivo },
      })
      setUnidadeAberta(atualizada)
      setUnidades((lista) =>
        lista.map((u) => (u._id === atualizada._id ? atualizada : u))
      )
      setInativando(false)
      setMotivo('')
      setMsgModal({
        tipo: 'sucesso',
        texto: 'Unidade inativada — o motivo ficou registrado na situação dela.',
      })
    } catch (err) {
      setMsgModal({ tipo: 'erro', texto: err.message })
    } finally {
      setSalvandoModal(false)
    }
  }

  async function handleAtivar() {
    setMsgModal(null)
    try {
      const atualizada = await api(`/unidades/${unidadeAberta._id}/ativo`, {
        method: 'PATCH',
      })
      setUnidadeAberta(atualizada)
      setUnidades((lista) =>
        lista.map((u) => (u._id === atualizada._id ? atualizada : u))
      )
      setMsgModal({ tipo: 'sucesso', texto: 'Unidade ativada.' })
    } catch (err) {
      setMsgModal({ tipo: 'erro', texto: err.message })
    }
  }

  async function handleExcluir() {
    if (
      !window.confirm(
        `Excluir a unidade ${unidadeAberta.apelido} definitivamente?\n\nEsta ação não pode ser desfeita.`
      )
    )
      return
    setMsgModal(null)
    try {
      await api(`/unidades/${unidadeAberta._id}`, { method: 'DELETE' })
      setUnidades((lista) => lista.filter((u) => u._id !== unidadeAberta._id))
      setUnidadeAberta(null)
      setSucesso('Unidade excluída com sucesso.')
    } catch (err) {
      setMsgModal({ tipo: 'erro', texto: err.message })
    }
  }

  function campoEdicao(campo, valor) {
    setFormEdicao((atual) => ({ ...atual, [campo]: valor }))
  }

  return (
    <Painel
      titulo="Unidades de Saúde"
      subtitulo="Cadastre as UBS e unidades da rede municipal identificadas pelo CNES"
      nav={navCadastro}
    >
      <div className="card">
        <div className="cabecalho-lista">
          <div>
            <h3>
              <i className="fa-solid fa-hospital"></i> Unidades cadastradas
            </h3>
            <p className="card-sub">
              {unidades.length} unidade(s) cadastrada(s).
            </p>
          </div>
          {mostrandoForm ? (
            <button
              className="btn-secundario"
              onClick={() => {
                setMostrandoForm(false)
                setForm(formVazio)
                setErro('')
              }}
            >
              <i className="fa-solid fa-xmark"></i>
              <span>Fechar cadastro</span>
            </button>
          ) : (
            <button className="btn-consultar" onClick={() => setMostrandoForm(true)}>
              <i className="fa-solid fa-hospital"></i>
              <span>Cadastrar unidade</span>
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
              <i className="fa-solid fa-hospital"></i> Nova unidade de saúde
            </h4>

            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="cnesUnidade">Número do CNES *</label>
                <div className="input-box">
                  <i className="fa-solid fa-hashtag input-icon"></i>
                  <input
                    type="text"
                    id="cnesUnidade"
                    placeholder="Ex.: 2314567"
                    value={form.cnes}
                    onChange={(e) => atualizarCampo('cnes', e.target.value)}
                    required
                  />
                </div>
                <p className="form-hint">
                  Cadastro Nacional de Estabelecimentos de Saúde — identifica a
                  unidade de forma única.
                </p>
              </div>

              <div className="form-group">
                <label htmlFor="apelidoUnidade">Apelido *</label>
                <div className="input-box">
                  <i className="fa-solid fa-tag input-icon"></i>
                  <input
                    type="text"
                    id="apelidoUnidade"
                    placeholder="Ex.: UBS Central"
                    value={form.apelido}
                    onChange={(e) => atualizarCampo('apelido', e.target.value)}
                    required
                  />
                </div>
                <p className="form-hint">
                  Nome curto pelo qual a unidade é conhecida no dia a dia.
                </p>
              </div>

              <div className="form-group full">
                <label htmlFor="nomeUnidade">Nome da unidade *</label>
                <div className="input-box">
                  <i className="fa-solid fa-hospital input-icon"></i>
                  <input
                    type="text"
                    id="nomeUnidade"
                    placeholder="Nome oficial completo da unidade"
                    value={form.nome}
                    onChange={(e) => atualizarCampo('nome', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group full">
                <label htmlFor="enderecoUnidade">Endereço *</label>
                <div className="input-box">
                  <i className="fa-solid fa-location-dot input-icon"></i>
                  <input
                    type="text"
                    id="enderecoUnidade"
                    placeholder="Rua, número, bairro, cidade"
                    value={form.endereco}
                    onChange={(e) => atualizarCampo('endereco', e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="form-botoes">
              <button type="submit" className="btn-consultar" disabled={carregando}>
                <i className="fa-solid fa-hospital"></i>
                <span>{carregando ? 'Cadastrando...' : 'Cadastrar unidade'}</span>
              </button>
              <button
                type="button"
                className="btn-secundario"
                onClick={() => {
                  setMostrandoForm(false)
                  setForm(formVazio)
                }}
              >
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
                <th>Apelido</th>
                <th>CNES</th>
                <th>Situação</th>
                <th style={{ textAlign: 'center', width: 1, whiteSpace: 'nowrap' }}>
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {unidades.map((u) => (
                <tr key={u._id} className={u.ativo ? undefined : 'linha-inativa'}>
                  <td>{u.apelido}</td>
                  <td>{u.cnes}</td>
                  <td>
                    {u.ativo ? (
                      <span className="badge-papel ok">Ativo</span>
                    ) : (
                      <span
                        className="badge-papel pendente"
                        title={u.motivoInativo ? `Motivo: ${u.motivoInativo}` : undefined}
                        style={{ cursor: 'help' }}
                      >
                        Inativo
                      </span>
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button className="btn-link" onClick={() => abrirUnidade(u)}>
                      <i className="fa-solid fa-pen-to-square"></i>
                      <span>Ver/Editar</span>
                    </button>
                  </td>
                </tr>
              ))}
              {unidades.length === 0 && (
                <tr>
                  <td colSpan={4}>Nenhuma unidade de saúde cadastrada ainda.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Popup de gestão da unidade */}
      <div
        className={`modal-overlay ${unidadeAberta ? 'aberto' : ''}`}
        onClick={(e) => {
          if ((e.target as HTMLElement).classList.contains('modal-overlay')) {
            setUnidadeAberta(null)
          }
        }}
      >
        {unidadeAberta && (
          <div className="modal-content">
            <div className="modal-header">
              <h3>
                <i className="fa-solid fa-hospital"></i> {unidadeAberta.apelido}
              </h3>
              <button className="modal-close" onClick={() => setUnidadeAberta(null)}>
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

              {!editando && !inativando ? (
                <>
                  <div className="dado-item" style={{ marginBottom: 10 }}>
                    <strong>CNES</strong>
                    <span>{unidadeAberta.cnes}</span>
                  </div>
                  <div className="dado-item" style={{ marginBottom: 10 }}>
                    <strong>Nome da unidade</strong>
                    <span>{unidadeAberta.nome}</span>
                  </div>
                  <div className="dado-item" style={{ marginBottom: 10 }}>
                    <strong>Endereço</strong>
                    <span>{unidadeAberta.endereco}</span>
                  </div>
                  <div className="dado-item" style={{ marginBottom: 10 }}>
                    <strong>Situação</strong>{' '}
                    {unidadeAberta.ativo ? (
                      <span className="badge-papel ok">Ativo</span>
                    ) : (
                      <span
                        className="badge-papel pendente"
                        title={
                          unidadeAberta.motivoInativo
                            ? `Motivo: ${unidadeAberta.motivoInativo}`
                            : undefined
                        }
                        style={{ cursor: 'help' }}
                      >
                        Inativo
                      </span>
                    )}
                  </div>

                  <div
                    className="form-botoes"
                    style={{ marginTop: 16, alignItems: 'stretch' }}
                  >
                    <button className="btn-consultar" onClick={iniciarEdicao}>
                      <i className="fa-solid fa-pen"></i>
                      <span>Editar dados</span>
                    </button>
                    {unidadeAberta.ativo ? (
                      <button
                        className="btn-secundario"
                        onClick={() => {
                          setInativando(true)
                          setMsgModal(null)
                        }}
                      >
                        <i className="fa-solid fa-ban"></i>
                        <span>Inativar</span>
                      </button>
                    ) : (
                      <button className="btn-secundario" onClick={handleAtivar}>
                        <i className="fa-solid fa-circle-check"></i>
                        <span>Ativar</span>
                      </button>
                    )}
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
                    onClick={() => setUnidadeAberta(null)}
                  >
                    <i className="fa-solid fa-xmark"></i>
                    <span>Fechar</span>
                  </button>
                </>
              ) : inativando ? (
                <form onSubmit={handleInativar} noValidate>
                  <h4 style={{ marginBottom: 6 }}>
                    <i className="fa-solid fa-ban"></i> Inativar unidade
                  </h4>
                  <p className="card-sub" style={{ fontSize: 12.5 }}>
                    Informe o motivo da inativação. Ele ficará registrado e
                    poderá ser consultado ao passar o mouse sobre a situação da
                    unidade na tabela.
                  </p>
                  <div className="form-group">
                    <label htmlFor="motivoInativacao">Motivo *</label>
                    <div className="input-box">
                      <i className="fa-solid fa-comment-dots input-icon"></i>
                      <input
                        type="text"
                        id="motivoInativacao"
                        placeholder="Ex.: Unidade desativada pela Secretaria"
                        value={motivo}
                        onChange={(e) => setMotivo(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-botoes">
                    <button
                      type="submit"
                      className="btn-consultar"
                      disabled={salvandoModal}
                    >
                      <i className="fa-solid fa-ban"></i>
                      <span>
                        {salvandoModal ? 'Inativando...' : 'Confirmar inativação'}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="btn-secundario"
                      onClick={() => {
                        setInativando(false)
                        setMotivo('')
                      }}
                    >
                      <i className="fa-solid fa-arrow-left"></i>
                      <span>Voltar</span>
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleSalvarEdicao} noValidate>
                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor="edCnes">Número do CNES *</label>
                      <div className="input-box">
                        <i className="fa-solid fa-hashtag input-icon"></i>
                        <input
                          type="text"
                          id="edCnes"
                          value={formEdicao.cnes}
                          onChange={(e) => campoEdicao('cnes', e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="edApelido">Apelido *</label>
                      <div className="input-box">
                        <i className="fa-solid fa-tag input-icon"></i>
                        <input
                          type="text"
                          id="edApelido"
                          value={formEdicao.apelido}
                          onChange={(e) => campoEdicao('apelido', e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group full">
                      <label htmlFor="edNome">Nome da unidade *</label>
                      <div className="input-box">
                        <i className="fa-solid fa-hospital input-icon"></i>
                        <input
                          type="text"
                          id="edNome"
                          value={formEdicao.nome}
                          onChange={(e) => campoEdicao('nome', e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group full">
                      <label htmlFor="edEndereco">Endereço *</label>
                      <div className="input-box">
                        <i className="fa-solid fa-location-dot input-icon"></i>
                        <input
                          type="text"
                          id="edEndereco"
                          value={formEdicao.endereco}
                          onChange={(e) => campoEdicao('endereco', e.target.value)}
                          required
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
    </Painel>
  )
}

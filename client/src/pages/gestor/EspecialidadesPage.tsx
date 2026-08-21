import { useEffect, useState } from 'react'
import { Painel } from '../../components/Layout'
import { api } from '../../services/api'
import { navCadastro } from './nav'

const formVazio = {
  nome: '',
  descricao: '',
}

export default function EspecialidadesPage() {
  const [especialidades, setEspecialidades] = useState([])
  const [form, setForm] = useState(formVazio)
  const [mostrandoForm, setMostrandoForm] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function carregarEspecialidades() {
    try {
      setEspecialidades(await api('/especialidades'))
    } catch {
      setErro('Não foi possível carregar a lista de especialidades.')
    }
  }

  useEffect(() => {
    carregarEspecialidades()
  }, [])

  function atualizarCampo(campo, valor) {
    setForm((atual) => ({ ...atual, [campo]: valor }))
    setErro('')
  }

  async function handleCadastrar(e) {
    e.preventDefault()
    setErro('')
    setSucesso('')

    if (!form.nome.trim()) {
      setErro('Informe o nome de exibição da especialidade.')
      return
    }
    if (!form.descricao.trim()) {
      setErro('Informe a descrição da especialidade.')
      return
    }

    try {
      setCarregando(true)
      await api('/especialidades', { method: 'POST', body: form })
      setSucesso('Especialidade cadastrada com sucesso!')
      setForm(formVazio)
      setMostrandoForm(false)
      carregarEspecialidades()
    } catch (err) {
      setErro(err.message)
    } finally {
      setCarregando(false)
    }
  }

  async function handleRemover(esp) {
    if (
      !window.confirm(
        `Remover a especialidade "${esp.nome}"?\n\nEsta ação não pode ser desfeita.`
      )
    )
      return

    try {
      await api(`/especialidades/${esp._id}`, { method: 'DELETE' })
      setEspecialidades((lista) => lista.filter((e) => e._id !== esp._id))
      setSucesso('Especialidade removida com sucesso.')
    } catch (err) {
      setErro(err.message)
    }
  }

  return (
    <Painel
      titulo="Especialidades"
      subtitulo="Cadastre as especialidades odontológicas disponíveis no sistema"
      nav={navCadastro}
    >
      <div className="card">
        <div className="cabecalho-lista">
          <div>
            <h3>
              <i className="fa-solid fa-tooth"></i> Especialidades cadastradas
            </h3>
            <p className="card-sub">
              {especialidades.length} especialidade(s) cadastrada(s).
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
              <i className="fa-solid fa-plus"></i>
              <span>Cadastrar especialidade</span>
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
              <i className="fa-solid fa-tooth"></i> Nova especialidade
            </h4>

            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="nomeEspecialidade">Nome de exibição *</label>
                <div className="input-box">
                  <i className="fa-solid fa-tag input-icon"></i>
                  <input
                    type="text"
                    id="nomeEspecialidade"
                    placeholder="Ex.: Endodontia"
                    value={form.nome}
                    onChange={(e) => atualizarCampo('nome', e.target.value)}
                    required
                  />
                </div>
                <p className="form-hint">
                  Nome que será exibido na lista de especialidades.
                </p>
              </div>

              <div className="form-group full">
                <label htmlFor="descricaoEspecialidade">Descrição / Especialidade *</label>
                <div className="input-box">
                  <i className="fa-solid fa-align-left input-icon"></i>
                  <input
                    type="text"
                    id="descricaoEspecialidade"
                    placeholder="Ex.: Especialista em Endodontia — tratamento de canal"
                    value={form.descricao}
                    onChange={(e) => atualizarCampo('descricao', e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="form-botoes">
              <button type="submit" className="btn-consultar" disabled={carregando}>
                <i className="fa-solid fa-plus"></i>
                <span>{carregando ? 'Cadastrando...' : 'Cadastrar especialidade'}</span>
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
                <th>Nome de exibição</th>
                <th>Descrição / Especialidade</th>
                <th style={{ textAlign: 'center', width: 1, whiteSpace: 'nowrap' }}>
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {especialidades.map((esp) => (
                <tr key={esp._id}>
                  <td>{esp.nome}</td>
                  <td>{esp.descricao}</td>
                  <td style={{ textAlign: 'center' }}>
                    <button className="btn-link" style={{ color: '#b91c1c' }} onClick={() => handleRemover(esp)}>
                      <i className="fa-solid fa-trash"></i>
                      <span>Remover</span>
                    </button>
                  </td>
                </tr>
              ))}
              {especialidades.length === 0 && (
                <tr>
                  <td colSpan={3}>Nenhuma especialidade cadastrada ainda.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Painel>
  )
}

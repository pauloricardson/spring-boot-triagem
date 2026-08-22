import { useEffect, useState } from 'react'
import { Painel } from '../../components/Layout'
import { api } from '../../services/api'
import { maskCPF, isValidCPF, cpfFormatado } from '../../utils/cpf'

const formVazio = {
  nome: '',
  cpf: '',
  dataNascimento: '',
  endereco: '',
  funcao: '',
  instituicao: '',
  email: '',
}

export default function GestoresPage() {
  const [gestores, setGestores] = useState([])
  const [form, setForm] = useState(formVazio)
  const [mostrandoForm, setMostrandoForm] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function carregarGestores() {
    try {
      const usuarios = await api('/usuarios')
      setGestores(usuarios.filter((u) => u.role === 'gestor'))
    } catch {
      setErro('Não foi possível carregar a lista de gestores.')
    }
  }

  useEffect(() => {
    carregarGestores()
  }, [])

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

    try {
      setCarregando(true)
      await api('/usuarios', { method: 'POST', body: form })
      setSucesso(
        `Gestor cadastrado com sucesso! O primeiro acesso é feito com o CPF ${cpfFormatado(
          form.cpf
        )} e a senha padrão 12345 — a troca de senha será exigida no primeiro login.`
      )
      setForm(formVazio)
      setMostrandoForm(false)
      carregarGestores()
    } catch (err) {
      setErro(err.message)
    } finally {
      setCarregando(false)
    }
  }

  async function handleRedefinirSenha(u) {
    const ok = window.confirm(
      `Redefinir a senha de ${u.nome} para o padrão (12345)?\n\nA troca de senha será exigida no próximo login dele.`
    )
    if (!ok) return
    try {
      const data = await api(`/usuarios/${u._id}/redefinir-senha`, {
        method: 'PATCH',
      })
      setSucesso(data.mensagem)
      carregarGestores()
    } catch (err) {
      setErro(err.message)
    }
  }

  async function handleAlternarAtivo(u) {
    const acao = u.ativo ? 'inativar' : 'ativar'
    const ok = window.confirm(
      `Deseja ${acao} o gestor ${u.nome}?\n\n${
        u.ativo
          ? 'Usuários inativados não conseguem entrar no sistema.'
          : 'O gestor voltará a conseguir entrar no sistema.'
      }`
    )
    if (!ok) return
    try {
      const data = await api(`/usuarios/${u._id}/ativo`, { method: 'PATCH' })
      setSucesso(
        data.ativo
          ? `${data.nome} foi ativado e já pode entrar no sistema.`
          : `${data.nome} foi inativado e não pode mais entrar no sistema.`
      )
      carregarGestores()
    } catch (err) {
      setErro(err.message)
    }
  }

  async function handleExcluir(u) {
    const ok = window.confirm(
      `Excluir definitivamente o gestor ${u.nome}?\n\nEsta ação não pode ser desfeita. Se o gestor ainda for necessário, prefira inativar.`
    )
    if (!ok) return
    try {
      const data = await api(`/usuarios/${u._id}`, { method: 'DELETE' })
      setSucesso(data.mensagem)
      carregarGestores()
    } catch (err) {
      setErro(err.message)
    }
  }

  const nav = [
    { to: '/admin', icone: 'fa-user-tie', rotulo: 'Gestores', end: true },
    {
      to: '/admin/configuracoes',
      icone: 'fa-palette',
      rotulo: 'Configurações Gerais',
    },
    {
      to: '/admin/conta',
      icone: 'fa-user-gear',
      rotulo: 'Alterar senha/e-mail',
    },
  ]

  return (
    <Painel
      titulo="Gestão de Gestores"
      subtitulo="Cadastre os gestores do sistema, inative contas e redefina senhas"
      nav={nav}
    >
      <div className="card">
        <div className="cabecalho-lista">
          <div>
            <h3>
              <i className="fa-solid fa-user-tie"></i> Gestores do sistema
            </h3>
            <p className="card-sub">
              {gestores.length} gestor(es) cadastrado(s). Gestores inativados
              não conseguem entrar no sistema; a senha pode ser redefinida para
              o padrão (12345) quando o titular solicitar.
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
              <span>Cadastrar gestor</span>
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
              <i className="fa-solid fa-user-plus"></i> Novo gestor
            </h4>
            <p className="card-sub">
              A senha padrão <strong>12345</strong> será criada automaticamente
              e a troca será obrigatória no primeiro acesso. Dentistas e outros
              profissionais são cadastrados pelos gestores, na aba{' '}
              <strong>Dentistas/Profissionais</strong> do Modo Gestor.
            </p>

            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="nome">Nome completo *</label>
                <div className="input-box">
                  <i className="fa-solid fa-user input-icon"></i>
                  <input
                    type="text"
                    id="nome"
                    placeholder="Nome do gestor"
                    value={form.nome}
                    onChange={(e) => atualizarCampo('nome', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="cpf">CPF *</label>
                <div className="input-box">
                  <i className="fa-solid fa-id-card input-icon"></i>
                  <input
                    type="text"
                    id="cpf"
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
                <label htmlFor="dataNascimento">Data de nascimento</label>
                <div className="input-box">
                  <i className="fa-solid fa-calendar-days input-icon"></i>
                  <input
                    type="date"
                    id="dataNascimento"
                    value={form.dataNascimento}
                    onChange={(e) =>
                      atualizarCampo('dataNascimento', e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="funcao">Função</label>
                <div className="input-box">
                  <i className="fa-solid fa-briefcase input-icon"></i>
                  <input
                    type="text"
                    id="funcao"
                    placeholder="Ex.: Gestor da Regulação"
                    value={form.funcao}
                    onChange={(e) => atualizarCampo('funcao', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group full">
                <label htmlFor="endereco">Endereço</label>
                <div className="input-box">
                  <i className="fa-solid fa-location-dot input-icon"></i>
                  <input
                    type="text"
                    id="endereco"
                    placeholder="Rua, número, bairro, cidade"
                    value={form.endereco}
                    onChange={(e) => atualizarCampo('endereco', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group full">
                <label htmlFor="instituicao">
                  Instituição / Organização / Secretaria
                </label>
                <div className="input-box">
                  <i className="fa-solid fa-building input-icon"></i>
                  <input
                    type="text"
                    id="instituicao"
                    placeholder="Ex.: Secretaria Municipal de Saúde"
                    value={form.instituicao}
                    onChange={(e) =>
                      atualizarCampo('instituicao', e.target.value)
                    }
                  />
                </div>
              </div>

              <div className="form-group full">
                <label htmlFor="email">E-mail (opcional)</label>
                <div className="input-box">
                  <i className="fa-solid fa-envelope input-icon"></i>
                  <input
                    type="email"
                    id="email"
                    placeholder="gestor@iguatu.ce.gov.br"
                    value={form.email}
                    onChange={(e) => atualizarCampo('email', e.target.value)}
                  />
                </div>
                <p className="form-hint">
                  O próprio gestor pode cadastrar ou alterar o e-mail depois,
                  no perfil dele.
                </p>
              </div>
            </div>

            <div className="form-botoes">
              <button type="submit" className="btn-consultar" disabled={carregando}>
                <i className="fa-solid fa-user-plus"></i>
                <span>
                  {carregando ? 'Cadastrando...' : 'Cadastrar gestor'}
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
                <th>Função</th>
                <th>Situação</th>
                <th>Primeiro acesso</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {gestores.map((u) => (
                <tr key={u._id} className={u.ativo ? undefined : 'linha-inativa'}>
                  <td>{u.nome}</td>
                  <td>{cpfFormatado(u.cpf)}</td>
                  <td>{u.funcao || '—'}</td>
                  <td>
                    <span className={`badge-papel ${u.ativo ? 'ok' : 'pendente'}`}>
                      {u.ativo ? 'Ativo' : 'Inativado'}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`badge-papel ${u.primeiroAcesso ? 'pendente' : 'ok'}`}
                    >
                      {u.primeiroAcesso ? 'Troca pendente' : 'Concluído'}
                    </span>
                  </td>
                  <td>
                    <div className="tabela-acoes">
                      <button
                        className="btn-mini"
                        title="Voltar a senha para o padrão 12345"
                        onClick={() => handleRedefinirSenha(u)}
                      >
                        <i className="fa-solid fa-key"></i>
                        <span>Redefinir senha</span>
                      </button>
                      <button
                        className={`btn-mini ${u.ativo ? 'alerta' : 'ok'}`}
                        onClick={() => handleAlternarAtivo(u)}
                      >
                        <i
                          className={`fa-solid ${u.ativo ? 'fa-user-slash' : 'fa-user-check'}`}
                        ></i>
                        <span>{u.ativo ? 'Inativar' : 'Ativar'}</span>
                      </button>
                      <button
                        className="btn-mini perigo"
                        onClick={() => handleExcluir(u)}
                      >
                        <i className="fa-solid fa-trash"></i>
                        <span>Excluir</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {gestores.length === 0 && (
                <tr>
                  <td colSpan={6}>Nenhum gestor cadastrado ainda.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Painel>
  )
}

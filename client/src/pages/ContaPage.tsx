import { useState } from 'react'
import { Painel } from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'

// Alteração de e-mail e senha da própria conta (gestor, admin e dentista)
export default function ContaPage({ nav = [] }) {
  const { atualizarUsuario } = useAuth()

  const [email, setEmail] = useState(
    () => JSON.parse(localStorage.getItem('user'))?.email || ''
  )
  const [msgEmail, setMsgEmail] = useState(null)

  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [msgSenha, setMsgSenha] = useState(null)
  const [carregando, setCarregando] = useState(false)

  async function handleSalvarEmail(e) {
    e.preventDefault()
    setMsgEmail(null)
    try {
      const atualizado = await api('/usuarios/me', {
        method: 'PATCH',
        body: { email },
      })
      atualizarUsuario({ email: atualizado.email })
      setMsgEmail({ tipo: 'sucesso', texto: 'E-mail atualizado com sucesso.' })
    } catch (err) {
      setMsgEmail({ tipo: 'erro', texto: err.message })
    }
  }

  async function handleAlterarSenha(e) {
    e.preventDefault()
    setMsgSenha(null)

    if (novaSenha.length < 6) {
      setMsgSenha({
        tipo: 'erro',
        texto: 'A nova senha deve ter pelo menos 6 caracteres.',
      })
      return
    }
    if (novaSenha !== confirmacao) {
      setMsgSenha({
        tipo: 'erro',
        texto: 'A confirmação não confere com a nova senha.',
      })
      return
    }

    try {
      setCarregando(true)
      const resposta = await api<{ mensagem: string; token: string }>('/auth/alterar-senha', {
        method: 'POST',
        body: { senhaAtual, novaSenha },
      })
      // A troca de senha invalida o token antigo: guarda o renovado
      if (resposta.token) localStorage.setItem('token', resposta.token)
      setSenhaAtual('')
      setNovaSenha('')
      setConfirmacao('')
      setMsgSenha({ tipo: 'sucesso', texto: 'Senha alterada com sucesso.' })
    } catch (err) {
      setMsgSenha({ tipo: 'erro', texto: err.message })
    } finally {
      setCarregando(false)
    }
  }

  return (
    <Painel
      titulo="Alterar senha/e-mail"
      subtitulo="Gerencie as credenciais de acesso do seu usuário"
      nav={nav}
    >
      <div className="card">
        <h3>
          <i className="fa-solid fa-envelope"></i> E-mail de contato
        </h3>
        <p className="card-sub">
          Você pode alterar seu e-mail a qualquer momento.
        </p>

        {msgEmail && (
          <div className={`msg-${msgEmail.tipo}`}>
            <i
              className={`fa-solid ${msgEmail.tipo === 'sucesso' ? 'fa-circle-check' : 'fa-circle-exclamation'}`}
            ></i>
            <span>{msgEmail.texto}</span>
          </div>
        )}

        <form onSubmit={handleSalvarEmail}>
          <div className="form-group">
            <label htmlFor="emailConta">E-mail</label>
            <div className="input-box">
              <i className="fa-solid fa-envelope input-icon"></i>
              <input
                type="email"
                id="emailConta"
                placeholder="voce@iguatu.ce.gov.br"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>
          <button
            type="submit"
            className="btn-consultar"
            style={{ maxWidth: 260 }}
          >
            <i className="fa-solid fa-floppy-disk"></i>
            <span>Salvar e-mail</span>
          </button>
        </form>
      </div>

      <div className="card">
        <h3>
          <i className="fa-solid fa-key"></i> Alterar senha
        </h3>
        <p className="card-sub">
          Informe sua senha atual e a nova senha desejada.
        </p>

        {msgSenha && (
          <div className={`msg-${msgSenha.tipo}`}>
            <i
              className={`fa-solid ${msgSenha.tipo === 'sucesso' ? 'fa-circle-check' : 'fa-circle-exclamation'}`}
            ></i>
            <span>{msgSenha.texto}</span>
          </div>
        )}

        <form onSubmit={handleAlterarSenha} noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="senhaAtualConta">Senha atual</label>
              <div className="input-box">
                <i className="fa-solid fa-lock input-icon"></i>
                <input
                  type="password"
                  id="senhaAtualConta"
                  autoComplete="current-password"
                  value={senhaAtual}
                  onChange={(e) => setSenhaAtual(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="novaSenhaConta">Nova senha</label>
              <div className="input-box">
                <i className="fa-solid fa-lock input-icon"></i>
                <input
                  type="password"
                  id="novaSenhaConta"
                  placeholder="Mínimo de 6 caracteres"
                  autoComplete="new-password"
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="confirmarSenhaConta">Confirmar nova senha</label>
              <div className="input-box">
                <i className="fa-solid fa-lock input-icon"></i>
                <input
                  type="password"
                  id="confirmarSenhaConta"
                  autoComplete="new-password"
                  value={confirmacao}
                  onChange={(e) => setConfirmacao(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="btn-consultar"
            style={{ maxWidth: 260 }}
            disabled={carregando}
          >
            <i className="fa-solid fa-shield-halved"></i>
            <span>{carregando ? 'Alterando...' : 'Alterar senha'}</span>
          </button>
        </form>
      </div>
    </Painel>
  )
}

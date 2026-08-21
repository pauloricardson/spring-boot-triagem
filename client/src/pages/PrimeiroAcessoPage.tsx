import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth, rotaInicial } from '../context/AuthContext'
import { api } from '../services/api'

export default function PrimeiroAcessoPage() {
  const { user, atualizarUsuario } = useAuth()
  const navigate = useNavigate()

  const [novaSenha, setNovaSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function handleTrocarSenha(e) {
    e.preventDefault()
    setErro('')

    if (novaSenha.length < 6) {
      setErro('A nova senha deve ter pelo menos 6 caracteres.')
      return
    }
    if (novaSenha === '12345') {
      setErro('A nova senha não pode ser igual à senha padrão.')
      return
    }
    if (novaSenha !== confirmacao) {
      setErro('A confirmação não confere com a nova senha.')
      return
    }

    try {
      setCarregando(true)
      const resposta = await api<{ mensagem: string; token: string }>('/auth/alterar-senha', {
        method: 'POST',
        body: { novaSenha },
      })
      // A troca de senha invalida o token antigo: guarda o renovado
      if (resposta.token) localStorage.setItem('token', resposta.token)
      atualizarUsuario({ primeiroAcesso: false })
      navigate(rotaInicial(user.role))
    } catch (err) {
      setErro(err.message)
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className="login-center">
      <div className="login-card">
        <div className="login-card-header">
          <div className="login-lock-icon">
            <i className="fa-solid fa-key"></i>
          </div>
          <h2>Primeiro Acesso</h2>
          <p>Defina sua nova senha de acesso</p>
        </div>

        <div className="login-card-body">
          <div className="notice-badge alerta">
            <i className="fa-solid fa-triangle-exclamation"></i>
            <span>
              Olá, <strong>{user?.nome}</strong>. Detectamos que este é seu
              primeiro acesso. Por segurança, é obrigatório trocar a senha
              padrão (<strong>12345</strong>) antes de continuar.
            </span>
          </div>

          {erro && (
            <div className="msg-erro">
              <i className="fa-solid fa-circle-exclamation"></i>
              <span>{erro}</span>
            </div>
          )}

          <form onSubmit={handleTrocarSenha}>
            <div className="form-group">
              <label htmlFor="novaSenha">Nova Senha</label>
              <div className="input-box">
                <i className="fa-solid fa-lock input-icon"></i>
                <input
                  type={verSenha ? 'text' : 'password'}
                  id="novaSenha"
                  placeholder="Mínimo de 6 caracteres"
                  autoComplete="new-password"
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setVerSenha((v) => !v)}
                  aria-label="Mostrar ou ocultar senha"
                >
                  <i
                    className={`fa-regular ${verSenha ? 'fa-eye-slash' : 'fa-eye'}`}
                  ></i>
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="confirmarSenha">Confirmar Nova Senha</label>
              <div className="input-box">
                <i className="fa-solid fa-lock input-icon"></i>
                <input
                  type={verSenha ? 'text' : 'password'}
                  id="confirmarSenha"
                  placeholder="Repita a nova senha"
                  autoComplete="new-password"
                  value={confirmacao}
                  onChange={(e) => setConfirmacao(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-login"
              disabled={carregando}
              style={{ marginTop: 8 }}
            >
              <i className="fa-solid fa-circle-check"></i>
              <span>
                {carregando ? 'Salvando...' : 'Salvar nova senha e continuar'}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

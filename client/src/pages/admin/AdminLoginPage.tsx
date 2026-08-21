import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTema } from '../../context/TemaContext'
import { useAuth } from '../../context/AuthContext'
import { cpfFormatado } from '../../utils/cpf'

// Modo seguro do administrador: confirmação de senha (re-autenticação)
// exigida antes de acessar qualquer rota de administração. Válida por 15 min.
export default function AdminLoginPage() {
  const { user, verificarAdmin, bloquearModoAdmin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [senha, setSenha] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  const destino = (location.state as { de?: string } | null)?.de || '/admin'

  async function handleConfirmar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    if (!senha) {
      setErro('Informe sua senha para acessar o modo administrativo.')
      return
    }
    try {
      setCarregando(true)
      await verificarAdmin(senha)
      navigate(destino, { replace: true })
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Falha na confirmação.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className="login-center">
      <div className="login-card">
        <div className="login-card-header">
          <div className="login-lock-icon">
            <IconeMarca iconePadrao="fa-shield-halved" />
          </div>
          <h2>Modo Administrativo</h2>
          <p>Confirmação de identidade obrigatória</p>
        </div>

        <div className="login-card-body">
          <div className="notice-badge">
            <i className="fa-solid fa-lock"></i>
            <span>
              Área administrativa de alto privilégio. Confirme sua senha para
              liberar o acesso pelos próximos 15 minutos.
            </span>
          </div>

          {erro && (
            <div className="msg-erro">
              <i className="fa-solid fa-circle-exclamation"></i>
              <span>{erro}</span>
            </div>
          )}

          <form onSubmit={handleConfirmar} noValidate>
            <div className="form-group">
              <label>Administrador</label>
              <div className="input-box">
                <i className="fa-solid fa-user-shield input-icon"></i>
                <input type="text" value={user?.nome || ''} disabled />
              </div>
              <div className="hint" style={{ fontSize: 12, marginTop: 4, color: 'var(--subtext)' }}>
                CPF {cpfFormatado(user?.cpf || '')}
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 8 }}>
              <label htmlFor="senhaAdmin">Senha de Acesso</label>
              <div className="input-box">
                <i className="fa-solid fa-key input-icon"></i>
                <input
                  type={verSenha ? 'text' : 'password'}
                  id="senhaAdmin"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  value={senha}
                  onChange={(e) => {
                    setSenha(e.target.value)
                    setErro('')
                  }}
                  autoFocus
                  required
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setVerSenha((v) => !v)}
                  aria-label="Mostrar ou ocultar senha"
                >
                  <i className={`fa-regular ${verSenha ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
              </div>
            </div>

            <button type="submit" className="btn-login" disabled={carregando} style={{ marginTop: 20 }}>
              <i className="fa-solid fa-unlock"></i>
              <span>{carregando ? 'Verificando...' : 'Desbloquear Modo Administrativo'}</span>
            </button>
          </form>

          <div className="login-footer-links">
            <button
              type="button"
              onClick={() => {
                bloquearModoAdmin()
                navigate('/')
              }}
              style={{ background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <i className="fa-solid fa-arrow-left"></i>
              <span>Cancelar e retornar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}


function IconeMarca({ iconePadrao }: { iconePadrao: string }) {
  const { tema } = useTema()
  return tema?.logoUrl ? (
    <img src={tema.logoUrl} alt="Logo" className="login-logo" />
  ) : (
    <i className={`fa-solid ${iconePadrao}`}></i>
  )
}

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth, rotaInicial } from '../context/AuthContext'
import { useTema } from '../context/TemaContext'
import { maskCPF, isValidCPF } from '../utils/cpf'

export default function LoginPage() {
  const { entrar } = useAuth()
  const navigate = useNavigate()

  const [cpf, setCpf] = useState('')
  const [senha, setSenha] = useState('')
  const [verSenha, setVerSenha] = useState(false)
  const [erro, setErro] = useState('')
  const [cpfInvalido, setCpfInvalido] = useState(false)
  const [carregando, setCarregando] = useState(false)

  async function handleLogin(e) {
    e.preventDefault()
    setErro('')

    if (!isValidCPF(cpf)) {
      setCpfInvalido(true)
      setErro('CPF inválido. Verifique os dígitos digitados.')
      return
    }
    if (!senha) {
      setErro('Por favor, informe sua senha.')
      return
    }

    try {
      setCarregando(true)
      const user = await entrar(cpf, senha)
      if (user.primeiroAcesso) {
        navigate('/primeiro-acesso')
      } else {
        navigate(rotaInicial(user.role))
      }
    } catch (err) {
      setErro(err.message)
    } finally {
      setCarregando(false)
    }
  }

  return (
    <>
      <div className="login-center">
        <div className="login-card">
          <div className="login-card-header">
            <div className="login-lock-icon">
              <IconeMarca iconePadrao="fa-shield-halved" />
            </div>
            <h2>Acesso à Regulação</h2>
            <p>Módulo de Gestão e Agendamento Municipal</p>
          </div>

          <div className="login-card-body">
            <div className="notice-badge">
              <i className="fa-solid fa-circle-info"></i>
              <span>
                Área restrita aos usuários do sistema (administrador, gestor e
                dentista/especialista). O acesso é feito com o seu CPF.
              </span>
            </div>

            {erro && (
              <div className="msg-erro">
                <i className="fa-solid fa-circle-exclamation"></i>
                <span>{erro}</span>
              </div>
            )}

            <form onSubmit={handleLogin} noValidate>
              <div className="form-group">
                <label htmlFor="cpfGestor">CPF do Usuário</label>
                <div className="input-box">
                  <i className="fa-solid fa-id-card input-icon"></i>
                  <input
                    type="text"
                    id="cpfGestor"
                    placeholder="000.000.000-00"
                    maxLength={14}
                    autoComplete="username"
                    value={cpf}
                    className={cpfInvalido ? 'is-invalid' : ''}
                    onChange={(e) => {
                      setCpf(maskCPF(e.target.value))
                      setCpfInvalido(false)
                      setErro('')
                    }}
                    onBlur={() => {
                      if (cpf) setCpfInvalido(!isValidCPF(cpf))
                    }}
                    required
                  />
                </div>
                {cpfInvalido && (
                  <div className="error-message">
                    CPF inválido. Verifique os dígitos digitados.
                  </div>
                )}
              </div>

              <div className="form-group" style={{ marginBottom: 8 }}>
                <label htmlFor="senha">Senha de Acesso</label>
                <div className="input-box">
                  <i className="fa-solid fa-key input-icon"></i>
                  <input
                    type={verSenha ? 'text' : 'password'}
                    id="senha"
                    placeholder="••••••••"
                    autoComplete="current-password"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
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

              <button type="submit" className="btn-login" disabled={carregando} style={{ marginTop: 20 }}>
                <i className="fa-solid fa-right-to-bracket"></i>
                <span>
                  {carregando ? 'Autenticando...' : 'Entrar no Sistema'}
                </span>
              </button>
            </form>

            <div className="login-footer-links">
              <Link to="/">
                <i className="fa-solid fa-arrow-left"></i>
                <span>Retornar para a consulta do cidadão</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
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

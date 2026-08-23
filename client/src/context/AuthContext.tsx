import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from '../services/api'
import type { Papel, Sessao, Usuario } from '../types'

// Validade da re-autenticação do administrador (modo seguro): 15 minutos
const VALIDADE_MODO_ADMIN_MS = 15 * 60 * 1000
const CHAVE_MODO_ADMIN = 'admin_verificado_em'

export function rotaInicial(role: Papel | undefined): string {
  if (role === 'admin') return '/admin'
  if (role === 'gestor') return '/gestor'
  if (role === 'dentista') return '/dentista'
  return '/'
}

interface AuthContexto {
  user: Usuario | null
  entrar: (cpf: string, senha: string) => Promise<Usuario>
  sair: () => void
  atualizarUsuario: (alteracoes: Partial<Usuario>) => void
  // Modo seguro do administrador: re-autenticação para acessar /admin
  adminVerificado: boolean
  verificarAdmin: (senha: string) => Promise<void>
  bloquearModoAdmin: () => void
}

const AuthContext = createContext<AuthContexto | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null') as Usuario | null
    } catch {
      return null
    }
  })

  const adminVerificado = useCallback(() => {
    const marco = Number(sessionStorage.getItem(CHAVE_MODO_ADMIN) || 0)
    return Date.now() - marco < VALIDADE_MODO_ADMIN_MS
  }, [])

  const [modoAdminValido, setModoAdminValido] = useState(adminVerificado())

  async function entrar(cpf: string, senha: string): Promise<Usuario> {
    const data = await api<Sessao>('/auth/login', { method: 'POST', body: { cpf, senha } })
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    setUser(data.user)
    if (data.user.role !== 'admin') bloquearModoAdmin()
    return data.user
  }

  function sair() {
    const token = localStorage.getItem('token')
    // Logout no servidor (invalida o token na denylist), sem bloquear a saída
    if (token) api('/auth/logout', { method: 'POST' }).catch(() => {})
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    sessionStorage.removeItem(CHAVE_MODO_ADMIN)
    setUser(null)
    setModoAdminValido(false)
  }

  function atualizarUsuario(alteracoes: Partial<Usuario>) {
    setUser((atual) => {
      const atualizado = { ...(atual as Usuario), ...alteracoes }
      localStorage.setItem('user', JSON.stringify(atualizado))
      return atualizado
    })
  }

  // Re-autenticação do administrador: confere a senha no servidor e abre
  // uma janela de 15 minutos para as rotas /admin. O login também renova
  // o token da sessão.
  async function verificarAdmin(senha: string): Promise<void> {
    if (!user) throw new Error('Não autenticado.')
    const data = await api<Sessao>('/auth/login', {
      method: 'POST',
      body: { cpf: user.cpf, senha },
    })
    if (data.user.role !== 'admin') {
      throw new Error('Confirmação disponível apenas para administradores.')
    }
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    setUser(data.user)
    sessionStorage.setItem(CHAVE_MODO_ADMIN, String(Date.now()))
    setModoAdminValido(true)
  }

  // Bloqueia o modo seguro imediatamente (voltar à tela de confirmação)
  function bloquearModoAdmin() {
    sessionStorage.removeItem(CHAVE_MODO_ADMIN)
    setModoAdminValido(false)
  }

  // Vigília de sessão: o token vale no máximo 4h (mesmo limite do backend).
  // Verificado periodicamente e a qualquer interação do usuário — sessão
  // vencida é deslogada e enviada para a tela de login.
  useEffect(() => {
    if (!user) return

    const sessaoVencida = () => {
      const token = localStorage.getItem('token')
      if (!token) return false
      try {
        const payload = JSON.parse(
          atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
        )
        return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()
      } catch {
        return false
      }
    }

    const verificar = () => {
      if (sessaoVencida()) {
        sair()
        window.location.assign('/login')
      }
    }

    const intervalo = window.setInterval(verificar, 20_000)
    window.addEventListener('click', verificar)
    window.addEventListener('keydown', verificar)
    document.addEventListener('visibilitychange', verificar)
    verificar()
    return () => {
      window.clearInterval(intervalo)
      window.removeEventListener('click', verificar)
      window.removeEventListener('keydown', verificar)
      document.removeEventListener('visibilitychange', verificar)
    }
  }, [user])

  return (
    <AuthContext.Provider
      value={{ user, entrar, sair, atualizarUsuario, adminVerificado: modoAdminValido, verificarAdmin, bloquearModoAdmin }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContexto {
  const contexto = useContext(AuthContext)
  if (!contexto) throw new Error('useAuth deve ser usado dentro de AuthProvider')
  return contexto
}

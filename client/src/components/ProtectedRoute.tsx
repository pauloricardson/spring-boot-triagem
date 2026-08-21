import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import type { Papel } from '../types'

interface Props {
  papeis?: Papel[]
  // Usada pela própria tela de re-autenticação (evita redirecionamento em loop)
  semVerificacaoAdmin?: boolean
  children: React.ReactNode
}

export default function ProtectedRoute({ papeis, semVerificacaoAdmin, children }: Props) {
  const { user, adminVerificado } = useAuth()
  const location = useLocation()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  // Primeiro acesso: obriga a troca da senha padrão antes de qualquer tela.
  // Exceto na própria página de troca, para não redirecionar em loop.
  if (user.primeiroAcesso && location.pathname !== '/primeiro-acesso') {
    return <Navigate to="/primeiro-acesso" replace />
  }

  if (papeis && !papeis.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  // Modo seguro do administrador: as rotas /admin exigem re-autenticação
  // recente (15 min). Sem ela, cai na tela de confirmação de senha.
  if (!semVerificacaoAdmin && papeis?.includes('admin') && !adminVerificado) {
    return <Navigate to="/admin/login" replace state={{ de: location.pathname }} />
  }

  return children
}

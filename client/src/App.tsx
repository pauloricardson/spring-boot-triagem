import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth, rotaInicial } from './context/AuthContext'
import { TemaProvider } from './context/TemaContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/Layout'
import { PublicLayout } from './components/Layout'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import PrimeiroAcessoPage from './pages/PrimeiroAcessoPage'
import ValidarDocumentoPage from './pages/ValidarDocumentoPage'
import GestoresPage from './pages/admin/GestoresPage'
import AdminLoginPage from './pages/admin/AdminLoginPage'
import GestorDashboardPage from './pages/gestor/GestorDashboardPage'
import EncaminhamentosPage from './pages/gestor/EncaminhamentosPage'
import DentistasPage from './pages/gestor/DentistasPage'
import UnidadesPage from './pages/gestor/UnidadesPage'
import TriagemPage from './pages/gestor/TriagemPage'
import EspecialidadesPage from './pages/gestor/EspecialidadesPage'
import RelatoriosPage from './pages/gestor/RelatoriosPage'
import ConfiguracoesPage from './pages/gestor/ConfiguracoesPage'
import ContaPage from './pages/ContaPage'
import DentistaDashboardPage from './pages/dentista/DentistaDashboardPage'
import DentistaEncaminhamentosPage from './pages/dentista/EncaminhamentosPage'
import NovoEncaminhamentoPage from './pages/dentista/NovoEncaminhamentoPage'
import ConsultaPacientePage from './pages/dentista/ConsultaPacientePage'
import { navSistemaDentista } from './pages/dentista/nav'
import AdminConfiguracoesPage from './pages/admin/ConfiguracoesPage'
import { navSistema } from './pages/gestor/nav'

const navAdmin = [
  { to: '/admin', icone: 'fa-user-tie', rotulo: 'Gestores', end: true },
  {
    to: '/admin/configuracoes',
    icone: 'fa-palette',
    rotulo: 'Configurações Gerais',
  },
  { to: '/admin/conta', icone: 'fa-user-gear', rotulo: 'Alterar senha/e-mail' },
]

// Página inicial ("/"): usuário já logado cai direto no próprio painel,
// com um aviso verde exibido lá; sem sessão, mostra a página pública
function RotaInicial() {
  const { user } = useAuth()
  if (user) {
    sessionStorage.setItem('avisoLogado', '1')
    return <Navigate to={rotaInicial(user.role)} replace />
  }
  return (
    <Layout>
      <HomePage />
    </Layout>
  )
}

function App() {
  return (
    <TemaProvider>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={<RotaInicial />}
          />
          <Route
            path="/login"
            element={
              <Layout>
                <LoginPage />
              </Layout>
            }
          />
          <Route
            path="/primeiro-acesso"
            element={
              <Layout>
                <ProtectedRoute>
                  <PrimeiroAcessoPage />
                </ProtectedRoute>
              </Layout>
            }
          />
          {/* Modo Administrador: gestão dos gestores do sistema */}
          <Route
            path="/admin"
            element={
              <Layout>
                <ProtectedRoute papeis={['admin']}>
                  <GestoresPage />
                </ProtectedRoute>
              </Layout>
            }
          />
          <Route path="/admin/usuarios" element={<Navigate to="/admin" replace />} />
          <Route
            path="/admin/configuracoes"
            element={
              <Layout>
                <ProtectedRoute papeis={['admin']}>
                  <AdminConfiguracoesPage nav={navAdmin} />
                </ProtectedRoute>
              </Layout>
            }
          />
          {/* Modo seguro: re-autenticação obrigatória antes de qualquer rota admin */}
          <Route
            path="/admin/login"
            element={
              <Layout>
                <ProtectedRoute papeis={['admin']} semVerificacaoAdmin>
                  <AdminLoginPage />
                </ProtectedRoute>
              </Layout>
            }
          />
          <Route
            path="/admin/conta"
            element={
              <Layout>
                <ProtectedRoute papeis={['admin']}>
                  <ContaPage nav={navAdmin} />
                </ProtectedRoute>
              </Layout>
            }
          />
          {/* Modo Gestor: painel de gestão da regulação odontológica */}
          <Route
            path="/gestor"
            element={
              <Layout>
                <ProtectedRoute papeis={['gestor']}>
                  <GestorDashboardPage />
                </ProtectedRoute>
              </Layout>
            }
          />
          <Route
            path="/gestor/encaminhamentos"
            element={
              <Layout>
                <ProtectedRoute papeis={['gestor']}>
                  <EncaminhamentosPage />
                </ProtectedRoute>
              </Layout>
            }
          />
          {/* Aba Encaminhamentos: sub-rotas filtradas por status */}
          <Route
            path="/gestor/encaminhamentos/agendados"
            element={
              <Layout>
                <ProtectedRoute papeis={['gestor']}>
                  <EncaminhamentosPage />
                </ProtectedRoute>
              </Layout>
            }
          />
          <Route
            path="/gestor/encaminhamentos/concluidos"
            element={
              <Layout>
                <ProtectedRoute papeis={['gestor']}>
                  <EncaminhamentosPage />
                </ProtectedRoute>
              </Layout>
            }
          />
          <Route
            path="/gestor/encaminhamentos/cancelados"
            element={
              <Layout>
                <ProtectedRoute papeis={['gestor']}>
                  <EncaminhamentosPage />
                </ProtectedRoute>
              </Layout>
            }
          />
          {/* Aba Cadastro: dentistas, unidades de saúde e formulário de triagem */}
          <Route
            path="/gestor/cadastro"
            element={<Navigate to="/gestor/cadastro/dentistas" replace />}
          />
          <Route
            path="/gestor/cadastro/dentistas"
            element={
              <Layout>
                <ProtectedRoute papeis={['gestor']}>
                  <DentistasPage />
                </ProtectedRoute>
              </Layout>
            }
          />
          <Route
            path="/gestor/cadastro/unidades"
            element={
              <Layout>
                <ProtectedRoute papeis={['gestor']}>
                  <UnidadesPage />
                </ProtectedRoute>
              </Layout>
            }
          />
          <Route
            path="/gestor/cadastro/triagem"
            element={
              <Layout>
                <ProtectedRoute papeis={['gestor']}>
                  <TriagemPage />
                </ProtectedRoute>
              </Layout>
            }
          />
          <Route
            path="/gestor/cadastro/especialidades"
            element={
              <Layout>
                <ProtectedRoute papeis={['gestor']}>
                  <EspecialidadesPage />
                </ProtectedRoute>
              </Layout>
            }
          />
          {/* Aba Relatórios */}
          <Route
            path="/gestor/relatorios"
            element={
              <Layout>
                <ProtectedRoute papeis={['gestor']}>
                  <RelatoriosPage />
                </ProtectedRoute>
              </Layout>
            }
          />
          {/* Aba Sistema: configurações e conta */}
          <Route
            path="/gestor/sistema"
            element={<Navigate to="/gestor/sistema/configuracoes" replace />}
          />
          <Route
            path="/gestor/sistema/configuracoes"
            element={
              <Layout>
                <ProtectedRoute papeis={['gestor']}>
                  <ConfiguracoesPage />
                </ProtectedRoute>
              </Layout>
            }
          />
          <Route
            path="/gestor/sistema/conta"
            element={
              <Layout>
                <ProtectedRoute papeis={['gestor']}>
                  <ContaPage nav={navSistema()} />
                </ProtectedRoute>
              </Layout>
            }
          />
          <Route
            path="/gestor/dentistas"
            element={<Navigate to="/gestor/cadastro/dentistas" replace />}
          />
          <Route
            path="/gestor/sistema/dentistas"
            element={<Navigate to="/gestor/cadastro/dentistas" replace />}
          />
          <Route
            path="/gestor/mural"
            element={
              <Navigate to="/gestor/sistema/configuracoes" replace />
            }
          />
          <Route
            path="/gestor/perfil"
            element={<Navigate to="/gestor" replace />}
          />
          {/* Modo Dentista/Especialista */}
          <Route
            path="/dentista"
            element={
              <Layout>
                <ProtectedRoute papeis={['dentista']}>
                  <DentistaDashboardPage />
                </ProtectedRoute>
              </Layout>
            }
          />
          <Route
            path="/dentista/encaminhamentos"
            element={
              <Layout>
                <ProtectedRoute papeis={['dentista']}>
                  <DentistaEncaminhamentosPage />
                </ProtectedRoute>
              </Layout>
            }
          />
          {/* Tela dedicada de emissão de nova guia */}
          <Route
            path="/dentista/encaminhamentos/novo"
            element={
              <Layout>
                <ProtectedRoute papeis={['dentista']}>
                  <NovoEncaminhamentoPage />
                </ProtectedRoute>
              </Layout>
            }
          />
          <Route
            path="/dentista/pacientes"
            element={
              <Layout>
                <ProtectedRoute papeis={['dentista']}>
                  <ConsultaPacientePage />
                </ProtectedRoute>
              </Layout>
            }
          />
          {/* Aba Sistema do dentista */}
          <Route
            path="/dentista/sistema"
            element={<Navigate to="/dentista/sistema/conta" replace />}
          />
          <Route
            path="/dentista/sistema/conta"
            element={
              <Layout>
                <ProtectedRoute papeis={['dentista']}>
                  <ContaPage nav={navSistemaDentista} />
                </ProtectedRoute>
              </Layout>
            }
          />
          <Route
            path="/dentista/conta"
            element={<Navigate to="/dentista/sistema/conta" replace />}
          />
          <Route
            path="/dentista/perfil"
            element={<Navigate to="/dentista" replace />}
          />
          {/* Validação pública de documentos */}
          <Route
            path="/validar-documento"
            element={
              <PublicLayout>
                <ValidarDocumentoPage />
              </PublicLayout>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </TemaProvider>
  )
}

export default App

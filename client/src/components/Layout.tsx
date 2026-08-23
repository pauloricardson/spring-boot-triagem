import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTema } from '../context/TemaContext'

// Marca do sistema no cabeçalho: apenas a imagem da logo do cliente
// (formato largo). Sem logo enviada, o espaço fica vazio — sem textos.
function MarcaSistema() {
  const { tema } = useTema()
  return (
    <div className="system-brand">
      {tema?.logoUrl && (
        <img src={tema.logoUrl} alt="Logo" className="brand-logo" />
      )}
    </div>
  )
}

// Abas de navegação do painel do gestor, integradas ao cabeçalho.
function AbasGestor() {
  const abas = [
    { to: '/gestor', icone: 'fa-gauge-high', rotulo: 'Início', end: true },
    {
      to: '/gestor/encaminhamentos',
      icone: 'fa-file-medical',
      rotulo: 'Encaminhamentos',
    },
    { to: '/gestor/cadastro', icone: 'fa-clipboard-list', rotulo: 'Cadastro' },
    { to: '/gestor/relatorios', icone: 'fa-chart-line', rotulo: 'Relatórios' },
    { to: '/gestor/sistema', icone: 'fa-gear', rotulo: 'Sistema' },
  ]

  return (
    <div
      className="header-tabs"
      role="tablist"
      aria-label="Seções do painel"
    >
      {abas.map((aba) => (
        <NavLink
          key={aba.to}
          to={aba.to}
          end={aba.end}
          role="tab"
          className={({ isActive }) => (isActive ? 'active' : undefined)}
        >
          <i className={`fa-solid ${aba.icone}`}></i>
          <span>{aba.rotulo}</span>
        </NavLink>
      ))}
    </div>
  )
}

// Abas de navegação do painel do dentista.
function AbasDentista() {
  const abas = [
    { to: '/dentista', icone: 'fa-gauge-high', rotulo: 'Início', end: true },
    {
      to: '/dentista/encaminhamentos',
      icone: 'fa-file-medical',
      rotulo: 'Encaminhamentos',
    },
    {
      to: '/dentista/pacientes',
      icone: 'fa-user-group',
      rotulo: 'Consulta Cidadão',
    },
    { to: '/dentista/sistema', icone: 'fa-gear', rotulo: 'Sistema' },
  ]

  return (
    <div
      className="header-tabs"
      role="tablist"
      aria-label="Seções do painel"
    >
      {abas.map((aba) => (
        <NavLink
          key={aba.to}
          to={aba.to}
          end={aba.end}
          role="tab"
          className={({ isActive }) => (isActive ? 'active' : undefined)}
        >
          <i className={`fa-solid ${aba.icone}`}></i>
          <span>{aba.rotulo}</span>
        </NavLink>
      ))}
    </div>
  )
}

const rotuloPapel = {
  admin: 'Administrador',
  gestor: 'Gestor',
  dentista: 'Dentista/Especialista',
}

// Aviso verde "Você já está logado": exibido no painel quando o usuário
// logado entra pela página inicial (a raiz redireciona e deixa o aviso
// pendente no sessionStorage); some sozinho após alguns segundos
function AvisoLogado() {
  const [visivel, setVisivel] = useState(false)

  // Exibe o aviso uma única vez, quando chega pelo redirecionamento da
  // página inicial (efeito separado do cronômetro para não "perder" o
  // agendamento em remontagens/StrictMode)
  useEffect(() => {
    if (sessionStorage.getItem('avisoLogado') !== '1') return
    sessionStorage.removeItem('avisoLogado')
    setVisivel(true)
  }, [])

  // Sempre que fica visível, some sozinho após 3 segundos
  useEffect(() => {
    if (!visivel) return
    const tempo = setTimeout(() => setVisivel(false), 3000)
    return () => clearTimeout(tempo)
  }, [visivel])

  if (!visivel) return null
  return (
    <div className="toast-logado" role="status">
      <i className="fa-solid fa-circle-check"></i>
      <div>
        <strong>Você já está logado no sistema</strong>
        <span>Bem-vindo(a) de volta ao seu painel.</span>
      </div>
      <button type="button" aria-label="Fechar aviso" onClick={() => setVisivel(false)}>
        <i className="fa-solid fa-xmark"></i>
      </button>
    </div>
  )
}

export default function Layout({ children }) {
  const { user, sair } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // No cabeçalho ficam as abas de seção do painel do gestor e do dentista
  const abasGestorHeader =
    user?.role === 'gestor' && location.pathname.startsWith('/gestor')
  const abasDentistaHeader =
    user?.role === 'dentista' && location.pathname.startsWith('/dentista')

  function handleSair() {
    sair()
    navigate('/')
  }

  return (
    <>
      <AvisoLogado />
      <div className="gov-bar">
        <div className="container gov-bar-content">
          <div className="gov-bar-left">MUNICÍPIO DE IGUATU / CE</div>
          <div>
            <a
              href="/validar-documento"
              target="_blank"
              rel="noopener noreferrer"
              className="gov-bar-link"
            >
              <span>Validar documento</span>
              <i className="fa-solid fa-arrow-up-right-from-square"></i>
            </a>
          </div>
        </div>
      </div>

      <header>
        <div className="container header-content">
          <MarcaSistema />

          {user ? (
            <div className="user-area">
              <span className="user-chip">
                <i className="fa-solid fa-user-shield"></i>
                {user.nome} · {rotuloPapel[user.role]}
              </span>
              <button className="btn-restricted" onClick={handleSair}>
                <i className="fa-solid fa-right-from-bracket"></i>
                <span>Sair</span>
              </button>
            </div>
          ) : location.pathname !== '/login' ? (
            <Link to="/login" className="btn-restricted">
              <i className="fa-solid fa-lock"></i>
              <span>Acesso Restrito (Gestão)</span>
            </Link>
          ) : null}
        </div>

        {(abasGestorHeader || abasDentistaHeader) && (
          <div className="container header-tabs-area">
            {abasGestorHeader && <AbasGestor />}
            {abasDentistaHeader && <AbasDentista />}
          </div>
        )}
      </header>

      <main>{children}</main>

      <footer>
        <div className="container footer-content">
          <p>
            &copy; 2026 Regulação Odontológica - Secretaria Municipal de Saúde
            de Iguatu / CE.
            <br />
            Desenvolvido por Paulo R. S. Costa &amp; Domingos S. Cavalcante
          </p>
        </div>
      </footer>
    </>
  )
}

// Layout público sem header de usuário — usado pela página de validação de documentos
export function PublicLayout({ children }) {
  return (
    <>
      <div className="gov-bar">
        <div className="container gov-bar-content">
          <div className="gov-bar-left">MUNICÍPIO DE IGUATU / CE</div>
          <div></div>
        </div>
      </div>

      <header>
        <div className="container header-content">
          <MarcaSistema />
        </div>
      </header>

      <main>{children}</main>

      <footer>
        <div className="container footer-content">
          <p>
            &copy; 2026 Regulação Odontológica - Secretaria Municipal de Saúde
            de Iguatu / CE.
            <br />
            Desenvolvido por Paulo R. S. Costa &amp; Domingos S. Cavalcante
          </p>
        </div>
      </footer>
    </>
  )
}

export function Painel({ titulo, subtitulo, nav = [], contadores = {}, acao = null, children }) {
  return (
    <div className="container">
      <div className={`painel-wrap${nav.length === 0 ? ' sem-nav' : ''}`}>
        {nav.length > 0 && (
          <aside className="painel-nav">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  [isActive ? 'active' : '', item.discreto ? 'discreto' : '']
                        .filter(Boolean)
                        .join(' ') || undefined
                }
              >
                <i className={`fa-solid ${item.icone}`}></i>
                <span>{item.rotulo}</span>
                {contadores[item.to] != null && (
                  <span className="nav-contador">{contadores[item.to]}</span>
                )}
              </NavLink>
            ))}
          </aside>
        )}

        <section className="painel-content">
          <div className="painel-title" style={acao ? { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' } : undefined}>
            <div>
              <h2>{titulo}</h2>
              <p>{subtitulo}</p>
            </div>
            {acao}
          </div>
          {children}
        </section>
      </div>
    </div>
  )
}

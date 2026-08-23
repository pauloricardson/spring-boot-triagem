// Tema de cores do sistema: aplica as cores da identidade visual do cliente
// sobrescrevendo as variáveis CSS (--gov-*) usadas por todo o stylesheet.

export interface Tema {
  corPrimariaEscura?: string | null
  corPrimariaMedia?: string | null
  corPrimariaViva?: string | null
  corPrimariaClara?: string | null
  corDestaque?: string | null
  /** Logo do cliente (/uploads/...); null = ícone padrão de dente */
  logoUrl?: string | null
  /** Timbre da organização/instituição (/uploads/...); null = cabeçalho padrão nos documentos impressos */
  timbreUrl?: string | null
  /** Favicon do cliente (/uploads/...); null = favicon padrão do sistema */
  faviconUrl?: string | null
  /** Nome do sistema no cabeçalho */
  nomeSistema?: string | null
  /** Subtítulo do cabeçalho */
  subtituloSistema?: string | null
  /** Nome do município (padroniza a documentação gerada) */
  municipio?: string | null
  /** Unidade da Federação (sigla, ex.: CE) */
  uf?: string | null
  /** Título da aba do navegador; null = título padrão do sistema */
  tituloNavegador?: string | null
  /** Linhas do canto direito do cabeçalho dos documentos impressos; null = padrão (MS/Estado/Município) */
  cabecalhoDocumento?: string | null
  /** URL principal do portal, sem a última barra (ex.: https://triagem-odonto.sytes.net); null = origem atual */
  urlPrincipal?: string | null
}

export type ChaveCor =
  | 'corPrimariaEscura'
  | 'corPrimariaMedia'
  | 'corPrimariaViva'
  | 'corPrimariaClara'
  | 'corDestaque'

export const TEMA_PADRAO: Record<ChaveCor, string> = {
  corPrimariaEscura: '#002244',
  corPrimariaMedia: '#0a3161',
  corPrimariaViva: '#1351b4',
  corPrimariaClara: '#eef4fc',
  corDestaque: '#f8c100',
}

export const NOME_SISTEMA_PADRAO = 'Triagem Odontológica'
export const SUBTITULO_PADRAO = 'Secretaria Municipal de Saúde de Iguatu'
export const TITULO_ABA_PADRAO = 'Triagem Odontológica | Secretaria Municipal de Saúde de Iguatu'

const VARIAVEIS: Array<[ChaveCor, string]> = [
  ['corPrimariaEscura', '--gov-blue-dark'],
  ['corPrimariaMedia', '--gov-blue-primary'],
  ['corPrimariaViva', '--gov-blue-vivid'],
  ['corPrimariaClara', '--gov-blue-light'],
  ['corDestaque', '--gov-accent-yellow'],
]

/** Aplica o tema no documento. Campos vazios voltam ao padrão do governo. */
export function aplicarTema(tema: Tema | null | undefined) {
  const raiz = document.documentElement
  for (const [campo, variavel] of VARIAVEIS) {
    const valor = tema?.[campo] || TEMA_PADRAO[campo]
    raiz.style.setProperty(variavel, valor)
  }
  aplicarFavicon(tema?.faviconUrl)
  document.title = tema?.tituloNavegador || TITULO_ABA_PADRAO
  // Guarda o tema aplicado para o script inline do index.html pintar as
  // cores antes do React montar, evitando o "flash" da paleta padrão
  try {
    localStorage.setItem('tema', JSON.stringify(tema || {}))
  } catch {
    // localStorage indisponível (modo privado etc.): apenas ignora
  }
}

/** Troca o favicon da aba; sem favicon configurado, volta ao padrão do sistema. */
function aplicarFavicon(faviconUrl?: string | null) {
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
  }
  const href = faviconUrl || '/favicon.svg'
  if (!link.href.endsWith(href)) {
    link.href = href
    link.type = faviconUrl
      ? faviconUrl.endsWith('.ico')
        ? 'image/x-icon'
        : 'image/png'
      : 'image/svg+xml'
  }
}

/** Volta todas as cores para a paleta padrão. */
export function limparTema() {
  const raiz = document.documentElement
  for (const [, variavel] of VARIAVEIS) {
    raiz.style.removeProperty(variavel)
  }
}

/** Temas prontos para começar a personalização. */
export const PRESETES: Array<{ nome: string; cores: Tema }> = [
  { nome: 'Padrão Governo', cores: TEMA_PADRAO },
  {
    nome: 'Verde Saúde',
    cores: {
      corPrimariaEscura: '#14532d',
      corPrimariaMedia: '#15803d',
      corPrimariaViva: '#16a34a',
      corPrimariaClara: '#ecfdf5',
      corDestaque: '#f8c100',
    },
  },
  {
    nome: 'Vinho Municipal',
    cores: {
      corPrimariaEscura: '#5b0e2d',
      corPrimariaMedia: '#831843',
      corPrimariaViva: '#be185d',
      corPrimariaClara: '#fdf2f8',
      corDestaque: '#fbbf24',
    },
  },
  {
    nome: 'Petróleo',
    cores: {
      corPrimariaEscura: '#134e4a',
      corPrimariaMedia: '#0f766e',
      corPrimariaViva: '#14b8a6',
      corPrimariaClara: '#f0fdfa',
      corDestaque: '#fb923c',
    },
  },
]

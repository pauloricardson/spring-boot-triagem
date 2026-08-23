import { useEffect, useState } from 'react'
import { Painel } from '../../components/Layout'
import { api } from '../../services/api'
import { aplicarTema, PRESETES, TEMA_PADRAO, type ChaveCor, type Tema } from '../../utils/tema'

type Cores = Record<ChaveCor, string>
import { useTema } from '../../context/TemaContext'
import type { ItemNav } from '../../types'

const CAMPOS: Array<{ campo: keyof Tema; rotulo: string; descricao: string }> = [
  {
    campo: 'corPrimariaEscura',
    rotulo: 'Cor primária escura',
    descricao: 'Cabeçalho principal e rodapé',
  },
  {
    campo: 'corPrimariaMedia',
    rotulo: 'Cor primária média',
    descricao: 'Botões, barras e faixas',
  },
  {
    campo: 'corPrimariaViva',
    rotulo: 'Cor primária viva',
    descricao: 'Links, realces e itens ativos',
  },
  {
    campo: 'corPrimariaClara',
    rotulo: 'Cor primária clara (fundo)',
    descricao: 'Fundo suave de cartões e destaques',
  },
  {
    campo: 'corDestaque',
    rotulo: 'Cor de destaque',
    descricao: 'Detalhes sobre a cor primária (faixas e selos)',
  },
]

interface Props {
  nav?: ItemNav[]
}

// Configurações Gerais do sistema: identidade visual (cores predominantes).
// A pré-visualização é aplicada ao vivo enquanto o administrador escolhe.
export default function ConfiguracoesPage({ nav = [] }: Props) {
  const { recarregar } = useTema()
  const [cores, setCores] = useState<Cores>({ ...TEMA_PADRAO })
  const [municipio, setMunicipio] = useState('')
  const [uf, setUf] = useState('')
  const [tituloAba, setTituloAba] = useState('')
  const [cabecalhoDoc, setCabecalhoDoc] = useState('')
  const [urlPrincipal, setUrlPrincipal] = useState('')
  const [logoAtual, setLogoAtual] = useState<string | null>(null)
  const [salvandoLogo, setSalvandoLogo] = useState(false)
  const [msgLogo, setMsgLogo] = useState<{ tipo: 'sucesso' | 'erro'; texto: string } | null>(null)
  const [timbreAtual, setTimbreAtual] = useState<string | null>(null)
  const [salvandoTimbre, setSalvandoTimbre] = useState(false)
  const [msgTimbre, setMsgTimbre] = useState<{ tipo: 'sucesso' | 'erro'; texto: string } | null>(null)
  const [faviconAtual, setFaviconAtual] = useState<string | null>(null)
  const [salvandoFavicon, setSalvandoFavicon] = useState(false)
  const [msgFavicon, setMsgFavicon] = useState<{ tipo: 'sucesso' | 'erro'; texto: string } | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [mensagem, setMensagem] = useState<{ tipo: 'sucesso' | 'erro'; texto: string } | null>(null)
  const [temaOriginal, setTemaOriginal] = useState<Cores>({ ...TEMA_PADRAO })

  useEffect(() => {
    api<Tema>('/configuracoes/tema')
      .then((tema) => {
        const completo = { ...TEMA_PADRAO, ...limparNulos(tema) }
        setCores(completo)
        setTemaOriginal(completo)
        aplicarTema(completo)
        setLogoAtual(tema.logoUrl || null)
        setTimbreAtual(tema.timbreUrl || null)
        setFaviconAtual(tema.faviconUrl || null)
        setMunicipio(tema.municipio || '')
        setUf(tema.uf || '')
        setTituloAba(tema.tituloNavegador || '')
        setCabecalhoDoc(tema.cabecalhoDocumento || '')
        setUrlPrincipal(tema.urlPrincipal || '')
      })
      .catch(() => setMensagem({ tipo: 'erro', texto: 'Não foi possível carregar as configurações.' }))
      .finally(() => setCarregando(false))
  }, [])

  function alterar(campo: keyof Tema, valor: string) {
    const novas = { ...cores, [campo]: valor }
    setCores(novas)
    aplicarTema(novas) // pré-visualização ao vivo
    setMensagem(null)
  }

  function aplicarPreset(preset: Tema) {
    const novas = { ...TEMA_PADRAO, ...limparNulos(preset) }
    setCores(novas)
    aplicarTema(novas)
    setMensagem(null)
  }

  async function salvar() {
    setMensagem(null)
    try {
      setSalvando(true)
      await api('/configuracoes/tema', {
        method: 'PUT',
          body: {
            ...cores,
            municipio: municipio.trim() || null,
            uf: uf.trim().toUpperCase() || null,
            tituloNavegador: tituloAba.trim() || null,
            cabecalhoDocumento: cabecalhoDoc.trim() || null,
            urlPrincipal: urlPrincipal.trim().replace(/\/+$/, '') || null,
          },
      })
      recarregar()
      setTemaOriginal({ ...cores })
      setMensagem({ tipo: 'sucesso', texto: 'Identidade visual salva. As novas cores já valem para todo o sistema.' })
    } catch (err) {
      setMensagem({ tipo: 'erro', texto: err instanceof Error ? err.message : 'Falha ao salvar.' })
    } finally {
      setSalvando(false)
    }
  }

  async function enviarLogo(arquivo: File) {
    setMsgLogo(null)
    try {
      setSalvandoLogo(true)
      const dados = new FormData()
      dados.append('logo', arquivo)
      const atualizado = await api<Tema>('/configuracoes/logo', { method: 'POST', body: dados })
      setLogoAtual(atualizado.logoUrl || null)
      recarregar()
      setMsgLogo({ tipo: 'sucesso', texto: 'Logo atualizada. Ela já aparece no cabeçalho e na guia impressa.' })
    } catch (err) {
      setMsgLogo({ tipo: 'erro', texto: err instanceof Error ? err.message : 'Falha ao enviar a logo.' })
    } finally {
      setSalvandoLogo(false)
    }
  }

  async function removerLogo() {
    setMsgLogo(null)
    try {
      setSalvandoLogo(true)
      await api('/configuracoes/logo', { method: 'DELETE' })
      setLogoAtual(null)
      recarregar()
      setMsgLogo({ tipo: 'sucesso', texto: 'Logo removida. O sistema volta ao ícone padrão.' })
    } catch (err) {
      setMsgLogo({ tipo: 'erro', texto: err instanceof Error ? err.message : 'Falha ao remover a logo.' })
    } finally {
      setSalvandoLogo(false)
    }
  }

  async function enviarTimbre(arquivo: File) {
    setMsgTimbre(null)
    try {
      setSalvandoTimbre(true)
      const dados = new FormData()
      dados.append('timbre', arquivo)
      const atualizado = await api<Tema>('/configuracoes/timbre', { method: 'POST', body: dados })
      setTimbreAtual(atualizado.timbreUrl || null)
      recarregar()
      setMsgTimbre({ tipo: 'sucesso', texto: 'Timbre atualizado. Ele já aparece nos documentos impressos (guias e relatórios).' })
    } catch (err) {
      setMsgTimbre({ tipo: 'erro', texto: err instanceof Error ? err.message : 'Falha ao enviar o timbre.' })
    } finally {
      setSalvandoTimbre(false)
    }
  }

  async function removerTimbre() {
    setMsgTimbre(null)
    try {
      setSalvandoTimbre(true)
      await api('/configuracoes/timbre', { method: 'DELETE' })
      setTimbreAtual(null)
      recarregar()
      setMsgTimbre({ tipo: 'sucesso', texto: 'Timbre removido. Os documentos impressos voltam ao cabeçalho padrão.' })
    } catch (err) {
      setMsgTimbre({ tipo: 'erro', texto: err instanceof Error ? err.message : 'Falha ao remover o timbre.' })
    } finally {
      setSalvandoTimbre(false)
    }
  }

  async function enviarFavicon(arquivo: File) {
    setMsgFavicon(null)
    const nome = arquivo.name.toLowerCase()
    if (!nome.endsWith('.ico') && !nome.endsWith('.png')) {
      setMsgFavicon({ tipo: 'erro', texto: 'Formato inválido: envie um arquivo ICO ou PNG.' })
      return
    }
    try {
      setSalvandoFavicon(true)
      const dados = new FormData()
      dados.append('favicon', arquivo)
      const atualizado = await api<Tema>('/configuracoes/favicon', { method: 'POST', body: dados })
      setFaviconAtual(atualizado.faviconUrl || null)
      recarregar()
      setMsgFavicon({ tipo: 'sucesso', texto: 'Favicon atualizado. Ele já aparece na aba do navegador.' })
    } catch (err) {
      setMsgFavicon({ tipo: 'erro', texto: err instanceof Error ? err.message : 'Falha ao enviar o favicon.' })
    } finally {
      setSalvandoFavicon(false)
    }
  }

  async function removerFavicon() {
    setMsgFavicon(null)
    try {
      setSalvandoFavicon(true)
      await api('/configuracoes/favicon', { method: 'DELETE' })
      setFaviconAtual(null)
      recarregar()
      setMsgFavicon({ tipo: 'sucesso', texto: 'Favicon removido. O sistema volta ao ícone padrão.' })
    } catch (err) {
      setMsgFavicon({ tipo: 'erro', texto: err instanceof Error ? err.message : 'Falha ao remover o favicon.' })
    } finally {
      setSalvandoFavicon(false)
    }
  }

  function descartar() {
    setCores({ ...temaOriginal })
    aplicarTema(temaOriginal)
    setMensagem(null)
  }

  if (carregando) {
    return (
      <Painel titulo="Configurações Gerais" subtitulo="Identidade visual do sistema" nav={nav}>
        <div className="card">Carregando configurações...</div>
      </Painel>
    )
  }

  return (
    <Painel
      titulo="Configurações Gerais"
      subtitulo="Personalize a identidade visual do sistema para o seu município/cliente"
      nav={nav}
    >
      <div className="card">
        <div className="cabecalho-lista">
          <div>
            <h3>
              <i className="fa-solid fa-palette"></i> Cores do sistema
            </h3>
            <p style={{ fontSize: 13, color: 'var(--gov-gray-50)' }}>
              As alterações são pré-visualizadas ao vivo e valem para todos os
              usuários após salvar.
            </p>
          </div>
        </div>

        {mensagem && (
          <div className={mensagem.tipo === 'sucesso' ? 'msg-sucesso' : 'msg-erro'} style={{ marginBottom: 16 }}>
            <i className={`fa-solid ${mensagem.tipo === 'sucesso' ? 'fa-circle-check' : 'fa-circle-exclamation'}`}></i>
            <span>{mensagem.texto}</span>
          </div>
        )}

        <div className="form-group" style={{ marginBottom: 20 }}>
          <label>Temas prontos</label>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
            {PRESETES.map((preset) => (
              <button
                key={preset.nome}
                type="button"
                className="btn-secondary"
                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                onClick={() => aplicarPreset(preset.cores)}
              >
                <span
                  aria-hidden
                  style={{
                    display: 'inline-flex',
                    gap: 2,
                  }}
                >
                  {(['corPrimariaEscura', 'corPrimariaViva', 'corDestaque'] as const).map((c) => (
                    <span
                      key={c}
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: 3,
                        backgroundColor: preset.cores[c],
                        display: 'inline-block',
                      }}
                    />
                  ))}
                </span>
                {preset.nome}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            salvar()
          }}
        >
          {CAMPOS.map(({ campo, rotulo, descricao }) => (
            <div className="form-group" key={campo}>
              <label htmlFor={campo}>{rotulo}</label>
              <div style={{ fontSize: 12, color: 'var(--gov-gray-50)', marginBottom: 6 }}>{descricao}</div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input
                  type="color"
                  id={campo}
                  value={cores[campo] as string}
                  onChange={(e) => alterar(campo, e.target.value)}
                  style={{ width: 56, height: 40, padding: 2, cursor: 'pointer' }}
                  aria-label={`Seletor da ${rotulo}`}
                />
                <input
                  type="text"
                  value={cores[campo] as string}
                  onChange={(e) => alterar(campo, e.target.value)}
                  maxLength={7}
                  style={{ width: 110, fontFamily: 'monospace' }}
                  aria-label={`Código hexadecimal da ${rotulo}`}
                />
              </div>
            </div>
          ))}

          <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
            <button type="submit" className="btn-primary" disabled={salvando}>
              <i className="fa-solid fa-floppy-disk"></i>
              <span>{salvando ? 'Salvando...' : 'Salvar identidade visual'}</span>
            </button>
            <button type="button" className="btn-secondary" onClick={descartar} disabled={salvando}>
              <i className="fa-solid fa-rotate-left"></i>
              <span>Descartar alterações</span>
            </button>
          </div>
        </form>
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <div className="cabecalho-lista">
          <div>
            <h3>
              <i className="fa-solid fa-city"></i> Município, UF e aba do navegador
            </h3>
            <p style={{ fontSize: 13, color: 'var(--gov-gray-50)' }}>
              Usados para padronizar a documentação gerada pelo sistema
              (guias, relatórios e encaminhamentos).
            </p>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="municipio">Nome do município</label>
          <input
            type="text"
            id="municipio"
            value={municipio}
            onChange={(e) => setMunicipio(e.target.value)}
            maxLength={120}
            placeholder="Ex.: Iguatu"
            style={{ maxWidth: 360 }}
          />
        </div>

        <div className="form-group">
          <label htmlFor="uf">UF (sigla)</label>
          <input
            type="text"
            id="uf"
            value={uf}
            onChange={(e) => setUf(e.target.value.toUpperCase())}
            maxLength={2}
            placeholder="Ex.: CE"
            style={{ maxWidth: 80 }}
          />
        </div>

        <div className="form-group">
          <label htmlFor="titulo-aba">Nome da aba do navegador</label>
          <div style={{ fontSize: 12, color: 'var(--gov-gray-50)', marginBottom: 6 }}>
            Texto exibido na aba do navegador. Vazio usa o padrão do sistema.
          </div>
          <input
            type="text"
            id="titulo-aba"
            value={tituloAba}
            onChange={(e) => setTituloAba(e.target.value)}
            maxLength={160}
            placeholder="Ex.: Regulação Odontológica de Iguatu"
            style={{ maxWidth: 420 }}
          />
        </div>

        <div className="form-group">
          <label htmlFor="url-principal">URL principal do portal</label>
          <div style={{ fontSize: 12, color: 'var(--gov-gray-50)', marginBottom: 6 }}>
            Endereço público de acesso ao sistema, sem a última barra. Usado na
            validação de documentos (QR e link impresso nas guias) e em outras
            referências de URL nos documentos. Vazio usa o endereço atual.
          </div>
          <input
            type="text"
            id="url-principal"
            value={urlPrincipal}
            onChange={(e) => setUrlPrincipal(e.target.value)}
            maxLength={255}
            placeholder="Ex.: https://triagem-odonto.sytes.net"
            style={{ maxWidth: 420 }}
          />
        </div>

        <div className="form-group">
          <label htmlFor="cabecalho-doc">Cabeçalho dos documentos impressos</label>
          <div style={{ fontSize: 12, color: 'var(--gov-gray-50)', marginBottom: 6 }}>
            Linhas exibidas no canto direito do cabeçalho de guias e relatórios.
            Cada quebra de linha (Enter) vira uma linha no documento. Se deixar
            em branco, o bloco fica vazio no documento impresso.
          </div>
          <textarea
            id="cabecalho-doc"
            value={cabecalhoDoc}
            onChange={(e) => setCabecalhoDoc(e.target.value)}
            rows={4}
            maxLength={300}
            placeholder={'MINISTÉRIO DA SAÚDE\nESTADO DO CEARÁ\nMUNICÍPIO DE IGUATU'}
            style={{ maxWidth: 420, fontFamily: 'inherit', resize: 'vertical' }}
          />
        </div>

        <button type="button" className="btn-primary" onClick={salvar} disabled={salvando}>
          <i className="fa-solid fa-floppy-disk"></i>
          <span>{salvando ? 'Salvando...' : 'Salvar identificação'}</span>
        </button>
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <div className="cabecalho-lista">
          <div>
            <h3>
              <i className="fa-solid fa-image"></i> Logo do sistema
            </h3>
            <p style={{ fontSize: 13, color: 'var(--gov-gray-50)' }}>
              A logo ocupa toda a área da marca no cabeçalho (use uma imagem
              larga, até 420×64 px) e aparece nas telas de login e na guia
              impressa. PNG com fundo transparente fica melhor. Sem logo, o
              espaço fica vazio.
            </p>
          </div>
        </div>

        {msgLogo && (
          <div className={msgLogo.tipo === 'sucesso' ? 'msg-sucesso' : 'msg-erro'} style={{ marginBottom: 16 }}>
            <i className={`fa-solid ${msgLogo.tipo === 'sucesso' ? 'fa-circle-check' : 'fa-circle-exclamation'}`}></i>
            <span>{msgLogo.texto}</span>
          </div>
        )}

        <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap', marginBottom: 20 }}>
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: 'var(--radius-md)',
              background: 'var(--gov-gray-10)',
              border: '1px dashed var(--gov-gray-20)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {logoAtual ? (
              <img src={logoAtual} alt="Logo atual" style={{ maxWidth: 84, maxHeight: 84, objectFit: 'contain' }} />
            ) : (
              <i className="fa-solid fa-tooth" style={{ fontSize: 34, color: 'var(--gov-blue-vivid)' }}></i>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label className="btn-primary" style={{ cursor: 'pointer', width: 'fit-content' }}>
              <i className="fa-solid fa-upload"></i>
              <span>{salvandoLogo ? 'Enviando...' : 'Enviar nova logo'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                style={{ display: 'none' }}
                disabled={salvandoLogo}
                onChange={(e) => {
                  const arquivo = e.target.files?.[0]
                  e.target.value = ''
                  if (!arquivo) return
                  enviarLogo(arquivo)
                }}
              />
            </label>
            {logoAtual && (
              <button type="button" className="btn-secondary" onClick={removerLogo} disabled={salvandoLogo}>
                <i className="fa-solid fa-trash"></i>
                <span>Remover logo</span>
              </button>
            )}
            <span style={{ fontSize: 12, color: 'var(--gov-gray-50)' }}>JPG, PNG, WEBP ou GIF — até 5 MB</span>
          </div>
        </div>

      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <div className="cabecalho-lista">
          <div>
            <h3>
              <i className="fa-solid fa-building-columns"></i> Timbre da organização/instituição
            </h3>
            <p style={{ fontSize: 13, color: 'var(--gov-gray-50)' }}>
              Timbre (mastro institucional) impresso no cabeçalho dos documentos
              emitidos pelo sistema — guias de encaminhamento e relatórios.
              Use uma imagem larga com brasão/nome da instituição (ideal:
              420×100 px). PNG com fundo transparente fica melhor. Sem timbre,
              os documentos usam o cabeçalho de texto padrão.
            </p>
          </div>
        </div>

        {msgTimbre && (
          <div className={msgTimbre.tipo === 'sucesso' ? 'msg-sucesso' : 'msg-erro'} style={{ marginBottom: 16 }}>
            <i className={`fa-solid ${msgTimbre.tipo === 'sucesso' ? 'fa-circle-check' : 'fa-circle-exclamation'}`}></i>
            <span>{msgTimbre.texto}</span>
          </div>
        )}

        <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
          <div
            style={{
              width: 200,
              height: 96,
              borderRadius: 'var(--radius-md)',
              background: 'var(--gov-gray-10)',
              border: '1px dashed var(--gov-gray-20)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {timbreAtual ? (
              <img src={timbreAtual} alt="Timbre atual" style={{ maxWidth: 184, maxHeight: 84, objectFit: 'contain' }} />
            ) : (
              <span style={{ fontSize: 12, color: 'var(--gov-gray-50)', textAlign: 'center', padding: 8 }}>
                Sem timbre — documentos usam o cabeçalho padrão
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label className="btn-primary" style={{ cursor: 'pointer', width: 'fit-content' }}>
              <i className="fa-solid fa-upload"></i>
              <span>{salvandoTimbre ? 'Enviando...' : 'Enviar novo timbre'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                style={{ display: 'none' }}
                disabled={salvandoTimbre}
                onChange={(e) => {
                  const arquivo = e.target.files?.[0]
                  e.target.value = ''
                  if (!arquivo) return
                  enviarTimbre(arquivo)
                }}
              />
            </label>
            {timbreAtual && (
              <button type="button" className="btn-secondary" onClick={removerTimbre} disabled={salvandoTimbre}>
                <i className="fa-solid fa-trash"></i>
                <span>Remover timbre</span>
              </button>
            )}
            <span style={{ fontSize: 12, color: 'var(--gov-gray-50)' }}>JPG, PNG, WEBP ou GIF — até 5 MB</span>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <div className="cabecalho-lista">
          <div>
            <h3>
              <i className="fa-solid fa-window-maximize"></i> Favicon
            </h3>
            <p style={{ fontSize: 13, color: 'var(--gov-gray-50)' }}>
              Ícone exibido na aba do navegador. Aceita apenas arquivos ICO ou
              PNG (ideal: 32×32 ou 48×48 px) — até 1 MB. Sem favicon enviado,
              o sistema usa o ícone padrão.
            </p>
          </div>
        </div>

        {msgFavicon && (
          <div className={msgFavicon.tipo === 'sucesso' ? 'msg-sucesso' : 'msg-erro'} style={{ marginBottom: 16 }}>
            <i className={`fa-solid ${msgFavicon.tipo === 'sucesso' ? 'fa-circle-check' : 'fa-circle-exclamation'}`}></i>
            <span>{msgFavicon.texto}</span>
          </div>
        )}

        <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 'var(--radius-md)',
              background: 'var(--gov-gray-10)',
              border: '1px dashed var(--gov-gray-20)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {faviconAtual ? (
              <img src={faviconAtual} alt="Favicon atual" style={{ width: 32, height: 32, objectFit: 'contain' }} />
            ) : (
              <img src="/favicon.svg" alt="Favicon padrão" style={{ width: 32, height: 32 }} />
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <label className="btn-primary" style={{ cursor: 'pointer', width: 'fit-content' }}>
              <i className="fa-solid fa-upload"></i>
              <span>{salvandoFavicon ? 'Enviando...' : 'Enviar novo favicon'}</span>
              <input
                type="file"
                accept=".ico,.png"
                style={{ display: 'none' }}
                disabled={salvandoFavicon}
                onChange={(e) => {
                  const arquivo = e.target.files?.[0]
                  e.target.value = ''
                  if (!arquivo) return
                  enviarFavicon(arquivo)
                }}
              />
            </label>
            {faviconAtual && (
              <button type="button" className="btn-secondary" onClick={removerFavicon} disabled={salvandoFavicon}>
                <i className="fa-solid fa-trash"></i>
                <span>Remover favicon</span>
              </button>
            )}
            <span style={{ fontSize: 12, color: 'var(--gov-gray-50)' }}>Somente ICO ou PNG — até 1 MB</span>
          </div>
        </div>
      </div>
    </Painel>
  )
}


function limparNulos(tema: Tema): Tema {
  const limpo: Record<string, string> = {}
  for (const [chave, valor] of Object.entries(tema)) {
    if (typeof valor === 'string' && valor.trim()) limpo[chave] = valor.trim()
  }
  return limpo as Tema
}

import { useEffect, useRef, useState } from 'react'
import { Painel } from '../../components/Layout'
import { api } from '../../services/api'
import { navSistema } from './nav'

const formVazio = {
  tag: '',
  titulo: '',
  descricao: '',
  textoCompleto: '',
  ordem: 0,
}

export default function ConfiguracoesPage() {
  const nav = navSistema()
  const [slides, setSlides] = useState([])
  const [form, setForm] = useState(formVazio)
  const [arquivo, setArquivo] = useState(null)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [carregando, setCarregando] = useState(false)
  const inputArquivo = useRef(null)

  // Edição de informativo publicado
  const [slideAberto, setSlideAberto] = useState(null)
  const [formEdicao, setFormEdicao] = useState<any>({})
  const [arquivoEdicao, setArquivoEdicao] = useState(null)
  const inputArquivoEdicao = useRef(null)
  const [msgEdicao, setMsgEdicao] = useState(null)
  const [salvandoEdicao, setSalvandoEdicao] = useState(false)

  async function carregarSlides() {
    try {
      setSlides(await api('/slides'))
    } catch {
      setErro('Não foi possível carregar os informativos.')
    }
  }

  useEffect(() => {
    carregarSlides()
  }, [])

  function atualizarCampo(campo, valor) {
    setForm((atual) => ({ ...atual, [campo]: valor }))
    setErro('')
    setSucesso('')
  }

  async function handlePublicar(e) {
    e.preventDefault()
    setErro('')
    setSucesso('')

    if (!form.titulo.trim()) {
      setErro('Informe o título do informativo.')
      return
    }
    if (!arquivo) {
      setErro('Selecione uma imagem para o informativo.')
      return
    }

    const dados = new FormData()
    dados.append('tag', form.tag)
    dados.append('titulo', form.titulo)
    dados.append('descricao', form.descricao)
    dados.append('textoCompleto', form.textoCompleto)
    dados.append('ordem', String(form.ordem))
    dados.append('imagem', arquivo)

    try {
      setCarregando(true)
      await api('/slides', { method: 'POST', body: dados })
      setSucesso(
        'Informativo publicado! Ele já está aparecendo no mural da página inicial.'
      )
      setForm(formVazio)
      setArquivo(null)
      if (inputArquivo.current) inputArquivo.current.value = ''
      carregarSlides()
    } catch (err) {
      setErro(err.message)
    } finally {
      setCarregando(false)
    }
  }

  async function handleRemover(id) {
    if (!window.confirm('Remover este informativo do mural?')) return
    try {
      await api(`/slides/${id}`, { method: 'DELETE' })
      carregarSlides()
    } catch (err) {
      setErro(err.message)
    }
  }

  function abrirEdicao(slide) {
    setSlideAberto(slide)
    setFormEdicao({
      tag: slide.tag || '',
      titulo: slide.titulo || '',
      descricao: slide.descricao || '',
      textoCompleto: slide.textoCompleto || '',
      ordem: slide.ordem ?? 0,
    })
    setArquivoEdicao(null)
    if (inputArquivoEdicao.current) inputArquivoEdicao.current.value = ''
    setMsgEdicao(null)
  }

  function campoEdicao(campo, valor) {
    setFormEdicao((atual) => ({ ...atual, [campo]: valor }))
  }

  async function handleSalvarEdicao(e) {
    e.preventDefault()
    setMsgEdicao(null)

    if (!formEdicao.titulo.trim()) {
      setMsgEdicao({ tipo: 'erro', texto: 'O título do informativo é obrigatório.' })
      return
    }

    try {
      setSalvandoEdicao(true)
      const dados = new FormData()
      Object.entries(formEdicao).forEach(([campo, valor]) =>
        dados.append(campo, valor == null ? '' : String(valor))
      )
      if (arquivoEdicao) dados.append('imagem', arquivoEdicao)

      const atualizado = await api(`/slides/${slideAberto._id}`, {
        method: 'PATCH',
        body: dados,
      })
      setSlides((lista) =>
        lista.map((s) => (s._id === atualizado._id ? atualizado : s))
      )
      setSlideAberto(null)
      setSucesso('Informativo atualizado com sucesso.')
    } catch (err) {
      setMsgEdicao({ tipo: 'erro', texto: err.message })
    } finally {
      setSalvandoEdicao(false)
    }
  }

  return (
    <Painel
      titulo="Configurações do Sistema"
      subtitulo="Ajustes gerais do sistema, como o mural informativo da página inicial"
      nav={nav}
    >
      <div className="card">
        <h3>
          <i className="fa-solid fa-thumbtack"></i> Mural Informativo
        </h3>
        <p className="card-sub">
          Publique imagens e informativos que aparecem na página inicial do
          sistema. A imagem é enviada e guardada no sistema de arquivos da
          aplicação. Recomendamos imagens horizontais (ex.: 1200x600).
        </p>

        {erro && (
          <div className="msg-erro">
            <i className="fa-solid fa-circle-exclamation"></i>
            <span>{erro}</span>
          </div>
        )}
        {sucesso && (
          <div className="msg-sucesso">
            <i className="fa-solid fa-circle-check"></i>
            <span>{sucesso}</span>
          </div>
        )}

        <form onSubmit={handlePublicar} noValidate>
          <h4 className="form-titulo">
            <i className="fa-solid fa-circle-plus"></i> Novo informativo
          </h4>

          <div className="form-group">
            <label>Imagem do informativo</label>
            <label className="upload-box" htmlFor="imagemSlide">
              <i className="fa-solid fa-cloud-arrow-up"></i>
              {arquivo ? (
                <p className="arquivo-escolhido">
                  <i className="fa-solid fa-file-image"></i> {arquivo.name}
                </p>
              ) : (
                <p>
                  Clique para selecionar a imagem (JPG, PNG, WEBP ou GIF — máx.
                  5 MB)
                </p>
              )}
              <input
                ref={inputArquivo}
                type="file"
                id="imagemSlide"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => {
                  setArquivo(e.target.files[0] || null)
                  setErro('')
                  setSucesso('')
                }}
              />
            </label>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="tagSlide">Etiqueta (categoria)</label>
              <div className="input-box">
                <i className="fa-solid fa-tag input-icon"></i>
                <input
                  type="text"
                  id="tagSlide"
                  placeholder="Ex.: Regulação Municipal"
                  value={form.tag}
                  onChange={(e) => atualizarCampo('tag', e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="ordemSlide">Ordem de exibição</label>
              <div className="input-box">
                <i className="fa-solid fa-list-ol input-icon"></i>
                <input
                  type="number"
                  id="ordemSlide"
                  min={0}
                  value={form.ordem}
                  onChange={(e) => atualizarCampo('ordem', e.target.value)}
                />
              </div>
            </div>

            <div className="form-group full">
              <label htmlFor="tituloSlide">Título do informativo *</label>
              <div className="input-box">
                <i className="fa-solid fa-heading input-icon"></i>
                <input
                  type="text"
                  id="tituloSlide"
                  placeholder="Ex.: Acompanhe seu Agendamento para o CEO"
                  value={form.titulo}
                  onChange={(e) => atualizarCampo('titulo', e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group full">
              <label htmlFor="descricaoSlide">Descrição</label>
              <textarea
                className="form-control"
                id="descricaoSlide"
                placeholder="Texto de apoio que aparece abaixo do título no mural"
                value={form.descricao}
                onChange={(e) => atualizarCampo('descricao', e.target.value)}
              />
            </div>

            <div className="form-group full">
              <label htmlFor="textoCompletoSlide">
                Texto complementar (opcional)
              </label>
              <textarea
                className="form-control"
                id="textoCompletoSlide"
                rows={5}
                placeholder="Comunicado completo para o cidadão..."
                value={form.textoCompleto}
                onChange={(e) => atualizarCampo('textoCompleto', e.target.value)}
              />
              <p className="form-hint">
                Se preenchido, o informativo exibirá um botão{' '}
                <strong>"Veja mais..."</strong> no mural da página inicial, que
                abre o texto completo em uma tela.
              </p>
            </div>
          </div>

          <div className="form-botoes">
            <button
              type="submit"
              className="btn-consultar"
              disabled={carregando}
            >
              <i className="fa-solid fa-paper-plane"></i>
              <span>
                {carregando ? 'Publicando...' : 'Publicar na página inicial'}
              </span>
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <h3>
          <i className="fa-solid fa-images"></i> Informativos publicados
        </h3>
        <p className="card-sub">
          {slides.length} informativo(s) no mural da página inicial.
        </p>

        {slides.length === 0 ? (
          <div className="notice-badge">
            <i className="fa-solid fa-circle-info"></i>
            <span>
              Nenhum informativo publicado. A página inicial está exibindo os
              slides padrão do sistema.
            </span>
          </div>
        ) : (
          <div className="slides-lista">
            {slides.map((slide) => (
              <div className="slide-item" key={slide._id}>
                <div
                  className="slide-item-thumb"
                  style={{ backgroundImage: `url('${slide.imagem}')` }}
                ></div>
                <div className="slide-item-info">
                  {slide.tag && <span className="slide-tag">{slide.tag}</span>}
                  <h4>{slide.titulo}</h4>
                  {slide.descricao && <p>{slide.descricao}</p>}
                  {slide.textoCompleto && (
                    <span className="badge-veja-mais">
                      <i className="fa-solid fa-circle-info"></i>
                      Tem texto complementar ("Veja mais...")
                    </span>
                  )}
                </div>
                <div className="slide-item-acoes">
                  <button
                    className="btn-link"
                    onClick={() => abrirEdicao(slide)}
                  >
                    <i className="fa-solid fa-pen"></i>
                    <span>Editar</span>
                  </button>
                  <button
                    className="btn-excluir"
                    onClick={() => handleRemover(slide._id)}
                  >
                    <i className="fa-solid fa-trash"></i>
                    <span>Remover</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Popup de edição do informativo */}
      <div
        className={`modal-overlay ${slideAberto ? 'aberto' : ''}`}
        onClick={(e) => {
          if ((e.target as HTMLElement).classList.contains('modal-overlay')) {
            setSlideAberto(null)
          }
        }}
      >
        {slideAberto && (
          <div className="modal-content" style={{ maxWidth: 560 }}>
            <div className="modal-header">
              <h3>
                <i className="fa-solid fa-pen"></i> Editar informativo
              </h3>
              <button
                className="modal-close"
                onClick={() => setSlideAberto(null)}
              >
                &times;
              </button>
            </div>
            <div className="modal-body">
              {msgEdicao && (
                <div className={`msg-${msgEdicao.tipo}`}>
                  <i
                    className={`fa-solid ${msgEdicao.tipo === 'sucesso' ? 'fa-circle-check' : 'fa-circle-exclamation'}`}
                  ></i>
                  <span>{msgEdicao.texto}</span>
                </div>
              )}

              <form onSubmit={handleSalvarEdicao} noValidate>
                <div className="form-group">
                  <label>Trocar imagem (opcional)</label>
                  <label className="upload-box" htmlFor="imagemSlideEdicao">
                    <i className="fa-solid fa-cloud-arrow-up"></i>
                    {arquivoEdicao ? (
                      <p className="arquivo-escolhido">
                        <i className="fa-solid fa-file-image"></i>{' '}
                        {arquivoEdicao.name}
                      </p>
                    ) : (
                      <p>
                        Mantém a imagem atual — clique para enviar outra (JPG,
                        PNG, WEBP ou GIF — máx. 5 MB)
                      </p>
                    )}
                    <input
                      ref={inputArquivoEdicao}
                      type="file"
                      id="imagemSlideEdicao"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={(e) =>
                        setArquivoEdicao(e.target.files[0] || null)
                      }
                    />
                  </label>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="edTag">Etiqueta (categoria)</label>
                    <div className="input-box">
                      <i className="fa-solid fa-tag input-icon"></i>
                      <input
                        type="text"
                        id="edTag"
                        value={formEdicao.tag}
                        onChange={(e) => campoEdicao('tag', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="edOrdem">Ordem de exibição</label>
                    <div className="input-box">
                      <i className="fa-solid fa-list-ol input-icon"></i>
                      <input
                        type="number"
                        id="edOrdem"
                        min={0}
                        value={formEdicao.ordem}
                        onChange={(e) => campoEdicao('ordem', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-group full">
                    <label htmlFor="edTitulo">Título do informativo *</label>
                    <div className="input-box">
                      <i className="fa-solid fa-heading input-icon"></i>
                      <input
                        type="text"
                        id="edTitulo"
                        value={formEdicao.titulo}
                        onChange={(e) => campoEdicao('titulo', e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group full">
                    <label htmlFor="edDescricao">Descrição</label>
                    <textarea
                      className="form-control"
                      id="edDescricao"
                      value={formEdicao.descricao}
                      onChange={(e) =>
                        campoEdicao('descricao', e.target.value)
                      }
                    />
                  </div>

                  <div className="form-group full">
                    <label htmlFor="edTextoCompleto">
                      Texto complementar (opcional)
                    </label>
                    <textarea
                      className="form-control"
                      id="edTextoCompleto"
                      rows={4}
                      value={formEdicao.textoCompleto}
                      onChange={(e) =>
                        campoEdicao('textoCompleto', e.target.value)
                      }
                    />
                  </div>
                </div>

                <div className="form-botoes">
                  <button
                    type="submit"
                    className="btn-consultar"
                    disabled={salvandoEdicao}
                  >
                    <i className="fa-solid fa-floppy-disk"></i>
                    <span>{salvandoEdicao ? 'Salvando...' : 'Salvar'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-secundario"
                    onClick={() => setSlideAberto(null)}
                  >
                    <i className="fa-solid fa-ban"></i>
                    <span>Cancelar</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Painel>
  )
}

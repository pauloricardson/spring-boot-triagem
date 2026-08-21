import { useEffect, useState } from 'react'
import { Painel } from '../../components/Layout'
import { api } from '../../services/api'
import { navCadastro } from './nav'

const formVazio = { texto: '', pontos: '' }

export default function TriagemPage() {
  const [perguntas, setPerguntas] = useState([])
  const [form, setForm] = useState(formVazio)
  const [mostrandoForm, setMostrandoForm] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [carregando, setCarregando] = useState(false)

  // Popup de edição da pergunta (texto e pontuação)
  const [perguntaAberta, setPerguntaAberta] = useState(null)
  const [formEdicao, setFormEdicao] = useState<any>({})
  const [msgModal, setMsgModal] = useState(null)
  const [salvandoModal, setSalvandoModal] = useState(false)

  // Seleção em massa para excluir/ocultar/exibir
  const [selecionadas, setSelecionadas] = useState([])

  // Arrastar-e-soltar para reordenar as perguntas
  const [arrastandoId, setArrastandoId] = useState(null)
  const [sobreId, setSobreId] = useState(null)
  // Só a alça inicia o arrasto — se a linha toda for arrastável,
  // os cliques no checkbox e nos botões param de funcionar
  const [arrastoLiberado, setArrastoLiberado] = useState(false)

  // Metodologia de classificação de risco (sensível: oculta e editável)
  const [metodologiaAberta, setMetodologiaAberta] = useState(false)
  const [regras, setRegras] = useState([])
  const [confirmarAberto, setConfirmarAberto] = useState(false)
  const [palavraConfirmacao, setPalavraConfirmacao] = useState('')
  const [erroMetodologia, setErroMetodologia] = useState('')
  const [msgMetodologia, setMsgMetodologia] = useState(null)
  const [salvandoMetodologia, setSalvandoMetodologia] = useState(false)

  async function carregarPerguntas() {
    try {
      setPerguntas(await api('/perguntas'))
    } catch {
      setErro('Não foi possível carregar as perguntas do formulário.')
    }
  }

  async function carregarMetodologia() {
    try {
      const config = await api('/classificacao-risco')
      setRegras(config.regras)
    } catch {
      setErroMetodologia('Não foi possível carregar a classificação de risco.')
    }
  }

  useEffect(() => {
    carregarPerguntas()
    carregarMetodologia()
  }, [])

  function atualizarRegra(indice, campo, valor) {
    setRegras((atual) =>
      atual.map((r, i) => (i === indice ? { ...r, [campo]: valor } : r))
    )
  }

  async function handleSalvarMetodologia(e) {
    e.preventDefault()
    setMsgMetodologia(null)

    if (palavraConfirmacao.trim().toUpperCase() !== 'DENTISTA') {
      setMsgMetodologia(null)
      setErroMetodologia(
        'Digite a palavra DENTISTA exatamente para confirmar a alteração.'
      )
      return
    }

    try {
      setSalvandoMetodologia(true)
      const config = await api('/classificacao-risco', {
        method: 'PUT',
        body: { regras },
      })
      setRegras(config.regras)
      setConfirmarAberto(false)
      setPalavraConfirmacao('')
      setErroMetodologia('')
      setMsgMetodologia({
        tipo: 'sucesso',
        texto: 'Metodologia de classificação atualizada com sucesso.',
      })
    } catch (err) {
      setErroMetodologia(err.message)
    } finally {
      setSalvandoMetodologia(false)
    }
  }

  function atualizarCampo(campo, valor) {
    setForm((atual) => ({ ...atual, [campo]: valor }))
    setErro('')
  }

  async function handleCadastrar(e) {
    e.preventDefault()
    setErro('')
    setSucesso('')

    if (!form.texto.trim()) {
      setErro('Informe o texto da pergunta.')
      return
    }
    if (form.pontos === '' || Number(form.pontos) < 0) {
      setErro('Informe a pontuação da pergunta (maior ou igual a zero).')
      return
    }

    try {
      setCarregando(true)
      await api('/perguntas', { method: 'POST', body: form })
      setSucesso('Pergunta adicionada ao formulário de triagem!')
      setForm(formVazio)
      setMostrandoForm(false)
      carregarPerguntas()
    } catch (err) {
      setErro(err.message)
    } finally {
      setCarregando(false)
    }
  }

  function abrirPergunta(p) {
    setPerguntaAberta(p)
    setFormEdicao({
      texto: p.texto || '',
      pontos: String(p.pontos ?? ''),
    })
    setMsgModal(null)
  }

  function alternarSelecao(id) {
    setSelecionadas((atual) =>
      atual.includes(id)
        ? atual.filter((s) => s !== id)
        : [...atual, id]
    )
  }

  function alternarTodas() {
    if (selecionadas.length === perguntas.length) {
      setSelecionadas([])
    } else {
      setSelecionadas(perguntas.map((p) => p._id))
    }
  }

  async function handleAcaoEmMassa(acao) {
    const total = selecionadas.length
    if (total === 0) return

    const verbo =
      acao === 'excluir'
        ? `excluir ${total} pergunta(s)`
        : acao === 'ocultar'
          ? `ocultar ${total} pergunta(s)`
          : `exibir ${total} pergunta(s)`
    if (!window.confirm(`Deseja realmente ${verbo}?`)) return

    try {
      for (const id of selecionadas) {
        if (acao === 'excluir') {
          await api(`/perguntas/${id}`, { method: 'DELETE' })
        } else if (acao === 'ocultar' || acao === 'exibir') {
          const pergunta = perguntas.find((p) => p._id === id)
          const deveAtivar = acao === 'exibir'
          if ((pergunta.ativo ?? true) !== deveAtivar) {
            await api(`/perguntas/${id}/ativo`, { method: 'PATCH' })
          }
        }
      }

      if (acao === 'excluir') {
        setSucesso(`${total} pergunta(s) excluída(s) com sucesso.`)
      } else {
        setSucesso(
          `${total} pergunta(s) ${acao === 'ocultar' ? 'ocultada(s)' : 'exibida(s)'} com sucesso.`
        )
      }
      setSelecionadas([])
      carregarPerguntas()
    } catch (err) {
      setErro(err.message)
    }
  }

  async function handleSalvarEdicao(e) {
    e.preventDefault()
    setMsgModal(null)

    if (!formEdicao.texto.trim()) {
      setMsgModal({ tipo: 'erro', texto: 'Informe o texto da pergunta.' })
      return
    }
    if (formEdicao.pontos === '' || Number(formEdicao.pontos) < 0) {
      setMsgModal({ tipo: 'erro', texto: 'Informe uma pontuação válida.' })
      return
    }

    try {
      setSalvandoModal(true)
      const atualizada = await api(`/perguntas/${perguntaAberta._id}`, {
        method: 'PATCH',
        body: formEdicao,
      })
      setPerguntas((lista) =>
        lista.map((p) => (p._id === atualizada._id ? atualizada : p))
      )
      setPerguntaAberta(null)
      setSucesso('Pergunta atualizada com sucesso.')
    } catch (err) {
      setMsgModal({ tipo: 'erro', texto: err.message })
    } finally {
      setSalvandoModal(false)
    }
  }

  function moverPara(indiceDestino) {
    if (!arrastandoId) return
    const lista = [...perguntas]
    const indiceOrigem = lista.findIndex((p) => p._id === arrastandoId)
    if (indiceOrigem === -1 || indiceOrigem === indiceDestino) return

    const [removida] = lista.splice(indiceOrigem, 1)
    lista.splice(indiceDestino, 0, removida)
    setPerguntas(lista)

    api('/perguntas/ordem', {
      method: 'PUT',
      body: { ordem: lista.map((p) => p._id) },
    })
      .then((ordenadas) => setPerguntas(ordenadas))
      .catch(() => {
        setErro('Não foi possível salvar a nova ordem das perguntas.')
        carregarPerguntas()
      })
  }

  function campoEdicao(campo, valor) {
    setFormEdicao((atual) => ({ ...atual, [campo]: valor }))
  }

  return (
    <Painel
      titulo="Formulário de Triagem"
      subtitulo="Gerencie as perguntas e pontuações do protocolo de classificação de risco"
      nav={navCadastro}
    >
      <div className="card">
        <div className="cabecalho-lista">
          <div>
            <h3>
              <i className="fa-solid fa-clipboard-question"></i> Perguntas do
              protocolo
            </h3>
            <p className="card-sub">
              {perguntas.length} pergunta(s) no formulário. Cada resposta "Sim"
              soma os pontos da pergunta ao escore total do paciente.
            </p>
          </div>
          {mostrandoForm ? (
            <button
              className="btn-secundario"
              onClick={() => {
                setMostrandoForm(false)
                setForm(formVazio)
                setErro('')
              }}
            >
              <i className="fa-solid fa-xmark"></i>
              <span>Fechar cadastro</span>
            </button>
          ) : (
            <button
              className="btn-consultar"
              onClick={() => setMostrandoForm(true)}
            >
              <i className="fa-solid fa-plus"></i>
              <span>Adicionar pergunta</span>
            </button>
          )}
        </div>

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

        {mostrandoForm && (
          <form onSubmit={handleCadastrar} noValidate>
            <h4 className="form-titulo">
              <i className="fa-solid fa-plus"></i> Nova pergunta
            </h4>

            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="pontosPergunta">Pontos (resposta "Sim") *</label>
                <div className="input-box">
                  <i className="fa-solid fa-star-half-stroke input-icon"></i>
                  <input
                    type="number"
                    id="pontosPergunta"
                    min={0}
                    step={1}
                    placeholder="Ex.: 8"
                    value={form.pontos}
                    onChange={(e) => atualizarCampo('pontos', e.target.value)}
                    required
                  />
                </div>
                <p className="form-hint">
                  Qualquer valor inteiro maior ou igual a zero.
                </p>
              </div>

              <div className="form-group full">
                <label htmlFor="textoPergunta">Texto da pergunta *</label>
                <div className="input-box">
                  <i className="fa-solid fa-circle-question input-icon"></i>
                  <input
                    type="text"
                    id="textoPergunta"
                    placeholder="Ex.: Sente dor ao beber água, comer ou mastigar?"
                    value={form.texto}
                    onChange={(e) => atualizarCampo('texto', e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="form-botoes">
              <button
                type="submit"
                className="btn-consultar"
                disabled={carregando}
              >
                <i className="fa-solid fa-plus"></i>
                <span>{carregando ? 'Adicionando...' : 'Adicionar pergunta'}</span>
              </button>
              <button
                type="button"
                className="btn-secundario"
                onClick={() => {
                  setMostrandoForm(false)
                  setForm(formVazio)
                }}
              >
                <i className="fa-solid fa-ban"></i>
                <span>Cancelar</span>
              </button>
            </div>
          </form>
        )}

        <div className="tabela-wrap">
          {selecionadas.length > 0 && (
            <div className="msg-sucesso" style={{ background: 'var(--gov-blue-light)', marginBottom: 14 }}>
              <i className="fa-solid fa-check-double"></i>
              <span>
                {selecionadas.length} pergunta(s) selecionada(s).
              </span>
              <button
                className="btn-secundario"
                style={{ marginLeft: 12 }}
                onClick={() => handleAcaoEmMassa('exibir')}
              >
                <i className="fa-solid fa-eye"></i>
                <span>Exibir</span>
              </button>
              <button
                className="btn-secundario"
                onClick={() => handleAcaoEmMassa('ocultar')}
              >
                <i className="fa-solid fa-eye-slash"></i>
                <span>Ocultar</span>
              </button>
              <button
                className="btn-secundario"
                style={{ color: '#b91c1c' }}
                onClick={() => handleAcaoEmMassa('excluir')}
              >
                <i className="fa-solid fa-trash"></i>
                <span>Excluir</span>
              </button>
            </div>
          )}

          <table className="tabela">
            <thead>
              <tr>
                <th style={{ width: 1 }}>
                  <input
                    type="checkbox"
                    aria-label="Selecionar todas"
                    checked={
                      perguntas.length > 0 &&
                      selecionadas.length === perguntas.length
                    }
                    onChange={alternarTodas}
                  />
                </th>
                <th>Pergunta</th>
                <th>Pontos</th>
                <th>Situação</th>
                <th style={{ textAlign: 'center', width: 1, whiteSpace: 'nowrap' }}>
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {perguntas.map((p, indice) => (
                <tr
                  key={p._id}
                  draggable={arrastoLiberado}
                  onDragStart={() => setArrastandoId(p._id)}
                  onDragEnd={() => {
                    setArrastandoId(null)
                    setSobreId(null)
                    setArrastoLiberado(false)
                  }}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setSobreId(p._id)
                  }}
                  onDragLeave={() => setSobreId((atual) => (atual === p._id ? null : atual))}
                  onDrop={(e) => {
                    e.preventDefault()
                    setSobreId(null)
                    moverPara(indice)
                  }}
                  className={[
                    p.ativo ? undefined : 'linha-inativa',
                    arrastandoId === p._id ? 'linha-arrastando' : undefined,
                    sobreId === p._id && arrastandoId !== p._id
                      ? 'linha-alvo'
                      : undefined,
                  ]
                    .filter(Boolean)
                    .join(' ') || undefined}
                  title="Arraste para reordenar"
                >
                  <td>
                    <i
                      className="fa-solid fa-grip-lines alca-arraste"
                      onMouseDown={() => setArrastoLiberado(true)}
                      onMouseUp={() => setArrastoLiberado(false)}
                    ></i>
                    <input
                      type="checkbox"
                      aria-label={`Selecionar ${p.texto}`}
                      checked={selecionadas.includes(p._id)}
                      onChange={() => alternarSelecao(p._id)}
                    />
                  </td>
                  <td>{p.texto}</td>
                  <td>
                    <span className="badge-papel gestor">{p.pontos}</span>
                  </td>
                  <td>
                    <span className={`badge-papel ${p.ativo ? 'ok' : 'pendente'}`}>
                      {p.ativo ? 'Exibida' : 'Oculta'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button className="btn-link" onClick={() => abrirPergunta(p)}>
                      <i className="fa-solid fa-pen"></i>
                      <span>Editar</span>
                    </button>
                  </td>
                </tr>
              ))}
              {perguntas.length === 0 && (
                <tr>
                  <td colSpan={5}>
                    Nenhuma pergunta cadastrada no formulário.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Metodologia de classificação: seção sensível, oculta por padrão */}
      <div className="card card-atencao">
        <div className="cabecalho-lista">
          <div>
            <h3>
              <i className="fa-solid fa-triangle-exclamation"></i> Metodologia de
              classificação de risco
            </h3>
            <p className="card-sub">
              Define como o escore da triagem é convertido em urgência e fila.
              Alterações exigem confirmação.
            </p>
          </div>
          <button
            className="btn-secundario"
            onClick={() => setMetodologiaAberta((v) => !v)}
          >
            <i
              className={`fa-solid ${metodologiaAberta ? 'fa-chevron-up' : 'fa-chevron-down'}`}
            ></i>
            <span>{metodologiaAberta ? 'Ocultar' : 'Expandir'}</span>
          </button>
        </div>

        {metodologiaAberta && (
          <>
            {erroMetodologia && (
              <div className="msg-erro">
                <i className="fa-solid fa-circle-exclamation"></i>
                <span>{erroMetodologia}</span>
              </div>
            )}
            {msgMetodologia && (
              <div className={`msg-${msgMetodologia.tipo}`}>
                <i
                  className={`fa-solid ${msgMetodologia.tipo === 'sucesso' ? 'fa-circle-check' : 'fa-circle-exclamation'}`}
                ></i>
                <span>{msgMetodologia.texto}</span>
              </div>
            )}

            <div className="tabela-wrap">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Escore mínimo</th>
                    <th>Classificação (título)</th>
                    <th>Nível</th>
                    <th>Tempo de espera</th>
                    <th>Fila</th>
                  </tr>
                </thead>
                <tbody>
                  {regras.map((r, i) => (
                    <tr key={i}>
                      <td>
                        <div className="input-box">
                          <input
                            type="number"
                            min={0}
                            value={r.minimo}
                            onChange={(e) =>
                              atualizarRegra(i, 'minimo', e.target.value)
                            }
                            aria-label="Escore mínimo"
                          />
                        </div>
                      </td>
                      <td>
                        <div className="input-box">
                          <input
                            type="text"
                            value={r.titulo}
                            onChange={(e) =>
                              atualizarRegra(i, 'titulo', e.target.value)
                            }
                            aria-label="Título da classificação"
                          />
                        </div>
                      </td>
                      <td>
                        <div className="input-box">
                          <input
                            type="text"
                            value={r.nivel}
                            onChange={(e) =>
                              atualizarRegra(i, 'nivel', e.target.value)
                            }
                            aria-label="Nível de risco"
                          />
                        </div>
                      </td>
                      <td>
                        <div className="input-box">
                          <input
                            type="text"
                            value={r.tempo}
                            onChange={(e) =>
                              atualizarRegra(i, 'tempo', e.target.value)
                            }
                            aria-label="Tempo de espera"
                          />
                        </div>
                      </td>
                      <td>
                        <div className="input-box">
                          <input
                            type="text"
                            value={r.fila}
                            onChange={(e) =>
                              atualizarRegra(i, 'fila', e.target.value)
                            }
                            aria-label="Fila"
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="form-botoes">
              <button
                className="btn-consultar"
                onClick={() => {
                  setConfirmarAberto(true)
                  setPalavraConfirmacao('')
                }}
              >
                <i className="fa-solid fa-floppy-disk"></i>
                <span>Salvar metodologia</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Confirmação sensível: digitar DENTISTA para salvar alterações */}
      <div
        className={`modal-overlay ${confirmarAberto ? 'aberto' : ''}`}
        onClick={(e) => {
          if ((e.target as HTMLElement).classList.contains('modal-overlay')) {
            setConfirmarAberto(false)
          }
        }}
      >
        {confirmarAberto && (
          <div className="modal-content">
            <div className="modal-header">
              <h3>
                <i className="fa-solid fa-triangle-exclamation"></i> Confirmar
                alteração da metodologia
              </h3>
              <button
                className="modal-close"
                onClick={() => setConfirmarAberto(false)}
              >
                &times;
              </button>
            </div>
            <div className="modal-body">
              <p className="card-sub">
                A metodologia de classificação de risco afeta diretamente a
                triagem dos pacientes. Para confirmar a alteração, digite a
                palavra <strong>DENTISTA</strong> no campo abaixo.
              </p>
              <form onSubmit={handleSalvarMetodologia} noValidate>
                <div className="form-group">
                  <label htmlFor="confirmacaoPalavra">Confirmação *</label>
                  <div className="input-box">
                    <i className="fa-solid fa-key input-icon"></i>
                    <input
                      type="text"
                      id="confirmacaoPalavra"
                      placeholder="Digite DENTISTA"
                      autoComplete="off"
                      value={palavraConfirmacao}
                      onChange={(e) => setPalavraConfirmacao(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="form-botoes">
                  <button
                    type="submit"
                    className="btn-consultar"
                    disabled={salvandoMetodologia}
                  >
                    <i className="fa-solid fa-check"></i>
                    <span>
                      {salvandoMetodologia
                        ? 'Salvando...'
                        : 'Confirmar e salvar'}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn-secundario"
                    onClick={() => setConfirmarAberto(false)}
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

      {/* Popup de gestão da pergunta */}
      <div
        className={`modal-overlay ${perguntaAberta ? 'aberto' : ''}`}
        onClick={(e) => {
          if ((e.target as HTMLElement).classList.contains('modal-overlay')) {
            setPerguntaAberta(null)
          }
        }}
      >
        {perguntaAberta && (
          <div className="modal-content">
            <div className="modal-header">
              <h3>
                <i className="fa-solid fa-pen"></i> Editar pergunta
              </h3>
              <button
                className="modal-close"
                onClick={() => setPerguntaAberta(null)}
              >
                &times;
              </button>
            </div>
            <div className="modal-body">
              {msgModal && (
                <div className={`msg-${msgModal.tipo}`}>
                  <i
                    className={`fa-solid ${msgModal.tipo === 'sucesso' ? 'fa-circle-check' : 'fa-circle-exclamation'}`}
                  ></i>
                  <span>{msgModal.texto}</span>
                </div>
              )}

              <form onSubmit={handleSalvarEdicao} noValidate>
                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="edPontos">Pontos (resposta "Sim") *</label>
                    <div className="input-box">
                      <i className="fa-solid fa-star-half-stroke input-icon"></i>
                      <input
                        type="number"
                        id="edPontos"
                        min={0}
                        step={1}
                        value={formEdicao.pontos}
                        onChange={(e) => campoEdicao('pontos', e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group full">
                    <label htmlFor="edTexto">Texto da pergunta *</label>
                    <div className="input-box">
                      <i className="fa-solid fa-circle-question input-icon"></i>
                      <input
                        type="text"
                        id="edTexto"
                        value={formEdicao.texto}
                        onChange={(e) => campoEdicao('texto', e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </div>

                  <div className="form-botoes">
                    <button
                      type="submit"
                      className="btn-consultar"
                      disabled={salvandoModal}
                    >
                      <i className="fa-solid fa-floppy-disk"></i>
                      <span>{salvandoModal ? 'Salvando...' : 'Salvar'}</span>
                    </button>
                    <button
                      type="button"
                      className="btn-secundario"
                      onClick={() => setPerguntaAberta(null)}
                    >
                      <i className="fa-solid fa-xmark"></i>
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

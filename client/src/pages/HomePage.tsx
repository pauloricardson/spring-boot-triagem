import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { maskCPF, isValidCPF } from '../utils/cpf'
import { formatarData } from '../utils/data'

const rotuloStatus = {
  encaminhado: 'Encaminhado',
  agendado: 'Agendado',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
}

const classeStatus = {
  encaminhado: 'encaminhado',
  agendado: 'agendado',
  concluido: 'concluido',
  cancelado: 'cancelado',
}

const situacaoStatus = {
  encaminhado: 'Encaminhamento recebido pela regulação municipal. Aguarde o agendamento da consulta.',
  agendado: 'Consulta agendada. Compareça no local na data e no horário marcados.',
  concluido: 'Atendimento concluído.',
  cancelado: 'Encaminhamento cancelado. Procure a unidade de saúde para nova orientação.',
}

/** Data e hora por extenso, ex.: 01/09/2026 às 10:30. */
function formatarDataHora(valor) {
  const data = valor ? new Date(valor) : null
  if (!data || Number.isNaN(data.getTime())) return '—'
  const dataFmt = data.toLocaleDateString('pt-BR')
  const hora = String(data.getHours()).padStart(2, '0')
  const minuto = String(data.getMinutes()).padStart(2, '0')
  return `${dataFmt} às ${hora}:${minuto}`
}

export default function HomePage() {
  const [slides, setSlides] = useState([])
  const [indice, setIndice] = useState(0)
  const [slideAberto, setSlideAberto] = useState(null)

  const [cpf, setCpf] = useState('')
  const [nascimento, setNascimento] = useState('')
  const [consultando, setConsultando] = useState(false)
  const [erroConsulta, setErroConsulta] = useState('')
  const [guias, setGuias] = useState([])
  const [resultadoAberto, setResultadoAberto] = useState(false)

  // Carrega os informativos publicados pelo gestor
  useEffect(() => {
    api('/slides')
      .then((dados) => {
        if (Array.isArray(dados)) {
          setSlides(dados)
          setIndice(0)
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (slides.length < 2) return
    const timer = setInterval(() => {
      setIndice((atual) => (atual + 1) % slides.length)
    }, 5500)
    return () => clearInterval(timer)
  }, [slides.length])

  function trocarSlide(direcao) {
    setIndice(
      (atual) => (atual + direcao + slides.length) % slides.length
    )
  }

  function consultarAndamento(e) {
    e.preventDefault()
    setErroConsulta('')
    if (!isValidCPF(cpf)) {
      setErroConsulta('Informe um CPF válido.')
      return
    }
    if (!nascimento) {
      setErroConsulta('Informe a data de nascimento.')
      return
    }
    setConsultando(true)
    api(
      `/validacao/andamento?cpf=${encodeURIComponent(cpf)}&dataNascimento=${nascimento}`
    )
      .then((lista) => {
        // O servidor já devolve ordenado por data/hora (mais recente primeiro)
        setGuias(Array.isArray(lista) ? lista : [])
        setResultadoAberto(true)
      })
      .catch((err) => setErroConsulta(err.message || 'Não foi possível consultar.'))
      .finally(() => setConsultando(false))
  }

  return (
    <div className="container">
      <div className={`main-top-grid${slides.length === 0 ? ' sem-mural' : ''}`}>
        {slides.length > 0 && (
        <div className="top-column">
          <div className="section-header-title">
            <i className="fa-solid fa-bullhorn"></i>
            <h2>Informativos e Comunicação</h2>
          </div>

          <div className="carousel-card">
            <div className="carousel-box">
              {slides.map((slide, i) => (
                <div
                  key={slide.id || i}
                  className={`slide ${i === indice ? 'active' : ''}`}
                  style={{
                    backgroundImage: `linear-gradient(rgba(0,0,0,0.15), rgba(0,0,0,0.55)), url('${slide.imagem}')`,
                  }}
                >
                  {i === indice && (
                    <div className="slide-content">
                      {slide.tag && <span className="slide-tag">{slide.tag}</span>}
                      <h3>{slide.titulo}</h3>
                      {slide.descricao && <p>{slide.descricao}</p>}
                      {slide.textoCompleto && (
                        <button
                          className="btn-veja-mais"
                          onClick={() => setSlideAberto(slide)}
                        >
                          <span>Veja mais...</span>
                          <i className="fa-solid fa-arrow-right"></i>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {slides.length > 1 && (
                <>
                  <button
                    className="carousel-btn prev"
                    onClick={() => trocarSlide(-1)}
                    aria-label="Slide anterior"
                  >
                    <i className="fa-solid fa-chevron-left"></i>
                  </button>
                  <button
                    className="carousel-btn next"
                    onClick={() => trocarSlide(1)}
                    aria-label="Próximo slide"
                  >
                    <i className="fa-solid fa-chevron-right"></i>
                  </button>
                  <div className="indicators">
                    {slides.map((_, i) => (
                      <button
                        key={i}
                        className={`dot ${i === indice ? 'active' : ''}`}
                        onClick={() => setIndice(i)}
                        aria-label={`Ir para o slide ${i + 1}`}
                      ></button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        )}

        <div className="top-column">
          <div className="section-header-title">
            <i className="fa-solid fa-magnifying-glass"></i>
            <h2>Consulta do Paciente</h2>
          </div>

          <div className="card-consulta">
            <div className="card-consulta-header">
              <i
                className="fa-solid fa-id-card"
                style={{ fontSize: '22px' }}
              ></i>
              <div>
                <h3>Situação do Encaminhamento</h3>
                <p>Consulte a data e horário agendados pela regulação</p>
              </div>
            </div>

            <div className="card-consulta-body">
              <form onSubmit={consultarAndamento}>
                <div className="form-group">
                  <label htmlFor="cpf">CPF do Paciente</label>
                  <div className="input-box">
                    <i className="fa-solid fa-user input-icon"></i>
                    <input
                      type="text"
                      id="cpf"
                      placeholder="000.000.000-00"
                      maxLength={14}
                      value={cpf}
                      onChange={(e) => setCpf(maskCPF(e.target.value))}
                      required
                    />
                  </div>
                  <p className="form-hint">
                    Informe os 11 dígitos do CPF do paciente.
                  </p>
                </div>

                <div className="form-group">
                  <label htmlFor="nascimento">Data de Nascimento</label>
                  <div className="input-box">
                    <i className="fa-solid fa-calendar-days input-icon"></i>
                    <input
                      type="date"
                      id="nascimento"
                      value={nascimento}
                      onChange={(e) => setNascimento(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {erroConsulta && (
                  <p
                    className="form-hint"
                    style={{ color: 'var(--gov-red)', fontWeight: 600 }}
                  >
                    {erroConsulta}
                  </p>
                )}

                <button
                  type="submit"
                  className="btn-consultar"
                  disabled={consultando}
                >
                  <i className="fa-solid fa-magnifying-glass"></i>
                  <span>{consultando ? 'Consultando...' : 'Verificar Situação'}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      <div className="bottom-sections-grid">
        <div className="workflow-card">
          <div className="section-header-title">
            <i className="fa-solid fa-diagram-project"></i>
            <h3>Como funciona o fluxo de encaminhamento?</h3>
          </div>

          <div className="workflow-steps">
            <div className="workflow-step">
              <div className="step-num">1</div>
              <div className="step-info">
                <h4>Atendimento Inicial no PSF / UBS</h4>
                <p>
                  O paciente passa por consulta com o cirurgião-dentista no
                  posto de saúde do seu bairro para avaliação da necessidade
                  especializada.
                </p>
              </div>
            </div>

            <div className="workflow-step">
              <div className="step-num">2</div>
              <div className="step-info">
                <h4>Emissão da Guia de Referência</h4>
                <p>
                  O profissional preenche a guia com os dados obrigatórios do
                  paciente (Nome, Nascimento, CPF, ACS, Telefone e Endereço),
                  dados do dentista (Nome, CRO/CE e PSF), classificação de
                  risco e o motivo do encaminhamento.
                </p>
              </div>
            </div>

            <div className="workflow-step">
              <div className="step-num">3</div>
              <div className="step-info">
                <h4>Regulação e Agendamento na Secretaria</h4>
                <p>
                  O gestor na Secretaria de Saúde analisa as referências no
                  sistema, define a data e o horário do atendimento no CEO e
                  disponibiliza a consulta para o cidadão.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="docs-card">
          <div className="section-header-title">
            <i className="fa-solid fa-clipboard-check"></i>
            <h3>O que levar no dia da consulta?</h3>
          </div>

          <ul className="doc-list">
            <li>
              <i className="fa-solid fa-circle-check"></i>
              <span>
                <strong>Encaminhamento do Dentista:</strong> Guia de
                referência preenchida na UBS.
              </span>
            </li>
            <li>
              <i className="fa-solid fa-circle-check"></i>
              <span>
                <strong>Comprovante de Agendamento:</strong> Emitido pela
                Secretaria ou consultado no sistema.
              </span>
            </li>
            <li>
              <i className="fa-solid fa-circle-check"></i>
              <span>
                <strong>Documento Oficial com foto</strong> (RG ou CNH) e{' '}
                <strong>CPF</strong>.
              </span>
            </li>
            <li>
              <i className="fa-solid fa-circle-check"></i>
              <span>
                <strong>Exames anteriores</strong> (radiografias/laudos), se
                houver.
              </span>
            </li>
          </ul>

          <div className="alert-box">
            <i className="fa-solid fa-clock"></i>
            <span>
              <strong>Importante:</strong> Compareça no local na{' '}
              <strong>data e horário marcados</strong>.
            </span>
          </div>
        </div>
      </div>

      {/* Resultado da consulta do paciente em popup */}
      <div
        className={`modal-overlay ${resultadoAberto ? 'aberto' : ''}`}
        onClick={(e) => {
          if ((e.target as HTMLElement).classList.contains('modal-overlay')) {
            setResultadoAberto(false)
          }
        }}
      >
        <div className="modal-content">
          <div className="modal-header">
            <h3>
              <i className="fa-solid fa-id-card"></i> Situação do
              Encaminhamento
            </h3>
            <button
              className="modal-close"
              onClick={() => setResultadoAberto(false)}
            >
              &times;
            </button>
          </div>
          <div className="modal-body">
            {guias.length === 0 ? (
              <div className="resultado-box" style={{ boxShadow: 'none' }}>
                <div className="resultado-item">
                  Nenhum encaminhamento encontrado para os dados informados.
                </div>
              </div>
            ) : (
              guias.map((g, i) => (
                <div
                  key={i}
                  className="resultado-box"
                  style={{ boxShadow: 'none', marginBottom: 10 }}
                >
                  <div className="resultado-header">
                    <h4>
                      Encaminhamento {g.especialidade ? `— ${g.especialidade}` : ''}
                    </h4>
                    <span className={`badge-papel ${classeStatus[g.status] || 'encaminhado'}`}>
                      {rotuloStatus[g.status] || g.status}
                    </span>
                  </div>
                  {g.dataAgendamento && (
                    <div
                      className="resultado-item"
                      style={{ fontSize: '14px', fontWeight: 700 }}
                    >
                      <i className="fa-solid fa-calendar-check"></i>{' '}
                      Consulta: {formatarDataHora(g.dataAgendamento)}
                    </div>
                  )}
                  {g.riscoFila && (
                    <div className="fila-card">
                      <div className="fila-card-topo">
                        <i className="fa-solid fa-users"></i>
                        <span>Fila de espera</span>
                        <span className="fila-badge">
                          {g.riscoFila} · {g.riscoTitulo}
                        </span>
                      </div>

                      <div className="fila-posicao">
                        <div className="fila-posicao-numero">
                          <span className="valor">{g.posicaoFila}º</span>
                          <span className="rotulo">de {g.totalFila}</span>
                        </div>
                        <div className="fila-posicao-texto">
                          {g.posicaoFila === 1 ? (
                            <span className="fila-proximo">
                              <i className="fa-solid fa-circle-check"></i>
                              Você é o próximo a ser agendado
                            </span>
                          ) : (
                            <span>
                              <strong>{g.posicaoFila - 1}</strong>{' '}
                              {g.posicaoFila - 1 === 1
                                ? 'pessoa está'
                                : 'pessoas estão'}{' '}
                              na sua frente para o agendamento
                            </span>
                          )}
                          <span>
                            Classificação de risco:{' '}
                            <strong>{g.riscoNivel}</strong>
                          </span>
                        </div>
                      </div>

                      <div className="fila-barra">
                        <div
                          className="preenchimento"
                          style={{
                            width: `${
                              g.totalFila > 0
                                ? Math.round((g.posicaoFila / g.totalFila) * 100)
                                : 100
                            }%`,
                          }}
                        ></div>
                      </div>

                      <div className="fila-meta">
                        {g.riscoTempo && (
                          <span>
                            <i className="fa-regular fa-clock"></i>
                            Prazo de referência: <strong>{g.riscoTempo}</strong>
                          </span>
                        )}
                        <span>
                          <i className="fa-solid fa-list-ol"></i>
                          Ordem de chegada na fila
                        </span>
                      </div>
                    </div>
                  )}
                  <div className="resultado-item">
                    <strong>Situação:</strong> <span>{situacaoStatus[g.status] || ''}</span>
                  </div>
                  <div className="resultado-item">
                    <strong>Paciente:</strong> {g.paciente} ({g.cpf})
                  </div>
                  <div className="resultado-item">
                    <strong>Emitido em:</strong> {formatarDataHora(g.dataEmissao)}
                  </div>
                  {g.local && (
                    <div className="resultado-item">
                      <strong>Local de emissão:</strong> {g.local}
                    </div>
                  )}
                </div>
              ))
            )}
            <button
              className="btn-login"
              style={{ backgroundColor: 'var(--gov-blue-dark)', width: '100%' }}
              onClick={() => setResultadoAberto(false)}
            >
              <i className="fa-solid fa-xmark"></i>
              <span>Fechar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Texto completo do informativo (quando o gestor habilitou) */}
      <div
        className={`modal-overlay ${slideAberto ? 'aberto' : ''}`}
        onClick={(e) => {
          if ((e.target as HTMLElement).classList.contains('modal-overlay')) {
            setSlideAberto(null)
          }
        }}
      >
        {slideAberto && (
          <div className="modal-content modal-informativo">
            <div className="modal-header">
              <h3>
                <i className="fa-solid fa-bullhorn"></i>
                <span>{slideAberto.titulo}</span>
              </h3>
              <button
                className="modal-close"
                onClick={() => setSlideAberto(null)}
                aria-label="Fechar"
              >
                <i className="fa-solid fa-xmark"></i>
              </button>
            </div>
            <div className="modal-body">
              {slideAberto.tag && (
                <span className="slide-tag" style={{ marginBottom: 10 }}>
                  {slideAberto.tag}
                </span>
              )}
              {slideAberto.descricao && (
                <p className="informativo-resumo">{slideAberto.descricao}</p>
              )}
              <div className="informativo-texto">
                {slideAberto.textoCompleto}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

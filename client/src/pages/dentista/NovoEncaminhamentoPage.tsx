import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Painel } from '../../components/Layout'
import GuiaEncaminhamento from '../../components/GuiaEncaminhamento'
import { api } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { maskCPF, isValidCPF, onlyDigits } from '../../utils/cpf'
import { maskTelefone } from '../../utils/telefone'

const formVazio = {
  nome: '',
  cpf: '',
  sexo: '',
  dataNascimento: '',
  telefone: '',
  nomeMae: '',
  municipioNascimento: '',
  endereco: '',
  email: '',
  agenteSaude: '',
}

// Estados da identificação: 'aguardando' (CPF incompleto), 'buscando',
// 'cadastrado' (existe, campos bloqueados), 'novo' (precisa cadastrar)
export default function NovoEncaminhamentoPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [form, setForm] = useState(formVazio)
  const [situacao, setSituacao] = useState('aguardando')
  const [pacienteId, setPacienteId] = useState(null)
  const [editando, setEditando] = useState(false)
  const [cpfInvalido, setCpfInvalido] = useState(false)

  const [etapa, setEtapa] = useState(1)
  // Box de seção aberta no momento: 'paciente' | 'dados' | 'triagem' | null
  const [secaoAberta, setSecaoAberta] = useState('paciente')
  const [especialidades, setEspecialidades] = useState([])
  const [formEnc, setFormEnc] = useState({
    especialidade: '',
    motivo: '',
    hipoteseDiagnostico: '',
    observacoes: '',
  })

  // Etapa 3 — triagem: perguntas ativas do gestor, uma por vez
  const [perguntas, setPerguntas] = useState([])
  const [perguntaAtual, setPerguntaAtual] = useState(0)
  const [respostas, setRespostas] = useState([])

  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [salvando, setSalvando] = useState(false)

  // Guia exibida ao concluir: encaminhamento criado + dados para impressão
  const [guia, setGuia] = useState(null)
  const [regrasClassificacao, setRegrasClassificacao] = useState([])
  const [unidadeDentista, setUnidadeDentista] = useState(null)

  useEffect(() => {
    api('/especialidades')
      .then(setEspecialidades)
      .catch(() => {})
  }, [])

  // Ao entrar na etapa 3, carrega apenas as perguntas ativas (já vem ordenadas)
  useEffect(() => {
    if (etapa === 3 && perguntas.length === 0) {
      api('/perguntas')
        .then((lista) =>
          setPerguntas(lista.filter((p) => p.ativo !== false))
        )
        .catch(() => setErro('Não foi possível carregar as perguntas de triagem.'))
    }
  }, [etapa, perguntas.length])

  function atualizarCampo(campo, valor) {
    setForm((atual) => ({ ...atual, [campo]: valor }))
    setErro('')
  }

  async function identificarPaciente(cpfMascarado) {
    const cpf = onlyDigits(cpfMascarado)
    if (cpf.length !== 11) return
    if (!isValidCPF(cpf)) {
      setCpfInvalido(true)
      setSituacao('aguardando')
      setAviso('')
      return
    }

    setCpfInvalido(false)
    setSituacao('buscando')
    setAviso('')
    try {
      const resp = await api(`/pacientes/cpf/${cpf}`)
      if (resp.encontrado) {
        const p = resp.paciente
        setForm({
          nome: p.nome,
          cpf: maskCPF(p.cpf),
          sexo: p.sexo,
          dataNascimento: p.dataNascimento?.slice(0, 10) || '',
          telefone: maskTelefone(p.telefone),
          nomeMae: p.nomeMae,
          municipioNascimento: p.municipioNascimento,
          endereco: p.endereco || '',
          email: p.email || '',
          agenteSaude: p.agenteSaude || '',
        })
        setPacienteId(p._id)
        setEditando(false)
        setSituacao('cadastrado')
        setAviso('Paciente já cadastrado no sistema.')
      } else {
        setForm({ ...formVazio, cpf: maskCPF(cpf) })
        setPacienteId(null)
        setSituacao('novo')
        setAviso('Paciente não cadastrado. Preencha os dados abaixo para cadastrá-lo.')
      }
    } catch (err) {
      setSituacao('aguardando')
      setErro(err.message)
    }
  }

  function validarFormPaciente() {
    if (!form.nome.trim()) return 'Informe o nome do paciente.'
    if (!isValidCPF(form.cpf)) return 'CPF inválido. Verifique os dígitos digitados.'
    if (!form.sexo) return 'Selecione o sexo do paciente.'
    if (!form.dataNascimento) return 'Informe a data de nascimento.'
    if (!form.telefone.trim()) return 'Informe o telefone/WhatsApp.'
    if (!form.nomeMae.trim()) return 'Informe o nome da mãe.'
    if (!form.municipioNascimento.trim()) return 'Informe o município de nascimento.'
    return ''
  }

  async function salvarPaciente(e) {
    e.preventDefault()
    setErro('')
    const problema = validarFormPaciente()
    if (problema) {
      setErro(problema)
      return
    }

    const corpo = {
      nome: form.nome,
      cpf: onlyDigits(form.cpf),
      sexo: form.sexo,
      dataNascimento: form.dataNascimento,
      telefone: form.telefone,
      nomeMae: form.nomeMae,
      municipioNascimento: form.municipioNascimento,
      endereco: form.endereco,
      email: form.email,
      agenteSaude: form.agenteSaude,
    }

    try {
      setSalvando(true)
      const paciente = situacao === 'cadastrado'
        ? await api(`/pacientes/${pacienteId}`, { method: 'PUT', body: corpo })
        : await api('/pacientes', { method: 'POST', body: corpo })
      setPacienteId(paciente._id)
      setSituacao('cadastrado')
      setEditando(false)
      setAviso('')
      setEtapa(2)
      setSecaoAberta('dados')
    } catch (err) {
      setErro(err.message)
    } finally {
      setSalvando(false)
    }
  }

  function prosseguirSemEditar() {
    setErro('')
    const problema = validarFormPaciente()
    if (problema) {
      setErro(problema)
      setEditando(true)
      return
    }
    setEtapa(2)
    setSecaoAberta('dados')
  }

  async function concluirEncaminhamento() {
    setErro('')

    try {
      setSalvando(true)
      const novo = await api('/encaminhamentos', {
        method: 'POST',
        body: {
          pacienteId,
          especialidade: formEnc.especialidade,
          motivo: formEnc.motivo,
          hipoteseDiagnostico: formEnc.hipoteseDiagnostico,
          observacoes: formEnc.observacoes,
          triagem: respostas.map((r) => ({
            perguntaId: r.perguntaId,
            resposta: r.resposta,
          })),
        },
      })

      // Busca a metodologia de classificação de risco e a unidade do
      // dentista para preencher a guia que será impressa
      const [classificacao, unidade] = await Promise.all([
        api('/classificacao-risco').catch(() => null),
        api('/unidades/minha').catch(() => null),
      ])

      setRegrasClassificacao(classificacao?.regras || [])
      setUnidadeDentista(unidade || null)
      setGuia(novo)
    } catch (err) {
      setErro(err.message)
    } finally {
      setSalvando(false)
    }
  }

  function fecharGuia() {
    setGuia(null)
    navigate('/dentista/encaminhamentos')
  }

  function avancarParaTriagem(e) {
    e.preventDefault()
    setErro('')

    if (!formEnc.especialidade) {
      setErro('Selecione a especialidade de destino.')
      return
    }
    if (!formEnc.motivo.trim()) {
      setErro('Informe o motivo do encaminhamento.')
      return
    }
    if (!formEnc.hipoteseDiagnostico.trim()) {
      setErro('Informe a hipótese/diagnóstico (CID10).')
      return
    }

    setPerguntaAtual(0)
    setRespostas([])
    setEtapa(3)
    setSecaoAberta('triagem')
  }

  // Registra a resposta (sim/não) e avança para a próxima pergunta;
  // na última, a box fecha e o resumo com "Concluir" é exibido
  function responder(resposta) {
    const pergunta = perguntas[perguntaAtual]
    setRespostas((atual) => [
      ...atual,
      { perguntaId: pergunta._id, texto: pergunta.texto, resposta },
    ])
    setPerguntaAtual((atual) => atual + 1)
    if (perguntaAtual + 1 >= perguntas.length) {
      setSecaoAberta(null)
    }
  }

  function voltarPergunta() {
    setErro('')
    if (perguntaAtual === 0) {
      setEtapa(2)
      setSecaoAberta('dados')
      return
    }
    setPerguntaAtual((atual) => atual - 1)
    setRespostas((atual) => atual.slice(0, -1))
  }

  // Refaz a triagem do zero (reabre a box de perguntas)
  function refazerTriagem() {
    setPerguntaAtual(0)
    setRespostas([])
    setSecaoAberta('triagem')
  }

  const camposBloqueados =
    situacao === 'cadastrado' && !editando

  // Progresso das seções — cada box fecha ao ser concluída
  const pacienteOk = etapa >= 2
  const dadosOk = etapa >= 3
  const triagemOk = perguntas.length === 0 || respostas.length >= perguntas.length
  const prontoParaConcluir = pacienteOk && dadosOk && triagemOk

  const nomeEspecialidade = especialidades.find(
    (esp) => esp._id === formEnc.especialidade
  )?.nome

  return (
    <Painel
      titulo="Novo Encaminhamento"
      subtitulo="Emissão de guia de referência para o paciente"
      acao={
        !guia ? (
          <button
            type="button"
            className="btn-cancelar"
            disabled={salvando}
            onClick={() => {
              const emAndamento =
                etapa > 1 || situacao !== 'aguardando' || Object.values(form).some((v) => v)
              if (
                !emAndamento ||
                window.confirm(
                  'Cancelar o encaminhamento? Os dados preenchidos serão perdidos.'
                )
              ) {
                navigate('/dentista/encaminhamentos')
              }
            }}
          >
            <i className="fa-solid fa-ban"></i>
            <span>Cancelar</span>
          </button>
        ) : null
      }
    >
      {erro && (
        <div className="msg-erro">
          <i className="fa-solid fa-circle-exclamation"></i>
          <span>{erro}</span>
        </div>
      )}
      {aviso && situacao === 'cadastrado' && secaoAberta === 'paciente' && (
        <div className="msg-sucesso">
          <i className="fa-solid fa-circle-check"></i>
          <span>{aviso}</span>
        </div>
      )}
      {aviso && situacao === 'novo' && secaoAberta === 'paciente' && (
        <div className="msg-erro" style={{ background: '#fef9c3', color: '#854d0e' }}>
          <i className="fa-solid fa-circle-info"></i>
          <span>{aviso}</span>
        </div>
      )}

      {/* Box 1 — Identificação e cadastro do paciente (aberta) */}
      {!guia && secaoAberta === 'paciente' && (
        <form onSubmit={salvarPaciente} noValidate>
          <div className="card">
            <h3>
              <i className="fa-solid fa-id-card"></i> Identificação do Paciente
            </h3>
            <p className="card-sub">
              Digite o CPF do paciente: o sistema verifica automaticamente se
              ele já está cadastrado.
            </p>

            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="cpf">CPF do Paciente *</label>
                <div className="input-box">
                  <i className="fa-solid fa-id-card input-icon"></i>
                  <input
                    type="text"
                    id="cpf"
                    placeholder="000.000.000-00"
                    maxLength={14}
                    autoComplete="off"
                    className={cpfInvalido ? 'is-invalid' : ''}
                    value={form.cpf}
                      onChange={(e) => {
                      const mascarado = maskCPF(e.target.value)
                      atualizarCampo('cpf', mascarado)
                      identificarPaciente(mascarado)
                    }}
                    disabled={situacao === 'buscando' || situacao === 'cadastrado'}
                    required
                  />
                  {situacao === 'buscando' && (
                    <i
                      className="fa-solid fa-spinner fa-spin input-icon"
                      style={{ right: 12, left: 'auto' }}
                    ></i>
                  )}
                </div>
                {cpfInvalido && (
                  <div className="error-message">
                    CPF inválido. Verifique os dígitos digitados.
                  </div>
                )}
                {situacao === 'cadastrado' && (
                  <button
                    type="button"
                    className="btn-link"
                    style={{ marginTop: 6 }}
                    onClick={() => {
                      setForm(formVazio)
                      setPacienteId(null)
                      setSituacao('aguardando')
                      setEditando(false)
                      setAviso('')
                      setErro('')
                    }}
                  >
                    <i className="fa-solid fa-rotate-left"></i>
                    <span>Buscar outro paciente</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {(situacao === 'cadastrado' || situacao === 'novo') && (
            <div className="card">
              <h3>
                <i className="fa-solid fa-user"></i>{' '}
                {situacao === 'cadastrado'
                  ? 'Dados do Paciente'
                  : 'Cadastro do Paciente'}
              </h3>
              {camposBloqueados && (
                <p className="card-sub">
                  Os campos foram preenchidos com o cadastro existente e estão
                  bloqueados.
                </p>
              )}

              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="nome">Nome completo *</label>
                  <div className="input-box">
                    <i className="fa-solid fa-user input-icon"></i>
                    <input
                      type="text"
                      id="nome"
                      placeholder="Nome completo do paciente"
                      value={form.nome}
                      onChange={(e) => atualizarCampo('nome', e.target.value)}
                      disabled={camposBloqueados}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="sexo">Sexo *</label>
                  <div className="input-box">
                    <i className="fa-solid fa-venus-mars input-icon"></i>
                    <select
                      id="sexo"
                      value={form.sexo}
                      onChange={(e) => atualizarCampo('sexo', e.target.value)}
                      disabled={camposBloqueados}
                    >
                      <option value="">Selecione...</option>
                      <option value="feminino">Feminino</option>
                      <option value="masculino">Masculino</option>
                      <option value="nao_informar">Não informar</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="dataNascimento">Data de Nascimento *</label>
                  <div className="input-box">
                    <i className="fa-solid fa-calendar input-icon"></i>
                    <input
                      type="date"
                      id="dataNascimento"
                      value={form.dataNascimento}
                      onChange={(e) =>
                        atualizarCampo('dataNascimento', e.target.value)
                      }
                      disabled={camposBloqueados}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="telefone">Telefone/WhatsApp *</label>
                  <div className="input-box">
                    <i className="fa-brands fa-whatsapp input-icon"></i>
                    <input
                      type="tel"
                      id="telefone"
                      placeholder="(88) 99999-9999"
                      value={form.telefone}
                      onChange={(e) => atualizarCampo('telefone', maskTelefone(e.target.value))}
                      disabled={camposBloqueados}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="nomeMae">Nome da Mãe *</label>
                  <div className="input-box">
                    <i className="fa-solid fa-user-tag input-icon"></i>
                    <input
                      type="text"
                      id="nomeMae"
                      placeholder="Nome completo da mãe"
                      value={form.nomeMae}
                      onChange={(e) => atualizarCampo('nomeMae', e.target.value)}
                      disabled={camposBloqueados}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="municipioNascimento">
                    Município/UF de Nascimento *
                  </label>
                  <div className="input-box">
                    <i className="fa-solid fa-city input-icon"></i>
                    <input
                      type="text"
                      id="municipioNascimento"
                      placeholder="Ex.: Iguatu / CE"
                      value={form.municipioNascimento}
                      onChange={(e) =>
                        atualizarCampo('municipioNascimento', e.target.value)
                      }
                      disabled={camposBloqueados}
                    />
                  </div>
                </div>

                <div className="form-group full">
                  <label htmlFor="endereco">Endereço</label>
                  <div className="input-box">
                    <i className="fa-solid fa-location-dot input-icon"></i>
                    <input
                      type="text"
                      id="endereco"
                      placeholder="Rua, número, bairro, cidade"
                      value={form.endereco}
                      onChange={(e) => atualizarCampo('endereco', e.target.value)}
                      disabled={camposBloqueados}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="email">E-mail (opcional)</label>
                  <div className="input-box">
                    <i className="fa-solid fa-envelope input-icon"></i>
                    <input
                      type="email"
                      id="email"
                      placeholder="exemplo@email.com"
                      value={form.email}
                      onChange={(e) => atualizarCampo('email', e.target.value)}
                      disabled={camposBloqueados}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="agenteSaude">Agente de Saúde (ACS)</label>
                  <div className="input-box">
                    <i className="fa-solid fa-user-nurse input-icon"></i>
                    <input
                      type="text"
                      id="agenteSaude"
                      placeholder="Nome da ACS responsável"
                      value={form.agenteSaude}
                      onChange={(e) => atualizarCampo('agenteSaude', e.target.value)}
                      disabled={camposBloqueados}
                    />
                  </div>
                </div>
              </div>

              <div className="form-botoes">
                {/* O botão de submit fica sempre na segunda posição: se ele
                    substituísse o "Editar cadastro" durante o clique, o
                    navegador ativaria o submit no mesmo clique (mouse-up
                    sobre o novo botão) e fecharia a box acidentalmente */}
                {situacao === 'cadastrado' && !editando && (
                  <button
                    type="button"
                    className="btn-secundario"
                    onClick={() => setEditando(true)}
                  >
                    <i className="fa-solid fa-pen"></i>
                    <span>Editar cadastro</span>
                  </button>
                )}
                {situacao === 'cadastrado' && !editando ? (
                  <button
                    type="button"
                    className="btn-consultar"
                    onClick={prosseguirSemEditar}
                  >
                    <i className="fa-solid fa-arrow-right"></i>
                    <span>Prosseguir</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="btn-consultar"
                    disabled={salvando}
                  >
                    <i className="fa-solid fa-floppy-disk"></i>
                    <span>
                      {salvando
                        ? 'Salvando...'
                        : situacao === 'cadastrado'
                          ? 'Salvar alterações e prosseguir'
                          : 'Salvar cadastro e prosseguir'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}
        </form>
      )}

      {/* Box 1 — fechada: resumo do paciente */}
      {!guia && secaoAberta !== 'paciente' && pacienteOk && (
        <div className="card">
          <div className="cabecalho-lista">
            <div>
              <h3>
                <i
                  className="fa-solid fa-circle-check"
                  style={{ color: 'var(--gov-accent-yellow, #f8c100)' }}
                ></i>{' '}
                Identificação do Paciente
              </h3>
              <p className="card-sub" style={{ marginBottom: 0 }}>
                <strong>{form.nome}</strong> · CPF {form.cpf}
              </p>
            </div>
            <button
              type="button"
              className="btn-secundario"
              onClick={() => setSecaoAberta('paciente')}
            >
              <i className="fa-solid fa-pen"></i>
              <span>Alterar paciente</span>
            </button>
          </div>
        </div>
      )}

      {/* Box 2 — Dados do encaminhamento (aberta) */}
      {!guia && secaoAberta === 'dados' && pacienteOk && (
        <form onSubmit={avancarParaTriagem} noValidate>
          <div className="card">
            <button
              type="button"
              className="btn-secundario"
              style={{ marginBottom: 12 }}
              onClick={() => setSecaoAberta('paciente')}
              disabled={salvando}
            >
              <i className="fa-solid fa-arrow-left"></i>
              <span>Voltar</span>
            </button>
            <h3>
              <i className="fa-solid fa-stethoscope"></i> Dados do Encaminhamento
            </h3>
            <p className="card-sub">
              Preencha as informações específicas da guia de referência.
            </p>

            <div className="form-grid">
              <div className="form-group full">
                <label htmlFor="especialidade">Especialidade *</label>
                <div className="input-box">
                  <i className="fa-solid fa-tooth input-icon"></i>
                  <select
                    id="especialidade"
                    value={formEnc.especialidade}
                    onChange={(e) =>
                      setFormEnc((atual) => ({
                        ...atual,
                        especialidade: e.target.value,
                      }))
                    }
                  >
                    <option value="">Selecione a especialidade...</option>
                    {especialidades.map((esp) => (
                      <option key={esp._id} value={esp._id}>
                        {esp.nome} — {esp.descricao}
                      </option>
                    ))}
                  </select>
                </div>
                {especialidades.length === 0 && (
                  <p className="form-hint">
                    Nenhuma especialidade cadastrada. Solicite ao gestor o
                    cadastro das especialidades.
                  </p>
                )}
              </div>

              <div className="form-group full">
                <label htmlFor="motivo">Motivo do Encaminhamento *</label>
                <div className="input-box">
                  <i className="fa-solid fa-comment-medical input-icon"></i>
                  <input
                    type="text"
                    id="motivo"
                    placeholder="Ex.: Urgência, Extração, Endodontia..."
                    value={formEnc.motivo}
                    onChange={(e) =>
                      setFormEnc((atual) => ({
                        ...atual,
                        motivo: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="form-group full">
                <label htmlFor="hipoteseDiagnostico">
                  Hipótese / Diagnóstico (CID10) *
                </label>
                <div className="input-box">
                  <i className="fa-solid fa-notes-medical input-icon"></i>
                  <input
                    type="text"
                    id="hipoteseDiagnostico"
                    placeholder="Ex.: K02.1 — Cárie da dentina"
                    value={formEnc.hipoteseDiagnostico}
                    onChange={(e) =>
                      setFormEnc((atual) => ({
                        ...atual,
                        hipoteseDiagnostico: e.target.value,
                      }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="form-group full">
                <label htmlFor="observacoes">Observações (opcional)</label>
                <div className="input-box">
                  <i className="fa-solid fa-pen input-icon"></i>
                  <input
                    type="text"
                    id="observacoes"
                    placeholder="Informações complementares sobre o caso"
                    value={formEnc.observacoes}
                    onChange={(e) =>
                      setFormEnc((atual) => ({
                        ...atual,
                        observacoes: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            <div className="form-botoes">
              <button
                type="submit"
                className="btn-consultar"
                disabled={salvando}
              >
                <i className="fa-solid fa-arrow-right"></i>
                <span>Prosseguir para Triagem</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Box 2 — fechada: resumo dos dados do encaminhamento */}
      {!guia && secaoAberta !== 'dados' && dadosOk && (
        <div className="card">
          <div className="cabecalho-lista">
            <div>
              <h3>
                <i
                  className="fa-solid fa-circle-check"
                  style={{ color: 'var(--gov-accent-yellow, #f8c100)' }}
                ></i>{' '}
                Dados do Encaminhamento
              </h3>
              <p className="card-sub" style={{ marginBottom: 0 }}>
                {nomeEspecialidade || 'Especialidade'} · Motivo:{' '}
                <strong>{formEnc.motivo}</strong>
                {formEnc.hipoteseDiagnostico
                  ? ` · CID10: ${formEnc.hipoteseDiagnostico}`
                  : ''}
              </p>
            </div>
            <button
              type="button"
              className="btn-secundario"
              onClick={() => setSecaoAberta('dados')}
            >
              <i className="fa-solid fa-pen"></i>
              <span>Alterar dados</span>
            </button>
          </div>
        </div>
      )}

      {/* Box 3 — Triagem: uma pergunta por vez (aberta) */}
      {!guia && secaoAberta === 'triagem' && dadosOk && (
        <div className="card">
          {perguntaAtual < perguntas.length && (
            <button
              type="button"
              className="btn-secundario"
              style={{ marginBottom: 12 }}
              onClick={voltarPergunta}
            >
              <i className="fa-solid fa-arrow-left"></i>
              <span>Voltar</span>
            </button>
          )}
          <h3>
            <i className="fa-solid fa-clipboard-question"></i> Triagem do
            Paciente
          </h3>
          <p className="card-sub">
            Responda o questionário de triagem para concluir o encaminhamento.
          </p>

          {/* Barra de progresso */}
          {perguntas.length > 0 && (
            <div
              style={{
                height: 8,
                borderRadius: 4,
                background: '#e2e8f0',
                marginBottom: 8,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  borderRadius: 4,
                  background: '#1351b4',
                  width: `${Math.min(100, (perguntaAtual / perguntas.length) * 100)}%`,
                  transition: 'width 0.3s',
                }}
              />
            </div>
          )}
          {perguntas.length > 0 && perguntaAtual < perguntas.length && (
            <p
              className="card-sub"
              style={{ display: 'flex', justifyContent: 'flex-end' }}
            >
              Pergunta {perguntaAtual + 1} de {perguntas.length}
            </p>
          )}

          {perguntaAtual < perguntas.length ? (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <h4
                style={{
                  fontSize: '1.15rem',
                  marginBottom: 24,
                  lineHeight: 1.4,
                }}
              >
                {perguntas[perguntaAtual]?.texto}
              </h4>

              <div
                style={{
                  display: 'flex',
                  gap: 16,
                  justifyContent: 'center',
                }}
              >
                <button
                  type="button"
                  className="btn-consultar"
                  style={{ width: 160, justifyContent: 'center' }}
                  onClick={() => responder('sim')}
                >
                  <i className="fa-solid fa-check"></i>
                  <span>Sim</span>
                </button>
                <button
                  type="button"
                  className="btn-secundario"
                  style={{ width: 160, justifyContent: 'center' }}
                  onClick={() => responder('nao')}
                >
                  <i className="fa-solid fa-xmark"></i>
                  <span>Não</span>
                </button>
              </div>
            </div>
          ) : perguntas.length > 0 ? (
            /* Reaberta após concluir — permite refazer ou voltar ao resumo */
            <>
              <div className="notice-badge" style={{ marginBottom: 16 }}>
                <i className="fa-solid fa-circle-check"></i>
                <span>Triagem já respondida.</span>
              </div>
              <div className="form-botoes" style={{ justifyContent: 'center' }}>
                <button
                  type="button"
                  className="btn-secundario"
                  onClick={() => setSecaoAberta(null)}
                >
                  <i className="fa-solid fa-arrow-left"></i>
                  <span>Voltar ao resumo</span>
                </button>
              </div>
            </>
          ) : (
            <div className="notice-badge">
              <i className="fa-solid fa-circle-info"></i>
              <span>
                Nenhuma pergunta de triagem configurada pelo gestor.
              </span>
            </div>
          )}

          {perguntas.length === 0 && (
            <div className="form-botoes" style={{ marginTop: 16 }}>
              <button
                type="button"
                className="btn-consultar"
                onClick={concluirEncaminhamento}
                disabled={salvando}
              >
                <i className="fa-solid fa-check"></i>
                <span>
                  {salvando ? 'Concluindo...' : 'Concluir Encaminhamento'}
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Box 3 — fechada: resumo da triagem + conclusão do encaminhamento */}
      {!guia && prontoParaConcluir && secaoAberta === null && (
        <div className="card">
          <div className="notice-badge" style={{ marginBottom: 16 }}>
            <i className="fa-solid fa-circle-check"></i>
            <span>
              Triagem concluída. Revise as respostas e conclua o
              encaminhamento.
            </span>
          </div>

          {perguntas.length > 0 && (
            <div className="tabela-wrap" style={{ marginBottom: 16 }}>
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Pergunta</th>
                    <th style={{ textAlign: 'center', width: 120 }}>
                      Resposta
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {respostas.map((r) => (
                    <tr key={r.perguntaId}>
                      <td>{r.texto}</td>
                      <td style={{ textAlign: 'center' }}>
                        {r.resposta === 'sim' ? (
                          <span className="badge-papel ok">Sim</span>
                        ) : (
                          <span className="badge-papel">Não</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="form-botoes">
            <button
              type="button"
              className="btn-secundario"
              onClick={refazerTriagem}
              disabled={salvando}
            >
              <i className="fa-solid fa-rotate-left"></i>
              <span>Refazer triagem</span>
            </button>
            <button
              type="button"
              className="btn-consultar"
              onClick={concluirEncaminhamento}
              disabled={salvando}
            >
              <i className="fa-solid fa-check"></i>
              <span>
                {salvando ? 'Concluindo...' : 'Concluir Encaminhamento'}
              </span>
            </button>
          </div>
        </div>
      )}

      {guia && (
        <GuiaEncaminhamento
          encaminhamento={guia}
          regrasClassificacao={regrasClassificacao}
          unidade={unidadeDentista}
          usuario={user}
          onClose={fecharGuia}
        />
      )}
    </Painel>
  )
}

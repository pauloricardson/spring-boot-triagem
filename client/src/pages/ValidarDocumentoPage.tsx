import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'

export default function ValidarDocumentoPage() {
  const [codigo, setCodigo] = useState('')
  const [buscando, setBuscando] = useState(false)
  const [erro, setErro] = useState('')
  const [guia, setGuia] = useState(null)

  // Aceita o código com ou sem os separadores: XXXX-XXXX-XXXX-XXXX
  function handleCodigoChange(valor) {
    const limpo = valor.toUpperCase().replace(/[^0-9A-F]/g, '').slice(0, 16)
    setCodigo(limpo.replace(/(.{4})(?=.)/g, '$1-'))
    setErro('')
    setGuia(null)
  }

  async function validar(e) {
    e.preventDefault()
    setErro('')
    setGuia(null)

    const limpo = codigo.replace(/-/g, '')
    if (limpo.length !== 16) {
      setErro('Digite o código completo: 16 caracteres no formato XXXX-XXXX-XXXX-XXXX.')
      return
    }

    try {
      setBuscando(true)
      const resposta = await api(`/validacao/${limpo}`)
      setGuia(resposta.guia)
    } catch (err) {
      setErro(err.message)
    } finally {
      setBuscando(false)
    }
  }

  return (
    <div className="login-center">
      <div className="login-card">
        <div className="login-card-header">
          <div className="login-lock-icon">
            <i className="fa-solid fa-file-circle-check"></i>
          </div>
          <h2>Validar Documento</h2>
          <p>Verifique a autenticidade de guias e documentos do sistema</p>
        </div>

        <div className="login-card-body">
          <div className="notice-badge">
            <i className="fa-solid fa-circle-info"></i>
            <span>
              Digite o código verificador impresso na lateral da guia para
              conferir sua validade e dados.
            </span>
          </div>

          {erro && (
            <div className="msg-erro" style={{ marginBottom: 16 }}>
              <i className="fa-solid fa-circle-exclamation"></i>
              <span>{erro}</span>
            </div>
          )}

          {guia && (
            <div className="msg-sucesso" style={{ marginBottom: 16 }}>
              <i className="fa-solid fa-circle-check"></i>
              <span>Guia autêntica! Confira os dados de emissão abaixo.</span>
            </div>
          )}

          <form onSubmit={validar} noValidate>
            <div className="form-group">
              <label htmlFor="codigoVerificador">Código Verificador</label>
              <div className="input-box">
                <i className="fa-solid fa-barcode input-icon"></i>
                <input
                  type="text"
                  id="codigoVerificador"
                  placeholder="XXXX-XXXX-XXXX-XXXX"
                  value={codigo}
                  onChange={(e) => handleCodigoChange(e.target.value)}
                  autoComplete="off"
                  disabled={buscando}
                  style={{ textTransform: 'uppercase', letterSpacing: '1px' }}
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-login"
              disabled={buscando}
              style={{ marginTop: 20 }}
            >
              <i className={buscando ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-magnifying-glass'}></i>
              <span>{buscando ? 'Validando...' : 'Validar Documento'}</span>
            </button>
          </form>

          {guia && (
            <div className="card" style={{ marginTop: 16, textAlign: 'left' }}>
              <h3 style={{ fontSize: '0.95rem' }}>
                <i className="fa-solid fa-file-medical"></i> Dados da Guia
              </h3>
              <p className="card-sub" style={{ marginBottom: 12 }}>
                Informações registradas no sistema no momento da emissão.
              </p>
              <div className="form-grid">
                <div className="form-group">
                  <span className="label" style={{ fontSize: 12, color: 'var(--gov-gray-50)' }}>Paciente</span>
                  <div style={{ fontWeight: 700 }}>{guia.paciente}</div>
                </div>
                <div className="form-group">
                  <span className="label" style={{ fontSize: 12, color: 'var(--gov-gray-50)' }}>CPF</span>
                  <div style={{ fontWeight: 700 }}>{guia.cpf}</div>
                </div>
                <div className="form-group">
                  <span className="label" style={{ fontSize: 12, color: 'var(--gov-gray-50)' }}>Data e hora de emissão</span>
                  <div style={{ fontWeight: 700 }}>
                    {new Date(guia.dataEmissao).toLocaleString('pt-BR', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </div>
                </div>
                <div className="form-group">
                  <span className="label" style={{ fontSize: 12, color: 'var(--gov-gray-50)' }}>Local de emissão</span>
                  <div style={{ fontWeight: 700 }}>{guia.local || '—'}</div>
                </div>
                <div className="form-group">
                  <span className="label" style={{ fontSize: 12, color: 'var(--gov-gray-50)' }}>Situação do encaminhamento</span>
                  <div style={{ fontWeight: 700 }}>
                    {guia.status === 'concluido'
                      ? 'Concluído'
                      : guia.status === 'encaminhado'
                        ? 'Encaminhado'
                        : 'Pendente'}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="login-footer-links">
            <Link to="/">
              <i className="fa-solid fa-arrow-left"></i>
              <span>Voltar ao início</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

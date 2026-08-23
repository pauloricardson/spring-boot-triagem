import { useEffect, useRef, useState, type ReactNode } from 'react'
import QRCode from 'qrcode'
import { useTema } from '../context/TemaContext'
import { maskCPF } from '../utils/cpf'

// Datas "YYYY-MM-DD" vindas do servidor são interpretadas como UTC pelo
// new Date(), o que desloca o dia ao converter para o fuso local.
function parseDataLocal(data) {
  if (typeof data === 'string') {
    const [y, m, d] = data.slice(0, 10).split('-').map(Number)
    if (y && m && d) return new Date(y, m - 1, d)
  }
  return new Date(data)
}

function calcularIdade(dataNascimento) {
  if (!dataNascimento) return ''
  const nasc = parseDataLocal(dataNascimento)
  const hoje = new Date()
  let anos = hoje.getFullYear() - nasc.getFullYear()
  let meses = hoje.getMonth() - nasc.getMonth()
  if (meses < 0) {
    anos--
    meses += 12
  }
  if (anos === 0) return `${meses} mes${meses !== 1 ? 'es' : ''}`
  return `${anos} ano${anos !== 1 ? 's' : ''} e ${meses} mes${meses !== 1 ? 'es' : ''}`
}

function formatarData(data) {
  if (!data) return ''
  const d = parseDataLocal(data)
  return d.toLocaleDateString('pt-BR')
}

// Formata o telefone para (88) 98170-8058
function formatarTelefone(valor) {
  const d = (valor || '').replace(/\D/g, '')
  if (d.length === 11) {
    return d.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3')
  }
  if (d.length === 10) {
    return d.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3')
  }
  return valor || ''
}

function classificarRisco(pontuacao, regras) {
  if (!Array.isArray(regras) || regras.length === 0) return { titulo: 'NÃO URGENTE', nivel: '' }
  const ordenadas = [...regras].sort((a, b) => b.minimo - a.minimo)
  for (const regra of ordenadas) {
    if (pontuacao >= regra.minimo) {
      return { titulo: regra.titulo, nivel: regra.nivel }
    }
  }
  return { titulo: 'NÃO URGENTE', nivel: '' }
}

// Resumo das perguntas da triagem respondidas com SIM: remove o "?" para
// transformar a pergunta em afirmação e separa por " / "
function gerarObservacoesTriagem(triagem) {
  if (!Array.isArray(triagem)) return ''
  const respostasSim = triagem.filter((r) => r.resposta === 'sim')
  if (respostasSim.length === 0) return ''
  return respostasSim
    .map((r) => (r.texto || '').trim().replace(/\?+\s*$/, '').trim())
    .filter(Boolean)
    .join(' / ')
}

function logoDaMarca(tema: { logoUrl?: string | null } | null | undefined): string {
  if (!tema?.logoUrl) return ''
  try {
    return new URL(tema.logoUrl, window.location.origin).href
  } catch {
    return ''
  }
}

/** Timbre institucional (URL absoluta) usado no cabeçalho dos documentos impressos. */
function timbreInstituicao(tema: { timbreUrl?: string | null } | null | undefined): string {
  if (!tema?.timbreUrl) return ''
  try {
    return new URL(tema.timbreUrl, window.location.origin).href
  } catch {
    return ''
  }
}

/**
 * Cor da classificação de risco conforme a matriz: escala do azul (sem risco)
 * ao vermelho (altíssimo) — verde, amarelo e laranja nos intermediários.
 */
function corRisco(nivel: string | undefined | null): string {
  const n = nivel || ''
  if (n.includes('Altíssimo')) return '#dc2626'
  if (n.includes('Alto')) return '#ea580c'
  if (n.includes('Médio')) return '#ca8a04'
  if (n.includes('Baixo')) return '#15803d'
  return '#1351b4'
}

/**
 * Linhas do canto direito do cabeçalho: texto configurado pelo admin (cada
 * Enter vira uma linha); vazio = bloco em branco. HTML é escapado — é texto,
 * não marcação.
 */
function linhasCabecalho(tema: { cabecalhoDocumento?: string | null } | null | undefined): string {
  const texto = (tema?.cabecalhoDocumento || '').trim()
  return texto
    .split(/\r?\n/)
    .map((linha) => linha
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .trim())
    .filter(Boolean)
    .join('<br>')
}

function dataHoraImpressao() {
  const agora = new Date()
  const dia = String(agora.getDate()).padStart(2, '0')
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const ano = agora.getFullYear()
  const hora = String(agora.getHours()).padStart(2, '0')
  const minuto = String(agora.getMinutes()).padStart(2, '0')
  return `${dia}/${mes}/${ano} às ${hora}:${minuto}`
}

interface GuiaProps {
  encaminhamento: any
  regrasClassificacao: any[]
  unidade?: any
  usuario?: any
  especialidadeDisplay?: string
  mensagemSucesso?: string
  textoVoltar?: string
  /** Ações extras no topo do resumo (ex.: movimentar guia, no painel do gestor) */
  acoesTopo?: ReactNode
  onClose: () => void
}

export default function GuiaEncaminhamento({
  encaminhamento,
  regrasClassificacao,
  unidade,
  usuario,
  especialidadeDisplay,
  mensagemSucesso,
  textoVoltar,
  acoesTopo,
  onClose,
}: GuiaProps) {
  const frameRef = useRef(null)
  const { tema: temaGuia } = useTema()
  const [gerandoPdf, setGerandoPdf] = useState(false)
  // Rótulo do último campo copiado no resumo (feedback do ícone de copiar)
  const [copiado, setCopiado] = useState('')

  async function copiarCampo(valor: string, rotulo: string) {
    try {
      await navigator.clipboard.writeText(valor)
      setCopiado(rotulo)
      setTimeout(() => setCopiado((atual) => (atual === rotulo ? '' : atual)), 1500)
    } catch {
      // clipboard indisponível (contexto não seguro): ignora silenciosamente
    }
  }

  const enc = encaminhamento
  const idade = calcularIdade(enc.dataNascimento)
  const sexo =
    enc.sexo === 'masculino'
      ? 'Masculino'
      : enc.sexo === 'feminino'
        ? 'Feminino'
        : 'Não informado'
  const dtNasc = formatarData(enc.dataNascimento)
  const risco = classificarRisco(enc.pontuacaoTriagem || 0, regrasClassificacao)
  const obsTriagem = gerarObservacoesTriagem(enc.triagem)

  // Dados do profissional e da unidade vêm do que foi salvo na guia na emissão
  // (documento emitido). Sessão/unidade atual servem apenas de fallback para
  // guias antigas emitidas antes desse snapshot.
  const nomeDentista = enc.dentista || usuario?.nome || ''
  const cpfDentista = enc.cpfDentista || usuario?.cpf || ''
  const cro = enc.croDentista || usuario?.cro || ''
  const funcao = enc.funcaoDentista || usuario?.funcao || 'Cirurgião-dentista'
  const nomeUnidade = enc.unidadeNome || unidade?.nome || usuario?.unidadeSaude || ''
  const enderecoUnidade = enc.unidadeEndereco || unidade?.endereco || ''
  const cnes = enc.unidadeCnes || unidade?.cnes || ''
  const dataCriacao = formatarData(enc.createdAt)
  // Chave de validação da guia e URL pública do sistema de conferência
  const codigoVerificador = enc.codigoVerificador || ''
  const urlValidacao = `${window.location.origin}/validar-documento`
  // Endereço público fixo: o QR impresso deve funcionar fora da rede local
  const urlPublica = 'https://triagem-odonto.sytes.net/validar-documento'
  const urlQr = `${urlPublica}?codigo=${codigoVerificador}`

  // QR de validação: ao escanear, abre a conferência da guia já com a chave,
  // sem digitação. Gerado como data URL para renderizar igual na impressão
  // e no PDF (html2canvas).
  const [qrValidacao, setQrValidacao] = useState('')
  useEffect(() => {
    if (!codigoVerificador) return
    let ativo = true
    QRCode.toDataURL(urlQr, { margin: 1, width: 180, errorCorrectionLevel: 'M' })
      .then((url) => {
        if (ativo) setQrValidacao(url)
      })
      .catch(() => {})
    return () => {
      ativo = false
    }
  }, [urlQr])

  // Especialidade da guia: prioriza a descrição congelada na emissão; guias
  // antigas sem esse dado caem no texto montado no formulário ou no nome
  const especialidade =
    enc.especialidadeDescricao ||
    especialidadeDisplay ||
    (enc.especialidade?.nome && enc.especialidade?.descricao
      ? `${enc.especialidade.nome} - ${enc.especialidade.descricao}`
      : enc.especialidadeNome || enc.especialidade?.nome || '')

  const hipotese = enc.hipoteseDiagnostico || ''
  const motivo = enc.motivo || ''

  // Observação da guia: observação opcional digitada pelo dentista e, abaixo,
  // as afirmações da triagem (perguntas respondidas com SIM)
  const observacaoGuia = [
    (enc.observacoes || '').trim(),
    obsTriagem,
  ].filter(Boolean).join('<br>')

  const logoUrl = logoDaMarca(temaGuia)
  // Timbre institucional: quando configurado, substitui o mastro de texto
  // no cabeçalho dos documentos impressos
  const timbreUrl = timbreInstituicao(temaGuia)
  // Linhas do canto direito: configuráveis pelo admin (Enter = nova linha)
  const cabecalhoDoc = linhasCabecalho(temaGuia)
  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Guia de Encaminhamento</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  @page { size: A4; margin: 8mm; }
  body {
    margin: 0;
    background: #eee;
    color: #111;
    font-family: Arial, Helvetica, sans-serif;
    font-size: 8.5px;
  }
  .page {
    width: 210mm;
    height: 297mm;
    margin: 0 auto;
    display: flex;
    background: #fff;
    border: 1px solid #222;
  }
  .page-body {
    flex: 1;
    padding: 5mm 6mm 4mm;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  /* Faixa lateral de validação: URL do sistema e chave única da guia */
  .lateral {
    width: 18mm;
    border-left: 1px solid #222;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6mm;
  }
  .lateral .side-text {
    writing-mode: vertical-rl;
    transform: rotate(180deg);
    font-size: 7px;
    letter-spacing: 0.4px;
    text-align: center;
    line-height: 1.4;
    color: #111;
  }
  .lateral .side-code {
    font-weight: 700;
    font-size: 8.5px;
    letter-spacing: 1px;
  }
  .header {
    display: grid;
    grid-template-columns: 1fr 1.3fr 1fr;
    min-height: 11mm;
    border-bottom: 1.5px solid #111;
    align-items: center;
    margin-bottom: 4mm;
  }
  /* Timbre institucional à esquerda (fallback: logo do sistema) */
  .brand {
    display: flex;
    align-items: center;
    padding: 1.5mm 2mm 1.5mm 0;
  }
  /* Nome e endereço da unidade centralizados */
  .unit {
    font-size: 10px;
    font-weight: 700;
    line-height: 1.35;
    text-align: center;
  }
  .unit .address {
    display: block;
    font-size: 8px;
    font-weight: 400;
    margin-top: 1px;
  }
  .gov {
    border-left: 1px solid #222;
    padding-left: 5mm;
    font-size: 8px;
    line-height: 1.35;
    text-align: right;
  }
  .title {
    text-align: center;
    font-weight: 700;
    font-size: 12px;
    margin: 2mm 0 1mm;
  }
  .subtitle {
    text-align: center;
    font-weight: 700;
    font-size: 10px;
    margin-bottom: 2.5mm;
  }
  .section-title {
    font-size: 10px;
    font-weight: 700;
    margin: 2.5mm 0 1mm;
    text-transform: uppercase;
  }
  .grid {
    display: grid;
    gap: 0;
    margin-bottom: 1mm;
  }
  .row-1 { grid-template-columns: 3.1fr 1.4fr .8fr; }
  .row-2 { grid-template-columns: 1fr 1.4fr 1.25fr 1fr; }
  .row-3 { grid-template-columns: 2.6fr 1.8fr; }
  .row-4 { grid-template-columns: 3.4fr 1fr; }
  .row-5 { grid-template-columns: 3.4fr 1fr; }
  .row-6 { grid-template-columns: 1.25fr 1.65fr; }
  .field {
    border: 1px solid #222;
    min-height: 9mm;
    padding: 2px 4px 2px;
    position: relative;
  }
  .field + .field { border-left: 0; }
  .label {
    display: block;
    font-size: 8px;
    margin-bottom: 3px;
    color: #222;
  }
  .value {
    font-size: 8.5px;
    min-height: 7px;
    line-height: 1.25;
  }
  .risk .value {
    font-weight: 700;
    text-align: center;
    font-size: 9px;
  }
  .large-field {
    border: 1px solid #222;
    min-height: 22mm;
    padding: 3px 5px;
    margin-bottom: 1mm;
  }
  .large-field .label,
  .large-field .value {
    min-height: 7mm;
  }
  .observation { min-height: 11mm; }
  .signature {
    text-align: center;
    border-bottom: 1px solid #111;
    padding: 0.5mm 2mm 0.5mm;
    width: 40%;
    margin: 14mm auto 1mm;
  }
  .professional {
    text-align: center;
    margin-top: 1mm;
    line-height: 1.35;
  }
  .professional strong { font-size: 9px; }
  /* Empurra o bloco de contra-referência para o fim da folha A4 */
  .divider {
    border-top: 1.5px solid #111;
    margin: 3mm 0 2mm;
    margin-top: auto;
  }
  .counter-grid {
    display: grid;
    grid-template-columns: 1fr 42mm;
  }
  .counter-main {
    border: 1px solid #222;
    min-height: 7mm;
    padding: 3px 5px;
  }
  .counter-date {
    border: 1px solid #222;
    border-left: 0;
    padding: 3px 5px;
  }
  .conduct {
    border: 1px solid #222;
    border-top: 0;
    min-height: 23mm;
    padding: 3px 5px;
  }
  .diagnosis {
    float: right;
    width: 42mm;
    height: 11mm;
    border: 1px solid #222;
    border-top: 0;
    border-left: 0;
    padding: 3px 5px;
  }
  .counter-observation {
    border: 1px solid #222;
    min-height: 18mm;
    margin-top: 1mm;
    padding: 3px 5px;
  }
  .bottom {
    display: grid;
    grid-template-columns: 1fr 1.6fr;
    gap: 25mm;
    margin-top: 4mm;
    align-items: end;
  }
  .line {
    border-bottom: 1px solid #111;
    height: 7mm;
    text-align: center;
  }
  .caption {
    text-align: center;
    font-size: 8px;
    margin-top: 1px;
    font-weight: 700;
  }
  .footer {
    border-top: 1px solid #111;
    margin-top: 3mm;
    padding-top: 2mm;
    display: flex;
    justify-content: space-between;
    font-size: 7px;
  }
  @media print {
    body { background: #fff; }
    .page {
      margin: 0;
      border: 1px solid #222;
      box-shadow: none;
      width: 210mm;
      height: 297mm;
      min-height: 297mm;
      max-height: 297mm;
    }
    .page-body { overflow: hidden; }
    html, body {
      width: 210mm;
      height: 297mm;
      margin: 0;
      padding: 0;
      overflow: hidden;
    }
  }
</style>
</head>
<body>
<main class="page">

  <div class="page-body">

  <header class="header">
    <div class="brand">
      ${timbreUrl
        ? `<img src="${timbreUrl}" alt="Timbre institucional" style="max-height:52px;max-width:172px;object-fit:contain;" />`
        : logoUrl
          ? `<img src="${logoUrl}" alt="Logo" style="max-height:45px;max-width:120px;object-fit:contain;" />`
          : ''}
    </div>
    <div class="unit">
      ${nomeUnidade}
      ${enderecoUnidade ? `<span class="address">${enderecoUnidade}</span>` : ''}
    </div>
    <div class="gov">
      ${cabecalhoDoc}
    </div>
  </header>

  <div class="title">GUIA DE ENCAMINHAMENTO</div>
  <div class="subtitle">REFERÊNCIA</div>

  <div class="grid row-1">
    <div class="field">
      <span class="label">Nome do cidadão</span>
      <div class="value">${enc.paciente || ''}</div>
    </div>
    <div class="field">
      <span class="label">CPF</span>
      <div class="value">${maskCPF(enc.cpf || '')}</div>
    </div>
    <div class="field risk">
      <span class="label">Classificação</span>
      <div class="value" style="color:${corRisco(risco.nivel)};">${risco.titulo}</div>
    </div>
  </div>

  <div class="grid row-2">
    <div class="field">
      <span class="label">Sexo</span>
      <div class="value">${sexo}</div>
    </div>
    <div class="field">
      <span class="label">Idade</span>
      <div class="value">${idade}</div>
    </div>
    <div class="field">
      <span class="label">Data de nascimento</span>
      <div class="value">${dtNasc}</div>
    </div>
    <div class="field">
      <span class="label">Telefone</span>
      <div class="value">${formatarTelefone(enc.telefone)}</div>
    </div>
  </div>

  <div class="grid row-3">
    <div class="field">
      <span class="label">Nome da mãe</span>
      <div class="value">${enc.nomeMae || ''}</div>
    </div>
    <div class="field">
      <span class="label">Município de nascimento</span>
      <div class="value">${enc.municipioNascimento || ''}</div>
    </div>
  </div>

  <div class="grid row-3">
    <div class="field">
      <span class="label">Endereço</span>
      <div class="value">${enc.enderecoPaciente || ''}</div>
    </div>
    <div class="field">
      <span class="label">Agente de saúde</span>
      <div class="value">${enc.agenteSaude || ''}</div>
    </div>
  </div>

  <div class="grid row-4">
    <div class="field">
      <span class="label">Unidade de saúde solicitante</span>
      <div class="value">${nomeUnidade}</div>
    </div>
    <div class="field">
      <span class="label">CNES</span>
      <div class="value">${cnes}</div>
    </div>
  </div>

  <div class="grid row-5">
    <div class="field">
      <span class="label">Profissional solicitante</span>
      <div class="value">${nomeDentista}</div>
    </div>
    <div class="field">
      <span class="label">CPF</span>
      <div class="value">${cpfDentista ? maskCPF(cpfDentista) : ''}</div>
    </div>
  </div>

  <div class="grid row-6">
    <div class="field">
      <span class="label">Especialidade</span>
      <div class="value">${especialidade}</div>
    </div>
    <div class="field">
      <span class="label">Hipótese / Diagnóstico (CID10)</span>
      <div class="value">${hipotese}</div>
    </div>
  </div>

  <div class="large-field">
    <span class="label">Motivo do encaminhamento</span>
    <div class="value">${motivo}</div>
  </div>

  <div class="large-field observation">
    <span class="label">Observação</span>
    <div class="value">${observacaoGuia}</div>
  </div>

  <div class="signature"></div>
  <div class="professional">
    <strong>${nomeDentista}</strong><br>
    ${funcao}<br>
    ${cro ? `CRO: ${cro}<br>` : ''}
    Iguatu - CE, ${dataCriacao}
  </div>

  <div class="divider"></div>

  <div class="subtitle">CONTRA - REFERÊNCIA</div>

  <div class="counter-grid">
    <div class="counter-main">
      <span class="label">Unidade de especialidade</span>
    </div>
    <div class="counter-date">
      <span class="label">AGENDA: Data e Hora</span>
      <div style="text-align:center; margin-top:5px;">____ / ____ / ______</div>
      <div style="text-align:center; margin-top:4px;">________________</div>
    </div>
  </div>

  <div class="conduct" style="position:relative;">
    <div class="diagnosis">
      <span class="label">Diagnóstico (CID10)</span>
    </div>
    <span class="label">Parecer / conduta da especialidade</span>
  </div>

  <div class="counter-observation">
    <span class="label">Observação</span>
  </div>

  <div class="bottom">
    <div>
      <div class="line"></div>
      <div class="caption">DATA DA CONSULTA</div>
    </div>
    <div>
      <div class="line"></div>
      <div class="caption">ASSINATURA E CARIMBO DO ESPECIALISTA</div>
    </div>
  </div>

  <footer class="footer">
    <span>Impresso em ${dataHoraImpressao()}</span>
    <span>Pág. 1 / 1</span>
  </footer>

  </div>

  <aside class="lateral">
    ${qrValidacao ? `<img src="${qrValidacao}" alt="QR de validação da guia" style="width:15mm;height:15mm;">` : ''}
    <div class="side-text">VALIDAÇÃO: ${urlValidacao}</div>
    <div class="side-text side-code">CÓDIGO: ${codigoVerificador}</div>
  </aside>

</main>
</body>
</html>`

  useEffect(() => {
    if (frameRef.current) {
      const doc = frameRef.current.contentDocument
      doc.open()
      doc.write(html)
      doc.close()
    }
  }, [html])

  function imprimir() {
    const frame = frameRef.current
    if (!frame) return
    try {
      frame.contentWindow.focus()
      frame.contentWindow.print()
    } catch {
      // fallback: abre em nova janela
      const win = window.open('', '_blank')
      if (win) {
        win.document.write(html)
        win.document.close()
        win.focus()
        win.print()
      }
    }
  }

  // Gera o PDF da guia (A4) e baixa com o nome completo do paciente
  async function baixarPdf() {
    const frame = frameRef.current
    if (!frame) return
    setGerandoPdf(true)
    try {
      const [{ jsPDF }, { default: html2canvas }] = await Promise.all([
        import('jspdf'),
        import('html2canvas'),
      ])
      const pagina = frame.contentDocument?.querySelector('.page')
      if (!pagina) throw new Error('Guia não renderizada.')

      // html2canvas não renderiza writing-mode vertical nem transform rotate
      // da faixa lateral. Contorno: o texto é desenhado num canvas já
      // rotacionado -90° (linha única, lendo de baixo para cima), vira <img>
      // substituindo o texto no próprio iframe (imagens recém-criadas no
      // clone não são decodificadas a tempo) e o original é restaurado
      // depois da captura.
      const textoVertical = (texto: string, fontePx: number, negrito: boolean, espaco: number) => {
        const fonte = `${negrito ? '700 ' : ''}${fontePx}px Arial, Helvetica, sans-serif`
        const medio = document.createElement('canvas').getContext('2d')!
        medio.font = fonte
        const larguraTexto =
          [...texto].reduce((s, ch) => s + medio.measureText(ch).width, 0) + espaco * texto.length
        const alturaImg = Math.ceil(fontePx * 2)
        const larguraImg = Math.ceil(larguraTexto) + 10
        const c = document.createElement('canvas')
        c.width = alturaImg
        c.height = larguraImg
        const ctx = c.getContext('2d')!
        ctx.font = fonte
        ctx.fillStyle = '#111'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        // rotaciona o contexto: o texto sai em linha única, de baixo para cima
        ctx.translate(alturaImg / 2, larguraImg / 2)
        ctx.rotate(-Math.PI / 2)
        ctx.fillText(texto, 0, 0)
        return c.toDataURL('image/png')
      }

      const docGuia = frame.contentDocument as Document
      const substituidos: Array<{ original: Element; img: HTMLImageElement }> = []
      for (const el of Array.from(docGuia.querySelectorAll<HTMLElement>('.side-text'))) {
        const codigo = el.classList.contains('side-code')
        const img = docGuia.createElement('img')
        img.src = textoVertical(el.textContent || '', codigo ? 8.5 : 7, codigo, codigo ? 1 : 0.4)
        img.alt = el.textContent || ''
        img.style.maxHeight = '260px'
        img.style.maxWidth = '56px'
        img.style.objectFit = 'contain'
        el.replaceWith(img)
        substituidos.push({ original: el, img })
      }
      // garante que as imagens estejam decodificadas antes da captura
      await Promise.all(substituidos.map(({ img }) => img.decode().catch(() => {})))

      const canvas = await html2canvas(pagina as HTMLElement, {
        scale: 2,
        backgroundColor: '#ffffff',
      }).finally(() => {
        // restaura o texto vertical original na guia exibida
        for (const { original, img } of substituidos) img.replaceWith(original)
      })
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
      const largura = 210
      const altura = (canvas.height / canvas.width) * largura
      pdf.addImage(
        canvas.toDataURL('image/jpeg', 0.95),
        'JPEG',
        0,
        0,
        largura,
        Math.min(altura, 297)
      )
      const nomeArquivo = `${(enc.paciente || 'paciente')
        .trim()
        .replace(/\s+/g, ' ')}.pdf`
      pdf.save(nomeArquivo)
    } catch {
      alert('Não foi possível gerar o PDF. Use a opção "Imprimir Guia".')
    } finally {
      setGerandoPdf(false)
    }
  }

  const resumo = [
    { rotulo: 'Paciente', valor: enc.paciente },
    { rotulo: 'CPF', valor: maskCPF(enc.cpf || '') },
    { rotulo: 'Sexo', valor: sexo },
    { rotulo: 'Idade', valor: idade },
    { rotulo: 'Data de nascimento', valor: dtNasc },
    { rotulo: 'Telefone', valor: formatarTelefone(enc.telefone) },
    { rotulo: 'Endereço', valor: enc.enderecoPaciente },
    { rotulo: 'Nome da mãe', valor: enc.nomeMae },
    { rotulo: 'Município/UF de nascimento', valor: enc.municipioNascimento },
    { rotulo: 'Agente de Saúde (ACS)', valor: enc.agenteSaude },
    { rotulo: 'Especialidade', valor: especialidade },
    { rotulo: 'Classificação de risco', valor: risco.titulo, destaque: true },
    { rotulo: 'Hipótese / Diagnóstico (CID10)', valor: hipotese },
    { rotulo: 'Motivo do encaminhamento', valor: motivo },
    { rotulo: 'Unidade de Saúde solicitante', valor: nomeUnidade },
    { rotulo: 'Profissional solicitante', valor: nomeDentista },
    { rotulo: 'Data de emissão', valor: dataCriacao },
    {
      rotulo: 'Código de validação',
      valor: codigoVerificador,
    },
  ]

  return (
    <div>
      {/* Mensagem opcional (ex.: emissão registrada); sem mensagem, nada é exibido */}
      {mensagemSucesso && (
        <div className="msg-sucesso">
          <i className="fa-solid fa-circle-check"></i>
          <span>{mensagemSucesso}</span>
        </div>
      )}

      {/* Ações de navegação/gestão no topo do resumo */}
      <div className="form-botoes" style={{ marginBottom: 16 }}>
        <button type="button" className="btn-secundario" onClick={onClose}>
          <i className="fa-solid fa-arrow-left"></i>
          <span>{textoVoltar || 'Voltar para a lista'}</span>
        </button>
        {acoesTopo}
      </div>

      {/* Resumo das informações + guia em miniatura no canto superior direito */}
      <div className="guia-conclusao">
        <div className="card guia-resumo">
          <h3>
            <i className="fa-solid fa-clipboard-list"></i> Resumo do
            encaminhamento
          </h3>
          <div className="guia-resumo-grid">
            {resumo.map((item) => (
              <div
                className="guia-resumo-item"
                key={item.rotulo}
                style={{ position: 'relative', paddingRight: 28 }}
              >
                <span className="guia-resumo-rotulo">{item.rotulo}</span>
                <span
                  className={`guia-resumo-valor ${item.destaque ? 'destaque' : ''}`}
                  style={item.destaque ? { color: corRisco(risco.nivel) } : undefined}
                >
                  {item.valor || '—'}
                </span>
                {item.valor && (
                  <button
                    type="button"
                    title={`Copiar: ${item.rotulo}`}
                    aria-label={`Copiar ${item.rotulo}`}
                    onClick={() => copiarCampo(item.valor, item.rotulo)}
                    style={{
                      position: 'absolute',
                      top: 0,
                      right: 0,
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                      color: copiado === item.rotulo ? 'var(--gov-green, #15803d)' : 'var(--gov-gray-50, #64748b)',
                      fontSize: 12,
                      padding: 2,
                      lineHeight: 1,
                      opacity: 1,
                    }}
                  >
                    <i
                      className={`fa-solid ${copiado === item.rotulo ? 'fa-check' : 'fa-copy'}`}
                    ></i>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Miniatura da guia: iframe em escala reduzida */}
        <div className="guia-miniatura">
          <div className="guia-miniatura-area">
            <iframe
              ref={frameRef}
              title="Guia de Encaminhamento"
              style={{
                width: '794px',
                height: '1123px',
                border: 'none',
                transform: 'scale(0.32)',
                transformOrigin: 'top left',
                pointerEvents: 'none',
              }}
            />
          </div>
          <button
            type="button"
            className="btn-link"
            onClick={imprimir}
            title="Ampliar para impressão"
          >
            <i className="fa-solid fa-magnifying-glass"></i>
            <span>Visualizar guia em tamanho real</span>
          </button>

          {/* Impressão e download ficam junto da miniatura da guia */}
          <div className="form-botoes" style={{ flexDirection: 'column', gap: 10, width: '100%' }}>
            <button
              type="button"
              className="btn-consultar"
              onClick={imprimir}
              style={{ width: '100%', padding: '10px 24px' }}
            >
              <i className="fa-solid fa-print"></i>
              <span>Imprimir Guia</span>
            </button>
            <button
              type="button"
              className="btn-consultar"
              onClick={baixarPdf}
              disabled={gerandoPdf}
              style={{ width: '100%', padding: '10px 24px' }}
            >
              <i
                className={`fa-solid ${gerandoPdf ? 'fa-spinner fa-spin' : 'fa-file-pdf'}`}
              ></i>
              <span>{gerandoPdf ? 'Gerando PDF...' : 'Baixar PDF'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

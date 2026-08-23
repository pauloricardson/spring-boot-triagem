// Utilitários de data: o parsing de "YYYY-MM-DD" pelo new Date() usa UTC
// (meia-noite), o que desloca o dia ao converter para o fuso local
// (UTC-3 no Brasil). Aqui as datas sem hora são montadas ao meio-dia
// local, e a data de "hoje" é gerada no fuso local (toISOString() é UTC
// e "pula" para o dia seguinte entre 21h e 0h no Brasil).

/** Converte um valor de data da API em Date sem deslocar o dia. */
export function paraDataLocal(valor: string | Date | null | undefined): Date | null {
  if (!valor) return null
  if (valor instanceof Date) return valor
  const texto = String(valor)
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return new Date(`${texto}T12:00:00`)
  }
  return new Date(texto)
}

/** Formata como dd/mm/aaaa sem deslocamento de fuso. */
export function formatarData(valor: string | Date | null | undefined): string {
  const data = paraDataLocal(valor)
  if (!data || Number.isNaN(data.getTime())) return '—'
  return data.toLocaleDateString('pt-BR')
}

/** Data de hoje no fuso local, no formato "YYYY-MM-DD". */
export function hojeLocalISO(): string {
  const hoje = new Date()
  const ano = hoje.getFullYear()
  const mes = String(hoje.getMonth() + 1).padStart(2, '0')
  const dia = String(hoje.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

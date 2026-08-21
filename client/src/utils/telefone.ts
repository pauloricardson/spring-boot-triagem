// Máscara de telefone brasileiro: (11) 91234-1234 (celular) ou
// (11) 1234-1234 (fixo), aplicada enquanto o usuário digita.

export function maskTelefone(valor) {
  let v = (valor || '').replace(/\D/g, '').substring(0, 11)
  if (v.length > 10) {
    // Celular: DDD + 9 dígitos
    v = v.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3')
  } else if (v.length > 6) {
    // Fixo (ou celular ainda incompleto): DDD + 4 dígitos + sufixo
    v = v.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3')
  } else if (v.length > 2) {
    v = v.replace(/(\d{2})(\d{0,5})/, '($1) $2')
  } else if (v.length > 0) {
    v = v.replace(/(\d{0,2})/, '($1')
  }
  return v
}

/** Telefone válido: 10 dígitos (fixo) ou 11 (celular). */
export function isValidTelefone(valor) {
  const d = (valor || '').replace(/\D/g, '')
  return d.length === 10 || d.length === 11
}

// Cliente HTTP da API: injeta o token JWT e serializa o corpo em JSON.
// Dispara Error com a mensagem "erro" devolvida pelo backend.

export interface ApiOptions {
  method?: string
  headers?: Record<string, string>
  body?: unknown
}

export async function api<T = any>(path: string, options: ApiOptions = {}): Promise<T> {
  const token = localStorage.getItem('token')

  const headers: Record<string, string> = { ...(options.headers || {}) }
  let body: BodyInit | undefined

  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.body)
  } else if (options.body instanceof FormData) {
    body = options.body
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`/api${path}`, { ...options, headers, body })

  // Sessão inválida/expirada (401): limpa a sessão inteira e volta ao
  // login — sem isso o cabeçalho continuaria mostrando o usuário antigo
  if (res.status === 401 && !path.startsWith('/auth/')) {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    if (window.location.pathname !== '/login') {
      window.location.assign('/login')
    }
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error((data as { erro?: string }).erro || 'Erro na comunicação com o servidor.')
  }
  return data as T
}

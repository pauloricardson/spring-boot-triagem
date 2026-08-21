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

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error((data as { erro?: string }).erro || 'Erro na comunicação com o servidor.')
  }
  return data as T
}

import { createContext, useContext, useEffect, useState } from 'react'
import { api } from '../services/api'
import { aplicarTema, type Tema } from '../utils/tema'

// Identidade visual do sistema (cores, logo e nomes), lida da configuração
// pública e compartilhada com o cabeçalho, telas de login e guia impressa.

interface TemaContexto {
  tema: Tema | null
  recarregar: () => void
}

const TemaContext = createContext<TemaContexto>({ tema: null, recarregar: () => {} })

export function TemaProvider({ children }: { children: React.ReactNode }) {
  const [tema, setTema] = useState<Tema | null>(null)

  async function carregar() {
    try {
      const dados = await api<Tema>('/configuracoes/tema')
      setTema(dados)
      aplicarTema(dados)
    } catch {
      // Sem configuração acessível: mantém a paleta padrão
    }
  }

  useEffect(() => {
    carregar()
  }, [])

  return <TemaContext.Provider value={{ tema, recarregar: carregar }}>{children}</TemaContext.Provider>
}

export function useTema() {
  return useContext(TemaContext)
}

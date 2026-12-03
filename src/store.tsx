import { createContext, useContext, useState, useCallback, useRef, ReactNode } from 'react'
import { DB, seed } from './data'
type Language = 'cs' | 'en'
type Ctx = { db: DB; update: <T>(fn: (d: DB) => T) => T; reset: () => void; toast: (m: string) => void; toasts: { id: number; m: string }[]; version: number; language: Language; setLanguage: (language: Language) => void }
const C = createContext<Ctx>(null!)
export const useStore = () => useContext(C)
export function Provider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState(seed)
  const [language, setLanguageState] = useState<Language>(() => localStorage.getItem('agency-hub-language') === 'en' ? 'en' : 'cs')
  const [version, setVersion] = useState(0)
  const [toasts, setToasts] = useState<{ id: number; m: string }[]>([])
  const ref = useRef(db)
  const update = useCallback(<T,>(fn: (d: DB) => T): T => { const next = structuredClone(ref.current); const out = fn(next); ref.current = next; setDb(next); return out }, [])
  const reset = useCallback(() => { ref.current = seed(); setDb(ref.current); setVersion(v => v + 1) }, [])
  const toast = useCallback((m: string) => { const id = Date.now() + Math.random(); setToasts(t => [...t, { id, m }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3200) }, [])
  const setLanguage = useCallback((next: Language) => { localStorage.setItem('agency-hub-language', next); setLanguageState(next) }, [])
  return <C.Provider value={{ db, update, reset, toast, toasts, version, language, setLanguage }}>{children}</C.Provider>
}

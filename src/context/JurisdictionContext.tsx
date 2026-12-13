import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

export interface Jurisdiction {
  id: string
  nombre: string
  corto: string
}

export const JURISDICTIONS: Jurisdiction[] = [
  { id: 'cercado', nombre: 'Lima Cercado · Metropolitana', corto: 'Lima Cercado' },
  { id: 'z1', nombre: 'Zona 1 · Centro Histórico de Lima', corto: 'Zona 1 · Centro Histórico' },
  { id: 'z2', nombre: 'Zona 2 · Barrios Altos', corto: 'Zona 2 · Barrios Altos' },
  { id: 'z3', nombre: 'Zona 3 · Santa Beatriz y Petit Thouars', corto: 'Zona 3 · Santa Beatriz' },
  { id: 'z4', nombre: 'Zona 4 · Monserrate y Amazonas', corto: 'Zona 4 · Monserrate' },
  { id: 'z5', nombre: 'Zona 5 · Margen Izquierda del Rímac', corto: 'Zona 5 · Margen Rímac' },
]

interface JurisdictionContextValue {
  jurisdiction: Jurisdiction
  setJurisdictionId: (id: string) => void
}

const JurisdictionContext = createContext<JurisdictionContextValue | null>(null)
const STORAGE_KEY = 'sigeiu_active_jurisdiction_v1'

export function JurisdictionProvider({ children }: { children: ReactNode }) {
  const [jurisdictionId, setJurisdictionId] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEY) || 'cercado' } catch { return 'cercado' }
  })

  function updateJurisdiction(id: string) {
    const exists = JURISDICTIONS.some((item) => item.id === id)
    if (!exists) return
    setJurisdictionId(id)
    try { localStorage.setItem(STORAGE_KEY, id) } catch { /* Storage is optional. */ }
  }

  const value = useMemo(() => ({
    jurisdiction: JURISDICTIONS.find((item) => item.id === jurisdictionId) ?? JURISDICTIONS[0],
    setJurisdictionId: updateJurisdiction,
  }), [jurisdictionId])

  return <JurisdictionContext.Provider value={value}>{children}</JurisdictionContext.Provider>
}

export function useJurisdiction() {
  const context = useContext(JurisdictionContext)
  if (!context) throw new Error('useJurisdiction debe utilizarse dentro de JurisdictionProvider.')
  return context
}

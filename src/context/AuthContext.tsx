import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { IS_DEMO_MODE } from '../config/app.config'
import { demoService } from '../services/demo.service'
import { authService } from '../services/auth.service'
import { reportsService } from '../services/reports.service'
import { API_USER_KEY, TOKEN_KEY, clearStoredSession, setUnauthorizedHandler } from '../services/api'
import type { LoginPayload, RegisterPayload } from '../types/auth.types'
import type { CitizenUser } from '../types/citizen.types'

interface AuthContextValue {
  accessToken: string | null
  currentUser: CitizenUser | null
  isAuthenticated: boolean
  login: (payload: LoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readStoredApiUser(): CitizenUser | null {
  try {
    const raw = localStorage.getItem(API_USER_KEY)
    return raw ? (JSON.parse(raw) as CitizenUser) : null
  } catch {
    return null
  }
}

function decodeJwtClaims(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.')
    if (parts.length < 2) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const binary = atob(padded)
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
    const json = new TextDecoder().decode(bytes)
    return JSON.parse(json) as Record<string, unknown>
  } catch {
    return null
  }
}

function buildUserFromToken(token: string, identifierHint?: string): CitizenUser | null {
  const claims = decodeJwtClaims(token)
  const str = (key: string) => (claims && typeof claims[key] === 'string' ? (claims[key] as string) : '')
  const sub = claims && (typeof claims.sub === 'string' || typeof claims.sub === 'number') ? String(claims.sub) : ''
  const id = str('id_ciudadano') || str('id_usuario') || str('id') || sub
  const dni = str('dni') || (identifierHint && /^\d{8}$/.test(identifierHint) ? identifierHint : '')
  const correo = str('correo') || str('email') || (identifierHint && identifierHint.includes('@') ? identifierHint : '')
  const nombres = str('nombres') || str('nombre')
  const apellidos = str('apellidos')
  const celular = str('celular') || str('telefono')

  if (!id && !dni && !correo && !nombres) return null

  return {
    id: id || dni || correo || 'ciudadano',
    dni,
    nombres: nombres || 'Ciudadano',
    apellidos,
    correo,
    celular,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [accessToken, setAccessToken] = useState<string | null>(() => {
    if (IS_DEMO_MODE) {
      try {
        return JSON.parse(localStorage.getItem('sigeiu_demo_session_v1') || 'null')?.token ?? null
      } catch {
        return null
      }
    }
    const stored = localStorage.getItem(TOKEN_KEY)
    return stored?.startsWith('demo-session-') ? null : stored
  })

  const [currentUser, setCurrentUser] = useState<CitizenUser | null>(() => {
    if (IS_DEMO_MODE) return demoService.getSessionUser()
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token || token.startsWith('demo-session-')) return null
    return readStoredApiUser() ?? buildUserFromToken(token)
  })

  const handleUnauthorized = useCallback(() => {
    if (IS_DEMO_MODE) demoService.logout()
    reportsService.invalidateMineCache()
    clearStoredSession()
    setAccessToken(null)
    setCurrentUser(null)
    navigate('/ingresar', { replace: true, state: { sessionExpired: true } })
  }, [navigate])

  useEffect(() => {
    setUnauthorizedHandler(handleUnauthorized)
    return () => setUnauthorizedHandler(null)
  }, [handleUnauthorized])

  async function login(payload: LoginPayload) {
    const response = await authService.login(payload)
    if (!response.access_token) throw new Error('No se recibió un token de acceso.')
    const apiUser = response.user ?? response.usuario ?? response.ciudadano ?? null
    if (IS_DEMO_MODE && !apiUser) throw new Error('No se pudo recuperar el usuario de demostración.')

    const resolvedUser = apiUser ?? buildUserFromToken(response.access_token, payload.identifier)
    reportsService.invalidateMineCache()
    localStorage.setItem(TOKEN_KEY, response.access_token)
    if (!IS_DEMO_MODE) {
      if (resolvedUser) localStorage.setItem(API_USER_KEY, JSON.stringify(resolvedUser))
      else localStorage.removeItem(API_USER_KEY)
    }
    setAccessToken(response.access_token)
    setCurrentUser(resolvedUser)
  }

  async function register(payload: RegisterPayload) {
    await authService.register(payload)
  }

  function logout() {
    reportsService.invalidateMineCache()
    clearStoredSession()
    if (IS_DEMO_MODE) demoService.logout()
    setAccessToken(null)
    setCurrentUser(null)
  }

  const value = useMemo<AuthContextValue>(() => ({
    accessToken,
    currentUser,
    isAuthenticated: Boolean(accessToken),
    login,
    register,
    logout,
  }), [accessToken, currentUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth debe utilizarse dentro de AuthProvider.')
  return context
}

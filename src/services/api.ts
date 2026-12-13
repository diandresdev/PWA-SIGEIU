import { API_BASE_URL } from '../config/app.config'

export const TOKEN_KEY = 'sigeiu_access_token'
export const API_USER_KEY = 'sigeiu_api_user_v1'

type UnauthorizedHandler = () => void
let unauthorizedHandler: UnauthorizedHandler | null = null

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler
}

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function clearStoredSession() {
  try {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(API_USER_KEY)
  } catch {
    /* Storage removal is best-effort. */
  }
}

function formatValidationEntry(entry: unknown): string | null {
  if (typeof entry === 'string') return entry
  if (!entry || typeof entry !== 'object') return null
  const record = entry as { loc?: unknown; msg?: unknown; message?: unknown }
  const msg = typeof record.msg === 'string'
    ? record.msg
    : typeof record.message === 'string'
      ? record.message
      : null
  if (!msg) return null

  if (Array.isArray(record.loc)) {
    const fields = record.loc
      .filter((part): part is string | number => typeof part === 'string' || typeof part === 'number')
      .filter((part) => part !== 'body' && part !== 'query' && part !== 'path')
    if (fields.length > 0) {
      return `${fields.join('.')}: ${msg}`
    }
  }
  return msg
}

function formatApiErrorDetail(payload: unknown, status: number): string {
  if (typeof payload === 'string' && payload.trim()) {
    return payload.trim()
  }

  if (payload && typeof payload === 'object') {
    const body = payload as { detail?: unknown; message?: unknown; error?: unknown }
    const detail = body.detail ?? body.message ?? body.error

    if (typeof detail === 'string' && detail.trim()) {
      return detail.trim()
    }

    if (Array.isArray(detail)) {
      const items = detail
        .map(formatValidationEntry)
        .filter((item): item is string => Boolean(item))
      if (items.length > 0) {
        return items.join(' · ')
      }
    }

    if (detail && typeof detail === 'object') {
      const single = formatValidationEntry(detail)
      if (single) return single
    }
  }

  if (status === 401) return 'Tu sesión expiró o no es válida. Inicia sesión nuevamente.'
  if (status === 403) return 'No tienes permisos para realizar esta acción.'
  if (status === 404) return 'No se encontró el recurso solicitado.'
  if (status === 422) return 'Algunos datos enviados no son válidos. Revisa el formulario.'
  return `Error del servidor (${status}).`
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  const isAuthPublicEndpoint = path.startsWith('/auth/login') || path.startsWith('/auth/register')
  const token = isAuthPublicEndpoint ? null : getStoredToken()

  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (!(init.body instanceof FormData) && init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers })
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Comprueba tu conexión e inténtalo nuevamente.', 0)
  }

  if (response.status === 204) {
    return undefined as T
  }

  const contentType = response.headers.get('content-type') || ''
  const payload: unknown = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => '')

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/login')) {
      clearStoredSession()
      unauthorizedHandler?.()
    }
    throw new ApiError(formatApiErrorDetail(payload, response.status), response.status)
  }

  if (contentType.includes('text/html')) {
    throw new ApiError('La respuesta del servidor devolvió HTML en lugar de JSON. Verifica VITE_API_URL.', response.status)
  }

  return payload as T
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  postForm: <T>(path: string, body: FormData) =>
    request<T>(path, { method: 'POST', body }),
}

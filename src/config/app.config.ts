export const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE !== 'false'
export const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1').replace(/\/+$/, '')

export const API_ORIGIN = (() => {
  try {
    return new URL(API_BASE_URL).origin
  } catch {
    return ''
  }
})()

export function resolveApiAssetUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null
  const clean = rawUrl.trim()
  if (!clean) return null
  if (/^(https?:|data:|blob:)/i.test(clean)) return clean
  if (!API_ORIGIN) return clean
  return clean.startsWith('/') ? `${API_ORIGIN}${clean}` : `${API_ORIGIN}/${clean}`
}

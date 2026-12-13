function normalizeApiBaseUrl(rawValue?: string): string {
  const fallback = 'http://127.0.0.1:8000/api/v1'
  if (!rawValue) return fallback
  let clean = rawValue.trim().replace(/^['"]|['"]$/g, '')
  const markdownLinkMatch = clean.match(/^\[[^\]]*\]\(([^)]+)\)$/)
  if (markdownLinkMatch?.[1]) {
    clean = markdownLinkMatch[1].trim()
  }
  return (clean || fallback).replace(/\/+$/, '')
}

export const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE !== 'false'
export const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL)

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

export const MAX_EVIDENCE_SIZE_BYTES = 5 * 1024 * 1024
export const ALLOWED_EVIDENCE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const ALLOWED_EVIDENCE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const

export const isValidDni = (value: string) => /^\d{8}$/.test(value.trim())
export const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
export const isValidPassword = (value: string) => value.length >= 8

export function isValidPhone(value: string) {
  const digits = value.replace(/[\s\-()+]/g, '')
  return /^\d{9,15}$/.test(digits)
}

export function validateLoginIdentifier(value: string) {
  const clean = value.trim()
  return isValidDni(clean) || isValidEmail(clean)
}

export function validateEvidenceFile(file: File): string | null {
  const mime = file.type.toLowerCase()
  const name = file.name.toLowerCase()
  const hasAllowedMime = (ALLOWED_EVIDENCE_MIME_TYPES as readonly string[]).includes(mime)
  const hasAllowedExtension = ALLOWED_EVIDENCE_EXTENSIONS.some((ext) => name.endsWith(ext))

  if (!hasAllowedMime && !(mime === '' && hasAllowedExtension)) {
    return 'Solo se permiten imágenes en formato JPG, PNG o WEBP.'
  }

  if (file.size > MAX_EVIDENCE_SIZE_BYTES) {
    return 'La imagen supera el tamaño máximo permitido de 5 MB.'
  }

  return null
}

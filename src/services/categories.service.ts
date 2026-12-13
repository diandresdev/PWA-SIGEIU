import { IS_DEMO_MODE } from '../config/app.config'
import { demoService } from './demo.service'
import { api } from './api'
import type { ApiCategory, Category } from '../types/category.types'

type CategoryEnvelope =
  | ApiCategory[]
  | { data?: ApiCategory[]; items?: ApiCategory[]; results?: ApiCategory[]; categorias?: ApiCategory[] }

const CATEGORIES_CACHE_TTL_MS = 5 * 60 * 1000

let cachedCategories: { items: Category[]; expiresAt: number } | null = null
let inFlightCategories: Promise<Category[]> | null = null

function normalizeCategory(raw: ApiCategory): Category | null {
  const id = raw.id_categoria ?? raw.id
  const nombre = raw.nombre_categoria ?? raw.nombre
  if (id === undefined || id === null || id === '' || !nombre) return null

  const isActive =
    raw.activa ??
    raw.activo ??
    (typeof raw.estado === 'boolean'
      ? raw.estado
      : typeof raw.estado === 'string'
        ? !['inactivo', 'inactiva', '0', 'false'].includes(raw.estado.trim().toLowerCase())
        : true)

  return {
    id,
    nombre: String(nombre).trim(),
    descripcion: raw.descripcion ?? null,
    icono: raw.icono ?? null,
    activa: isActive,
    area: raw.area,
    sla: raw.sla,
    color: raw.color,
    background: raw.background,
  }
}

export const categoriesService = {
  clearCache() {
    cachedCategories = null
    inFlightCategories = null
  },

  async getAll(options?: { forceRefresh?: boolean }): Promise<Category[]> {
    if (IS_DEMO_MODE) return demoService.getCategories()

    const forceRefresh = Boolean(options?.forceRefresh)
    if (!forceRefresh && cachedCategories && Date.now() < cachedCategories.expiresAt) {
      return cachedCategories.items
    }

    if (!forceRefresh && inFlightCategories) {
      return inFlightCategories
    }

    const requestPromise = (async () => {
      const response = await api.get<CategoryEnvelope>('/catalogos/categorias')
      const rawList = Array.isArray(response)
        ? response
        : response.data ?? response.items ?? response.results ?? response.categorias ?? []
      const normalized = rawList
        .map(normalizeCategory)
        .filter((item): item is Category => item !== null)

      cachedCategories = {
        items: normalized,
        expiresAt: Date.now() + CATEGORIES_CACHE_TTL_MS,
      }
      return normalized
    })()

    inFlightCategories = requestPromise
    try {
      return await requestPromise
    } finally {
      if (inFlightCategories === requestPromise) {
        inFlightCategories = null
      }
    }
  },
}

import { IS_DEMO_MODE, resolveApiAssetUrl } from '../config/app.config'
import { demoService } from './demo.service'
import { api, getStoredToken } from './api'
import type {
  CreateReportPayload,
  CreateReportResult,
  IncidentReport,
  IncidentStatus,
  TimelineEvent,
} from '../types/report.types'
import type { DemoReport } from '../types/demo.types'
import type { CitizenUser } from '../types/citizen.types'

type RawRecord = Record<string, unknown>

function asString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return fallback
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return fallback
}

function extractArray(payload: unknown, keys: string[]): RawRecord[] {
  if (Array.isArray(payload)) {
    return payload.filter((item): item is RawRecord => Boolean(item && typeof item === 'object'))
  }
  if (!payload || typeof payload !== 'object') return []
  const record = payload as RawRecord
  for (const key of keys) {
    const value = record[key]
    if (Array.isArray(value)) {
      return value.filter((item): item is RawRecord => Boolean(item && typeof item === 'object'))
    }
  }
  return []
}

function extractStatusText(raw: unknown): string {
  if (typeof raw === 'string') return raw.trim()
  if (raw && typeof raw === 'object') {
    const obj = raw as RawRecord
    return (
      asString(obj.nombre_estado) ||
      asString(obj.nombre) ||
      asString(obj.estado) ||
      asString(obj.descripcion)
    ).trim()
  }
  return ''
}

export function normalizeIncidentStatus(rawStatus: unknown): IncidentStatus {
  const text = extractStatusText(rawStatus)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_-]+/g, ' ')
    .trim()

  if (!text) return 'Pendiente'
  if (
    text.includes('resuelt') ||
    text.includes('atendid') ||
    text.includes('cerrad') ||
    text.includes('finaliz') ||
    text.includes('complet')
  ) {
    return 'Resuelta'
  }
  if (
    text.includes('proceso') ||
    text.includes('atencion') ||
    text.includes('revision') ||
    text.includes('asignad') ||
    text.includes('curso') ||
    text.includes('evalua')
  ) {
    return 'En proceso'
  }
  return 'Pendiente'
}

function normalizeIncident(raw: RawRecord): IncidentReport {
  const categoryObj = raw.categoria && typeof raw.categoria === 'object' ? (raw.categoria as RawRecord) : null
  const id = asString(raw.id_incidencia ?? raw.id)
  const codigo = asString(raw.codigo_incidencia ?? raw.codigo) || (id ? `INC-${id}` : 'SIN-CÓDIGO')
  const idCategoriaRaw = raw.id_categoria ?? raw.categoria_id ?? categoryObj?.id_categoria ?? categoryObj?.id ?? ''
  const idCategoria =
    typeof idCategoriaRaw === 'number' || typeof idCategoriaRaw === 'string' ? idCategoriaRaw : ''
  const categoriaNombre =
    asString(raw.nombre_categoria ?? raw.categoria_nombre ?? categoryObj?.nombre_categoria ?? categoryObj?.nombre) ||
    'Incidencia urbana'
  const titulo = asString(raw.titulo) || categoriaNombre
  const estadoRaw = extractStatusText(raw.estado ?? raw.estado_actual ?? raw.nombre_estado)
  const previewRaw = asString(raw.evidencia_preview ?? raw.evidencia_url ?? raw.imagen_url)

  return {
    id,
    codigo,
    titulo,
    descripcion: asString(raw.descripcion),
    ubicacion: asString(raw.ubicacion ?? raw.direccion) || 'Ubicación no especificada',
    referencia: asString(raw.referencia) || 'Sin referencia',
    id_categoria: idCategoria,
    categoria_nombre: categoriaNombre,
    latitud: asNumber(raw.latitud, -12.0464),
    longitud: asNumber(raw.longitud, -77.0428),
    estado: normalizeIncidentStatus(raw.estado ?? raw.estado_actual ?? raw.nombre_estado),
    estado_raw: estadoRaw || undefined,
    fecha_registro:
      asString(raw.fecha_registro ?? raw.fecha_creacion ?? raw.created_at ?? raw.fecha) ||
      new Date().toISOString(),
    ciudadano_id: asString(raw.id_ciudadano ?? raw.ciudadano_id ?? raw.id_usuario) || undefined,
    evidencia_preview: resolveApiAssetUrl(previewRaw),
  }
}

function normalizeTimelineEvent(raw: RawRecord, index: number): TimelineEvent {
  const id = asString(raw.id_historial ?? raw.id_timeline ?? raw.id, `tl-${index}`)
  const estado =
    extractStatusText(raw.estado_nuevo ?? raw.estado ?? raw.nombre_estado) || 'Actualización'

  // Only public citizen-facing fields; never read internal staff notes.
  const descripcion =
    asString(raw.comentario_publico ?? raw.descripcion ?? raw.observacion_publica ?? raw.detalle) ||
    'Actualización pública de estado.'

  const fecha =
    asString(raw.fecha_cambio ?? raw.fecha_registro ?? raw.fecha ?? raw.created_at) ||
    new Date().toISOString()

  return { id, estado, descripcion, fecha }
}

const MY_REPORTS_CACHE_TTL_MS = 60 * 1000

let mineCache: { userKey: string; items: IncidentReport[]; expiresAt: number } | null = null
let inFlightMine: { userKey: string; promise: Promise<IncidentReport[]> } | null = null

function resolveMineUserKey(citizen?: CitizenUser): string {
  return citizen?.id || getStoredToken() || 'anonymous'
}

export const reportsService = {
  invalidateMineCache() {
    mineCache = null
    inFlightMine = null
  },

  async create(payload: CreateReportPayload, citizen?: CitizenUser): Promise<CreateReportResult> {
    if (IS_DEMO_MODE) {
      if (!citizen) throw new Error('No se encontró la sesión ciudadana de demostración.')
      const created = await demoService.createReport(payload, citizen)
      return { id_incidencia: created.id, report: created }
    }

    const response = await api.post<unknown>('/incidencias', {
      titulo: payload.titulo,
      descripcion: payload.descripcion,
      ubicacion: payload.ubicacion,
      referencia: payload.referencia,
      id_categoria: payload.id_categoria,
      latitud: payload.latitud,
      longitud: payload.longitud,
    })

    if (!response || typeof response !== 'object') {
      throw new Error('La API creó la incidencia, pero no devolvió un identificador válido.')
    }

    const record = response as RawRecord
    const inner = record.data && typeof record.data === 'object' ? (record.data as RawRecord) : record
    const incident = normalizeIncident(inner)
    const idIncidencia = incident.id || asString(record.id_incidencia ?? record.id)

    if (!idIncidencia) {
      throw new Error('La API no devolvió id_incidencia al crear la incidencia.')
    }

    this.invalidateMineCache()

    return {
      id_incidencia: idIncidencia,
      report: { ...incident, id: idIncidencia },
    }
  },

  async getPublicMapReports(): Promise<IncidentReport[]> {
    if (IS_DEMO_MODE) return demoService.getAllReports()
    // The FastAPI contract does not include a public map listing endpoint yet.
    return []
  },

  async getMine(citizen?: CitizenUser, options?: { forceRefresh?: boolean }): Promise<IncidentReport[]> {
    if (IS_DEMO_MODE) {
      if (!citizen) return []
      return demoService.getMyReports(citizen.id)
    }

    const forceRefresh = Boolean(options?.forceRefresh)
    const userKey = resolveMineUserKey(citizen)

    if (!forceRefresh && mineCache && mineCache.userKey === userKey && Date.now() < mineCache.expiresAt) {
      return mineCache.items
    }

    if (!forceRefresh && inFlightMine && inFlightMine.userKey === userKey) {
      return inFlightMine.promise
    }

    const requestPromise = (async () => {
      const response = await api.get<unknown>('/incidencias/mis-reportes')
      const normalized = extractArray(response, ['data', 'items', 'results', 'incidencias', 'reportes']).map(normalizeIncident)
      mineCache = {
        userKey,
        items: normalized,
        expiresAt: Date.now() + MY_REPORTS_CACHE_TTL_MS,
      }
      return normalized
    })()

    inFlightMine = { userKey, promise: requestPromise }
    try {
      return await requestPromise
    } finally {
      if (inFlightMine?.promise === requestPromise) {
        inFlightMine = null
      }
    }
  },

  async getById(
    id: string,
    citizen?: CitizenUser,
    options?: { forceRefresh?: boolean },
  ): Promise<IncidentReport | null> {
    if (IS_DEMO_MODE) {
      if (!citizen) return null
      return demoService.getReportById(id, citizen.id)
    }

    // Active FastAPI contract resolves incident details from mis-reportes + /timeline + /evidencias
    // (there is no GET /incidencias/{id} endpoint, so we avoid unnecessary 404 requests).
    const mine = await this.getMine(citizen, options)
    return mine.find((item) => item.id === String(id)) ?? null
  },

  async getTimeline(id: string, demoReport?: IncidentReport | null): Promise<TimelineEvent[]> {
    if (IS_DEMO_MODE) {
      if (!demoReport) return []
      return demoService.getPublicTimeline(demoReport as DemoReport)
    }

    const response = await api.get<unknown>(`/incidencias/${encodeURIComponent(id)}/timeline`)
    return extractArray(response, ['data', 'items', 'results', 'timeline', 'historial']).map(normalizeTimelineEvent)
  },
}

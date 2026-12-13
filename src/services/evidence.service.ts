import { IS_DEMO_MODE, resolveApiAssetUrl } from '../config/app.config'
import { demoService } from './demo.service'
import { api } from './api'
import { reportsService } from './reports.service'
import type { IncidentEvidence } from '../types/report.types'

type RawRecord = Record<string, unknown>

function extractEvidenceArray(payload: unknown): RawRecord[] {
  if (Array.isArray(payload)) return payload.filter((item): item is RawRecord => Boolean(item && typeof item === 'object'))
  if (!payload || typeof payload !== 'object') return []
  const record = payload as RawRecord
  const candidate = record.data ?? record.items ?? record.results ?? record.evidencias
  if (Array.isArray(candidate)) {
    return candidate.filter((item): item is RawRecord => Boolean(item && typeof item === 'object'))
  }
  return []
}

function normalizeEvidence(raw: RawRecord, index = 0): IncidentEvidence | null {
  const rawUrl =
    (typeof raw.url === 'string' && raw.url) ||
    (typeof raw.archivo_url === 'string' && raw.archivo_url) ||
    (typeof raw.ruta_archivo === 'string' && raw.ruta_archivo) ||
    (typeof raw.evidencia_url === 'string' && raw.evidencia_url) ||
    (typeof raw.ruta === 'string' && raw.ruta) ||
    (typeof raw.path === 'string' && raw.path) ||
    ''

  const resolvedUrl = resolveApiAssetUrl(rawUrl)
  if (!resolvedUrl) return null

  const idValue = raw.id_evidencia ?? raw.id ?? `evidence-${index}`
  const descripcion = typeof raw.descripcion === 'string' ? raw.descripcion : null
  const fechaSubida =
    (typeof raw.fecha_subida === 'string' && raw.fecha_subida) ||
    (typeof raw.created_at === 'string' && raw.created_at) ||
    (typeof raw.fecha_registro === 'string' && raw.fecha_registro) ||
    null

  return {
    id: String(idValue),
    url: resolvedUrl,
    descripcion,
    fecha_subida: fechaSubida,
  }
}

export const evidenceService = {
  async upload(incidentId: string | number, file: File, descripcion?: string): Promise<IncidentEvidence | null> {
    if (IS_DEMO_MODE) {
      return demoService.uploadEvidence(String(incidentId), file, descripcion)
    }

    const formData = new FormData()
    formData.append('archivo', file)
    if (descripcion && descripcion.trim()) {
      formData.append('descripcion', descripcion.trim())
    }

    const response = await api.postForm<unknown>(
      `/incidencias/${encodeURIComponent(String(incidentId))}/evidencias`,
      formData,
    )
    reportsService.invalidateMineCache()

    if (response && typeof response === 'object') {
      const record = response as RawRecord
      const candidate = (record.data && typeof record.data === 'object' ? (record.data as RawRecord) : record)
      return normalizeEvidence(candidate)
    }
    return null
  },

  async getByIncident(incidentId: string | number): Promise<IncidentEvidence[]> {
    if (IS_DEMO_MODE) {
      return demoService.getEvidencesByReport(String(incidentId))
    }

    const response = await api.get<unknown>(
      `/incidencias/${encodeURIComponent(String(incidentId))}/evidencias`,
    )
    return extractEvidenceArray(response)
      .map((item, index) => normalizeEvidence(item, index))
      .filter((item): item is IncidentEvidence => item !== null)
  },
}

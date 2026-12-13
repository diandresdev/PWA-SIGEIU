export type IncidentStatus = 'Pendiente' | 'En proceso' | 'Resuelta'

export interface CreateReportPayload {
  titulo: string
  descripcion: string
  ubicacion: string
  referencia: string
  id_categoria: string | number
  latitud: number
  longitud: number
}

export interface TimelineEvent {
  id: string
  estado: string
  descripcion: string
  fecha: string
}

export interface IncidentEvidence {
  id: string
  url: string
  descripcion?: string | null
  fecha_subida?: string | null
}

export interface IncidentReport {
  id: string
  codigo: string
  titulo: string
  descripcion: string
  ubicacion: string
  referencia: string
  id_categoria: string | number
  categoria_nombre: string
  latitud: number
  longitud: number
  estado: IncidentStatus
  estado_raw?: string
  fecha_registro: string
  ciudadano_id?: string
  evidencia_preview?: string | null
  timeline?: TimelineEvent[]
}

export interface CreateReportResult {
  id_incidencia: string
  report: IncidentReport | null
}

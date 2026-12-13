import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, CalendarDays, Clock3, MapPin, ShieldCheck } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { categoriesService } from '../../services/categories.service'
import { evidenceService } from '../../services/evidence.service'
import { reportsService } from '../../services/reports.service'
import type { IncidentEvidence, IncidentReport, IncidentStatus, TimelineEvent } from '../../types/report.types'

const statusClass: Record<IncidentStatus, string> = {
  Pendiente: 'status-pending',
  'En proceso': 'status-progress',
  Resuelta: 'status-resolved',
}

function formatDate(value?: string | null) {
  if (!value) return 'Fecha no disponible'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Fecha no disponible'
  return new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeStyle: 'short' }).format(date)
}

function Timeline({ events }: { events: TimelineEvent[] }) {
  if (events.length === 0) {
    return <p className="mt-4 text-xs leading-6 text-slate-500">Aún no hay actualizaciones públicas registradas en el historial.</p>
  }

  return (
    <ol className="timeline-list">
      {events.map((event, index) => (
        <li className={`timeline-item${index === events.length - 1 ? ' latest' : ''}`} key={event.id}>
          <span className="timeline-marker"><span /></span>
          <div className="timeline-content">
            <div className="timeline-heading"><strong>{event.estado}</strong><time>{formatDate(event.fecha)}</time></div>
            <p>{event.descripcion}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function ReportDetailPage() {
  const { id = '' } = useParams()
  const location = useLocation()
  const stateReport = (location.state as { report?: IncidentReport } | null)?.report ?? null
  const validStateReport = stateReport && stateReport.id === String(id) ? stateReport : null
  const { currentUser } = useAuth()
  const [report, setReport] = useState<IncidentReport | null>(validStateReport)
  const [timeline, setTimeline] = useState<TimelineEvent[]>([])
  const [evidences, setEvidences] = useState<IncidentEvidence[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [secondaryWarning, setSecondaryWarning] = useState('')

  const loadDetail = useCallback(async (forceRefresh = false) => {
    setLoading(true)
    setError('')
    setSecondaryWarning('')
    try {
      const [resolvedReport, categoryList] = await Promise.all([
        !forceRefresh && validStateReport
          ? Promise.resolve(validStateReport)
          : reportsService.getById(id, currentUser ?? undefined, { forceRefresh }),
        categoriesService.getAll({ forceRefresh }).catch(() => []),
      ])

      if (!resolvedReport) {
        setReport(null)
        setTimeline([])
        setEvidences([])
        return
      }

      const matchedCategory = categoryList.find((cat) => String(cat.id) === String(resolvedReport.id_categoria))
      const enrichedReport: IncidentReport = {
        ...resolvedReport,
        categoria_nombre:
          resolvedReport.categoria_nombre && resolvedReport.categoria_nombre !== 'Incidencia urbana'
            ? resolvedReport.categoria_nombre
            : (matchedCategory?.nombre ?? resolvedReport.categoria_nombre),
      }

      const [timelineRes, evidenceRes] = await Promise.allSettled([
        reportsService.getTimeline(id, enrichedReport),
        evidenceService.getByIncident(id),
      ])

      const warnings: string[] = []
      if (timelineRes.status === 'fulfilled') {
        setTimeline(timelineRes.value)
      } else {
        setTimeline([])
        warnings.push('el historial de seguimiento')
      }

      if (evidenceRes.status === 'fulfilled') {
        setEvidences(evidenceRes.value)
      } else {
        setEvidences([])
        warnings.push('las evidencias fotográficas')
      }

      if (warnings.length > 0) {
        setSecondaryWarning(`No se pudo cargar ${warnings.join(' ni ')}.`)
      }

      setReport(enrichedReport)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo cargar el detalle de la incidencia.')
    } finally {
      setLoading(false)
    }
  }, [id, currentUser, validStateReport])

  useEffect(() => {
    void loadDetail()
  }, [loadDetail])

  if (loading) return <main className="portal-content"><div className="empty-panel">Cargando el detalle del reporte...</div></main>
  if (error) {
    return (
      <main className="portal-content">
        <div className="empty-panel">
          <h2>No pudimos cargar el reporte</h2>
          <p>{error}</p>
          <button type="button" className="secondary-link mt-4" onClick={() => void loadDetail(true)}>Reintentar</button>
        </div>
      </main>
    )
  }
  if (!report) return <main className="portal-content"><div className="empty-panel"><h2>No encontramos esta incidencia</h2><p>Comprueba que el reporte pertenezca a tu cuenta.</p><Link to="/mis-reportes" className="secondary-link">Volver a mis incidencias <ArrowLeft size={15} /></Link></div></main>

  const primaryImage = evidences[0]?.url || report.evidencia_preview || null
  const extraEvidences = evidences.slice(1)
  const latDisplay = Number.isFinite(report.latitud) ? report.latitud.toFixed(6) : '—'
  const lngDisplay = Number.isFinite(report.longitud) ? report.longitud.toFixed(6) : '—'

  return (
    <main className="portal-content">
      <Link to="/mis-reportes" className="back-link"><ArrowLeft size={16} /> Volver a mis incidencias</Link>
      <div className="detail-heading">
        <div>
          <span className="eyebrow">DETALLE DE INCIDENCIA · {report.categoria_nombre}</span>
          <h1 className="portal-page-title">{report.titulo}</h1>
          <p className="report-code">Código {report.codigo}</p>
        </div>
        <span className={`status-badge status-badge-large ${statusClass[report.estado] ?? 'status-pending'}`}>
          {report.estado_raw || report.estado}
        </span>
      </div>

      {secondaryWarning && (
        <div className="form-error mb-4 flex items-center justify-between gap-3" role="alert">
          <span>{secondaryWarning}</span>
          <button type="button" className="shrink-0 font-bold underline" onClick={() => void loadDetail(true)}>Reintentar</button>
        </div>
      )}

      <div className="detail-grid">
        <section className="detail-main-card">
          {primaryImage ? (
            <div>
              <img className="detail-evidence" src={primaryImage} alt="Fotografía de evidencia de la incidencia" />
              {evidences[0]?.descripcion && (
                <p className="border-b border-slate-100 bg-slate-50 px-5 py-2.5 text-xs text-slate-600">{evidences[0].descripcion}</p>
              )}
            </div>
          ) : (
            <div className="detail-evidence-placeholder"><MapPin size={34} /><span>Sin fotografía de evidencia</span></div>
          )}

          {extraEvidences.length > 0 && (
            <div className="grid grid-cols-2 gap-3 border-b border-slate-100 p-4 sm:grid-cols-3">
              {extraEvidences.map((item) => (
                <figure key={item.id} className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  <img src={item.url} alt={item.descripcion || 'Evidencia adicional'} className="h-28 w-full object-cover" />
                  {item.descripcion && <figcaption className="p-2 text-[11px] text-slate-600">{item.descripcion}</figcaption>}
                </figure>
              ))}
            </div>
          )}

          <div className="detail-body">
            <h2>Descripción del problema</h2>
            <p className="detail-description">{report.descripcion}</p>
            <div className="detail-info-grid">
              <div><span>Referencia</span><strong>{report.referencia}</strong></div>
              <div><span>Ubicación</span><strong>{report.ubicacion}</strong></div>
              <div><span>Latitud</span><strong>{latDisplay}</strong></div>
              <div><span>Longitud</span><strong>{lngDisplay}</strong></div>
            </div>
            <div className="detail-created"><CalendarDays size={16} /> Registrada el {formatDate(report.fecha_registro)}</div>
          </div>
        </section>

        <aside className="timeline-card">
          <div className="timeline-card-title"><div className="timeline-title-icon"><Clock3 size={19} /></div><div><h2>Seguimiento</h2><p>Historial de cambios de estado</p></div></div>
          <Timeline events={timeline} />
          <div className="privacy-note"><ShieldCheck size={17} /><p>Este seguimiento muestra únicamente los estados y actualizaciones públicas de tu incidencia.</p></div>
        </aside>
      </div>
    </main>
  )
}

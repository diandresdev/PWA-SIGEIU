import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle, ArrowRight, Bell, Building2, ClipboardList, Clock3, Droplets,
  Lightbulb, MapPin, PawPrint, ShieldCheck, Sparkles, Store, TrafficCone,
  Trees, Trash2, Volume2, Armchair, Construction,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useJurisdiction } from '../../context/JurisdictionContext'
import { categoriesService } from '../../services/categories.service'
import { reportsService } from '../../services/reports.service'
import type { Category } from '../../types/category.types'
import type { IncidentReport, IncidentStatus } from '../../types/report.types'

const statusClass: Record<IncidentStatus, string> = {
  Pendiente: 'status-pending',
  'En proceso': 'status-progress',
  Resuelta: 'status-resolved',
}

const categoryIcons: Record<number, LucideIcon> = {
  1: Lightbulb,
  2: Construction,
  3: Trash2,
  4: Trees,
  5: ShieldCheck,
  6: TrafficCone,
  7: Droplets,
  8: Volume2,
  9: Store,
  10: Armchair,
  11: PawPrint,
  12: AlertTriangle,
}

const notices = [
  {
    date: '05 dic 2026', tag: 'Obras viales', title: 'Plan nocturno de bacheo en ejes del Cercado de Lima',
    summary: 'Cuadrillas técnicas intervienen tramos prioritarios durante el horario nocturno.',
  },
  {
    date: '03 dic 2026', tag: 'Limpieza', title: 'Horarios de recolección selectiva en el Centro Histórico',
    summary: 'Conoce los puntos autorizados y horarios para la disposición de residuos domiciliarios.',
  },
  {
    date: '01 dic 2026', tag: 'Alumbrado', title: 'Renovación de luminarias LED en plazas y alamedas',
    summary: 'Sustitución progresiva para mejorar la iluminación de los espacios públicos.',
  },
]

function formatDate(value?: string) {
  if (!value) return 'Fecha no disponible'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Fecha no disponible'
  return new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

export function HomePage() {
  const { currentUser } = useAuth()
  const { jurisdiction } = useJurisdiction()
  const navigate = useNavigate()
  const [reports, setReports] = useState<IncidentReport[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const loadDashboard = useCallback(async (forceRefresh = false) => {
    setLoading(true)
    setLoadError('')
    try {
      const [reportItems, categoryItems] = await Promise.all([
        reportsService.getMine(currentUser ?? undefined, { forceRefresh }),
        categoriesService.getAll({ forceRefresh }),
      ])
      const activeCategories = categoryItems.filter((item) => item.activa !== false)
      const catMap = new Map(activeCategories.map((cat) => [String(cat.id), cat.nombre]))
      setCategories(activeCategories)
      setReports(reportItems.map((item) => ({
        ...item,
        categoria_nombre:
          item.categoria_nombre && item.categoria_nombre !== 'Incidencia urbana'
            ? item.categoria_nombre
            : (catMap.get(String(item.id_categoria)) ?? item.categoria_nombre),
      })))
    } catch (cause) {
      setLoadError(cause instanceof Error ? cause.message : 'No se pudo cargar la información del portal.')
    } finally {
      setLoading(false)
    }
  }, [currentUser])

  useEffect(() => {
    void loadDashboard()
  }, [loadDashboard])

  const counts = {
    total: reports.length,
    pending: reports.filter((report) => report.estado === 'Pendiente').length,
    progress: reports.filter((report) => report.estado === 'En proceso').length,
    resolved: reports.filter((report) => report.estado === 'Resuelta').length,
  }
  const resolvedReports = reports.filter((report) => report.estado === 'Resuelta').slice(0, 3)

  function openCategory(category: Category) {
    navigate('/reportar', { state: { categoryId: String(category.id) } })
  }

  return (
    <main className="portal-content home-page-content">
      <section className="welcome-hero original-home-hero">
        <div className="welcome-copy">
          <span className="welcome-eyebrow"><Sparkles size={14} /> SIGEIU CIUDADANO · {jurisdiction.corto.toUpperCase()}</span>
          <h1>Hola, {currentUser?.nombres?.trim().split(' ')[0] || 'vecino(a)'}.</h1>
          <p>¿Detectaste un problema en la vía pública? Reporta incidencias urbanas y sigue su atención desde un solo lugar.</p>
          <Link to="/reportar" className="welcome-cta">Reportar incidencia con foto y GPS <ArrowRight size={17} /></Link>
        </div>
        <div className="welcome-illustration" aria-hidden="true">
          <div className="illustration-circle circle-one" />
          <div className="illustration-circle circle-two" />
          <div className="illustration-pin"><MapPin size={38} /></div>
          <div className="illustration-label"><ShieldCheck size={15} /> Tu voz cuenta</div>
        </div>
      </section>

      {loadError && (
        <div className="form-error mt-4 flex items-center justify-between gap-3" role="alert">
          <span>{loadError}</span>
          <button type="button" className="shrink-0 font-bold underline" onClick={() => void loadDashboard(true)}>Reintentar</button>
        </div>
      )}

      <div className="home-overview-grid">
        <section className="home-main-column">
          <div className="section-title-row compact-section-title">
            <div><span className="eyebrow">RESUMEN DE ACTIVIDAD</span><h2 className="portal-section-title">Tus incidencias</h2></div>
            <Link to="/mis-reportes" className="text-link">Ver historial <ArrowRight size={15} /></Link>
          </div>
          <section className="stats-grid" aria-label="Resumen de incidencias">
            <article className="stat-card stat-total"><div className="stat-icon"><ClipboardList size={19} /></div><span>Total registradas</span><strong>{loading ? '—' : counts.total}</strong><small>Incidencias enviadas</small></article>
            <article className="stat-card stat-pending"><div className="stat-icon"><Clock3 size={19} /></div><span>Pendientes</span><strong>{loading ? '—' : counts.pending}</strong><small>Por evaluar</small></article>
            <article className="stat-card stat-progress"><div className="stat-icon"><Building2 size={19} /></div><span>En proceso</span><strong>{loading ? '—' : counts.progress}</strong><small>En atención</small></article>
            <article className="stat-card stat-resolved"><div className="stat-icon"><ShieldCheck size={19} /></div><span>Resueltas</span><strong>{loading ? '—' : counts.resolved}</strong><small>Atención completada</small></article>
          </section>

          <section className="recent-section">
            <div className="section-title-row compact-section-title">
              <div><span className="eyebrow">SEGUIMIENTO CIUDADANO</span><h2 className="portal-section-title">Últimas atenciones resueltas</h2></div>
              <Link to="/mis-reportes" className="text-link">Ver todas <ArrowRight size={15} /></Link>
            </div>
            {loading ? <div className="empty-panel">Cargando tus incidencias...</div> : resolvedReports.length === 0 ? (
              <div className="empty-panel"><div className="empty-icon"><ClipboardList size={24} /></div><h3>Aún no tienes incidencias resueltas</h3><p>Cuando una incidencia sea atendida, aparecerá en esta sección.</p></div>
            ) : (
              <div className="recent-list">
                {resolvedReports.map((report) => (
                  <Link to={`/mis-reportes/${report.id}`} state={{ report }} className="recent-item" key={report.id}>
                    <div className="recent-item-icon"><ShieldCheck size={19} /></div>
                    <div className="recent-item-main"><strong>{report.titulo}</strong><span>{report.ubicacion} · {formatDate(report.fecha_registro)}</span><small>{report.codigo}</small></div>
                    <span className={`status-badge ${statusClass[report.estado] ?? 'status-pending'}`}>{report.estado_raw || report.estado}</span>
                    <ArrowRight className="recent-arrow" size={17} />
                  </Link>
                ))}
              </div>
            )}
          </section>
        </section>

        <aside className="home-side-column">
          <section className="quick-report-panel">
            <div className="section-title-row compact-section-title">
              <div><span className="eyebrow">ACCESO DIRECTO</span><h2 className="portal-section-title">Reporte rápido</h2></div>
              <span className="quick-category-count">{categories.length} áreas</span>
            </div>
            <p className="quick-report-intro">Selecciona una categoría para comenzar a registrar una incidencia.</p>
            <div className="quick-category-grid">
              {categories.map((category) => {
                const Icon = categoryIcons[Number(category.id)] ?? MapPin
                return (
                  <button type="button" className="quick-category-card" key={category.id} onClick={() => openCategory(category)}>
                    <span className="quick-category-icon" style={{ background: category.background ?? '#E0F2FE', color: category.color ?? '#0369A1' }}><Icon size={19} /></span>
                    <strong>{category.nombre}</strong>
                    <small>{category.sla ? `SLA ${category.sla}` : 'Registrar reporte'}</small>
                  </button>
                )
              })}
            </div>
            <Link to="/reportar" className="quick-all-categories">Ver formulario completo <ArrowRight size={15} /></Link>
          </section>
        </aside>
      </div>

      <section className="municipal-notices-section">
        <div className="section-title-row compact-section-title">
          <div><span className="eyebrow">INFORMACIÓN LOCAL</span><h2 className="portal-section-title">Avisos municipales</h2></div>
          <span className="notice-demo-label"><Bell size={13} /> Comunicados referenciales</span>
        </div>
        <div className="municipal-notices-grid">
          {notices.map((notice) => (
            <article className="municipal-notice-card" key={notice.title}>
              <div className="municipal-notice-meta"><span>{notice.tag}</span><time>{notice.date}</time></div>
              <h3>{notice.title}</h3>
              <p>{notice.summary}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="help-strip"><div className="help-strip-icon"><ShieldCheck size={20} /></div><div><strong>¿Cómo funciona SIGEIU?</strong><p>Registra la incidencia, ubícala en el mapa y consulta los cambios de estado desde tu historial.</p></div><Link to="/mapa">Explorar mapa <ArrowRight size={15} /></Link></section>
    </main>
  )
}

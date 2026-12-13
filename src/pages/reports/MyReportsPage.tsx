import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowRight, ClipboardList, MapPin, Search, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { categoriesService } from '../../services/categories.service'
import { reportsService } from '../../services/reports.service'
import type { IncidentReport, IncidentStatus } from '../../types/report.types'

const statusClass: Record<IncidentStatus, string> = {
  Pendiente: 'status-pending',
  'En proceso': 'status-progress',
  Resuelta: 'status-resolved',
}

function formatDate(value?: string) {
  if (!value) return 'Fecha no disponible'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Fecha no disponible'
  return new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
}

export function MyReportsPage() {
  const { currentUser } = useAuth()
  const [reports, setReports] = useState<IncidentReport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('Todas')
  const [query, setQuery] = useState('')

  const loadReports = useCallback(async (forceRefresh = false) => {
    setLoading(true)
    setError('')
    try {
      const [items, categoryList] = await Promise.all([
        reportsService.getMine(currentUser ?? undefined, { forceRefresh }),
        categoriesService.getAll({ forceRefresh }).catch(() => []),
      ])
      const catMap = new Map(categoryList.map((cat) => [String(cat.id), cat.nombre]))
      setReports(items.map((item) => ({
        ...item,
        categoria_nombre:
          item.categoria_nombre && item.categoria_nombre !== 'Incidencia urbana'
            ? item.categoria_nombre
            : (catMap.get(String(item.id_categoria)) ?? item.categoria_nombre),
      })))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudieron cargar tus incidencias.')
    } finally {
      setLoading(false)
    }
  }, [currentUser])

  useEffect(() => {
    void loadReports()
  }, [loadReports])

  const filteredReports = useMemo(() => reports.filter((report) => {
    const matchesStatus = filter === 'Todas' || report.estado === filter
    const search = query.trim().toLowerCase()
    const matchesSearch = !search || [report.codigo, report.titulo, report.categoria_nombre, report.descripcion, report.ubicacion]
      .some((value) => (value ?? '').toLowerCase().includes(search))
    return matchesStatus && matchesSearch
  }), [reports, filter, query])

  return (
    <main className="portal-content">
      <div className="page-heading-row">
        <div><span className="eyebrow">HISTORIAL CIUDADANO</span><h1 className="portal-page-title">Mis incidencias</h1><p className="portal-page-description">Consulta los reportes que has registrado y revisa su estado actual.</p></div>
        <Link to="/reportar" className="page-primary-link">Nuevo reporte <ArrowRight size={16} /></Link>
      </div>

      <section className="reports-toolbar">
        <label className="reports-search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por código, título, categoría o ubicación" /></label>
        <label className="reports-filter"><SlidersHorizontal size={16} /><select value={filter} onChange={(event) => setFilter(event.target.value)}><option>Todas</option><option>Pendiente</option><option>En proceso</option><option>Resuelta</option></select></label>
      </section>

      {loading ? <div className="empty-panel">Cargando el historial...</div> : error ? (
        <div className="empty-panel"><h3>No se pudo cargar el historial</h3><p>{error}</p><button type="button" className="secondary-link mt-4" onClick={() => void loadReports(true)}>Reintentar</button></div>
      ) : filteredReports.length === 0 ? (
        <div className="empty-panel"><div className="empty-icon"><ClipboardList size={24} /></div><h3>{reports.length ? 'No encontramos resultados' : 'Todavía no tienes reportes'}</h3><p>{reports.length ? 'Prueba con otra búsqueda o cambia el filtro de estado.' : 'Registra una incidencia para comenzar a hacer seguimiento.'}</p>{!reports.length && <Link to="/reportar" className="secondary-link">Registrar incidencia <ArrowRight size={15} /></Link>}</div>
      ) : (
        <>
          <div className="reports-table-wrap">
            <table className="reports-table">
              <thead><tr><th>Código</th><th>Incidencia</th><th>Ubicación</th><th>Fecha</th><th>Estado</th><th /></tr></thead>
              <tbody>
                {filteredReports.map((report) => (
                  <tr key={report.id}>
                    <td><strong className="table-report-code">{report.codigo}</strong></td>
                    <td><strong>{report.titulo}</strong><small>{report.categoria_nombre} · {report.descripcion}</small></td>
                    <td><span className="table-location"><MapPin size={13} />{report.ubicacion}</span></td>
                    <td>{formatDate(report.fecha_registro)}</td>
                    <td><span className={`status-badge ${statusClass[report.estado] ?? 'status-pending'}`}>{report.estado_raw || report.estado}</span></td>
                    <td><Link to={`/mis-reportes/${report.id}`} state={{ report }} className="table-open-link" aria-label={`Ver reporte ${report.codigo}`}><ArrowRight size={17} /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="reports-list">
            {filteredReports.map((report) => (
              <Link to={`/mis-reportes/${report.id}`} state={{ report }} className="report-list-card" key={report.id}>
                <div className="report-thumb">{report.evidencia_preview ? <img src={report.evidencia_preview} alt="Evidencia del reporte" /> : <MapPin size={24} />}</div>
                <div className="report-list-content">
                  <div className="report-list-top"><span className="report-code">{report.codigo}</span><span className={`status-badge ${statusClass[report.estado] ?? 'status-pending'}`}>{report.estado_raw || report.estado}</span></div>
                  <h2>{report.titulo}</h2>
                  <p>{report.categoria_nombre} · {report.descripcion}</p>
                  <div className="report-list-meta"><span><MapPin size={14} />{report.ubicacion}</span><span>{formatDate(report.fecha_registro)}</span></div>
                </div>
                <ArrowRight className="report-list-arrow" size={19} />
              </Link>
            ))}
          </div>
        </>
      )}
    </main>
  )
}

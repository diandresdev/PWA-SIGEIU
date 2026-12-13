import { useCallback, useEffect, useMemo, useState } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { ArrowRight, ListFilter, MapPin, MapPinned, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import { reportsService } from '../../services/reports.service'
import { categoriesService } from '../../services/categories.service'
import type { Category } from '../../types/category.types'
import { useAuth } from '../../context/AuthContext'
import type { IncidentReport, IncidentStatus } from '../../types/report.types'
import { IS_DEMO_MODE } from '../../config/app.config'

const limaCenter: [number, number] = [-12.0464, -77.0428]
const mapPin = new L.Icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})

const statusClass: Record<IncidentStatus, string> = {
  Pendiente: 'status-pending',
  'En proceso': 'status-progress',
  Resuelta: 'status-resolved',
}

function MapFocus({ report }: { report: IncidentReport | null }) {
  const map = useMap()
  useEffect(() => {
    if (report && Number.isFinite(report.latitud) && Number.isFinite(report.longitud)) {
      map.flyTo([report.latitud, report.longitud], Math.max(map.getZoom(), 15), { duration: 0.45 })
    }
  }, [map, report])
  return null
}

function formatShortDate(value?: string) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'short' }).format(date)
}

export function MapPage() {
  const { currentUser } = useAuth()
  const [reports, setReports] = useState<IncidentReport[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [status, setStatus] = useState('Todas')
  const [categoryFilter, setCategoryFilter] = useState('Todas')
  const [query, setQuery] = useState('')

  const loadMapData = useCallback(async (forceRefresh = false) => {
    setLoading(true)
    setError('')
    try {
      const [items, categoryItems] = await Promise.all([
        reportsService.getPublicMapReports(),
        categoriesService.getAll({ forceRefresh }),
      ])
      setReports(items)
      setCategories(categoryItems.filter((item) => item.activa !== false))
      setSelectedId((prev) => prev ?? items[0]?.id ?? null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo cargar el mapa.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadMapData()
  }, [loadMapData])

  const filtered = useMemo(() => reports.filter((report) => {
    const statusMatch = status === 'Todas' || report.estado === status
    const categoryMatch = categoryFilter === 'Todas' || String(report.id_categoria) === categoryFilter
    const term = query.trim().toLowerCase()
    const textMatch = !term || [report.codigo, report.titulo, report.categoria_nombre, report.ubicacion, report.descripcion]
      .some((value) => (value ?? '').toLowerCase().includes(term))
    return statusMatch && categoryMatch && textMatch
  }), [reports, status, categoryFilter, query])

  const selected = filtered.find((report) => report.id === selectedId) ?? filtered[0] ?? null

  return (
    <main className="portal-content map-page-content">
      <div className="page-heading-row map-page-heading">
        <div>
          <span className="eyebrow">INCIDENCIAS GEOREFERENCIADAS</span>
          <h1 className="portal-page-title">Mapa de incidencias</h1>
          <p className="portal-page-description">Explora los reportes registrados en el mapa y revisa su estado de atención.</p>
        </div>
        <div className="map-total-pill"><MapPinned size={16} /> {filtered.length} reportes en el mapa</div>
      </div>

      <div className="map-toolbar">
        <label className="reports-search map-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por código, título, categoría o ubicación" /></label>
        <label className="reports-filter map-filter"><ListFilter size={16} /><select value={status} onChange={(event) => setStatus(event.target.value)}><option>Todas</option><option>Pendiente</option><option>En proceso</option><option>Resuelta</option></select></label>
        <label className="reports-filter map-category-filter"><MapPinned size={16} /><select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="Todas">Todas las categorías</option>{categories.map((category) => <option key={category.id} value={String(category.id)}>{category.nombre}</option>)}</select></label>
      </div>

      <section className="map-overview-grid">
        <div className="map-overview-frame">
          <MapContainer center={limaCenter} zoom={12} scrollWheelZoom className="h-full w-full">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapFocus report={selected} />
            {filtered.map((report) => (
              <Marker key={report.id} position={[report.latitud, report.longitud]} icon={mapPin} eventHandlers={{ click: () => setSelectedId(report.id) }}>
                <Popup>
                  <strong>{report.titulo}</strong><br />
                  {report.codigo} · {report.categoria_nombre}<br />
                  {report.ubicacion}<br />
                  <span>{report.estado_raw || report.estado}</span><br />
                  {report.ciudadano_id && report.ciudadano_id === currentUser?.id ? <Link to={`/mis-reportes/${report.id}`} state={{ report }}>Ver detalle</Link> : <span>Incidencia urbana registrada</span>}
                </Popup>
              </Marker>
            ))}
          </MapContainer>
          <div className="map-overlay-caption">
            <MapPin size={14} /> {IS_DEMO_MODE ? 'Vista referencial de incidencias de demostración' : 'Mapa urbano SIGEIU'}
          </div>
        </div>

        <aside className="map-report-panel">
          <div className="map-report-panel-heading">
            <div><span className="eyebrow">LISTADO GEOREFERENCIADO</span><h2>Reportes en la zona</h2></div>
            <span>{filtered.length}</span>
          </div>
          {loading ? <div className="empty-panel">Cargando incidencias del mapa...</div> : error ? (
            <div className="empty-panel"><h3>Error al cargar el mapa</h3><p>{error}</p><button type="button" className="secondary-link mt-4" onClick={() => void loadMapData(true)}>Reintentar</button></div>
          ) : filtered.length === 0 ? (
            <div className="empty-panel">
              <div className="empty-icon"><MapPin size={22} /></div>
              <h3>No hay incidencias para mostrar</h3>
              <p>{IS_DEMO_MODE ? 'Prueba con otro estado o término de búsqueda.' : 'El listado público del mapa aún no está conectado a un endpoint público en la API.'}</p>
            </div>
          ) : (
            <div className="map-report-list">
              {filtered.map((report) => (
                <button type="button" key={report.id} className={`map-report-item${selected?.id === report.id ? ' selected' : ''}`} onClick={() => setSelectedId(report.id)}>
                  <div className="map-report-item-top"><span>{report.codigo}</span><span className={`status-badge ${statusClass[report.estado] ?? 'status-pending'}`}>{report.estado_raw || report.estado}</span></div>
                  <strong>{report.titulo}</strong>
                  <p>{report.ubicacion}</p>
                  <small>{formatShortDate(report.fecha_registro)} · {report.referencia}</small>
                  <span className="map-report-item-arrow"><ArrowRight size={15} /></span>
                </button>
              ))}
            </div>
          )}
          <div className="map-report-footnote">
            {IS_DEMO_MODE
              ? 'En el modo demostración se muestran los reportes guardados localmente. El mapa público se conectará a FastAPI cuando exista su endpoint.'
              : 'Consulta tus propios reportes y su seguimiento detallado desde la sección Mis incidencias.'}
          </div>
        </aside>
      </section>
    </main>
  )
}

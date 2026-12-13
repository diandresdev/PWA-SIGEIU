import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell, ChevronDown, ClipboardCheck, Compass, FilePlus2, Home, LogOut,
  MapPinned, ShieldCheck, UserRound, WifiOff,
} from 'lucide-react'
import { IS_DEMO_MODE } from '../config/app.config'
import { useAuth } from '../context/AuthContext'
import { JURISDICTIONS, useJurisdiction } from '../context/JurisdictionContext'
import { MunicipalityWordmark } from '../components/common/BrandMark'

const navItems = [
  { to: '/inicio', label: 'Inicio', short: 'Inicio', icon: Home },
  { to: '/mapa', label: 'Mapa de incidencias', short: 'Mapa', icon: MapPinned },
  { to: '/reportar', label: 'Reportar incidencia', short: 'Reportar', icon: FilePlus2, action: true },
  { to: '/mis-reportes', label: 'Mis incidencias', short: 'Mis casos', icon: ClipboardCheck },
  { to: '/perfil', label: 'Mi perfil', short: 'Perfil', icon: UserRound },
]

function getPageTitle(pathname: string) {
  if (pathname.startsWith('/reportar')) return 'Nuevo reporte'
  if (pathname.startsWith('/mis-reportes/')) return 'Detalle de incidencia'
  if (pathname.startsWith('/mis-reportes')) return 'Mis incidencias'
  if (pathname.startsWith('/mapa')) return 'Mapa de incidencias'
  if (pathname.startsWith('/perfil')) return 'Mi perfil'
  return 'Inicio ciudadano'
}

function PortalLayoutContent() {
  const { currentUser, logout } = useAuth()
  const { jurisdiction, setJurisdictionId } = useJurisdiction()
  const navigate = useNavigate()
  const location = useLocation()
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true))

  useEffect(() => {
    function handleOnline() {
      setIsOnline(true)
    }
    function handleOffline() {
      setIsOnline(false)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const firstName = currentUser?.nombres?.trim().split(' ')[0] || 'Ciudadano'
  const firstInitial = (currentUser?.nombres?.trim().charAt(0) || 'C').toUpperCase()
  const secondInitial = (currentUser?.apellidos?.trim().charAt(0) || '').toUpperCase()
  const initials = `${firstInitial}${secondInitial}`

  function handleLogout() {
    logout()
    navigate('/ingresar', { replace: true })
  }

  return (
    <div className="citizen-app">
      <aside className="citizen-sidebar">
        <NavLink to="/inicio" className="sidebar-brand" aria-label="Municipalidad de Lima, inicio">
          <MunicipalityWordmark variant="sidebar" />
        </NavLink>

        <div className="sidebar-municipality">
          <span className="municipality-overline">PORTAL CIUDADANO</span>
          <strong>Gestión de incidencias urbanas</strong>
        </div>

        <label className="sidebar-zone-label" htmlFor="sidebar-jurisdiction">Jurisdicción activa</label>
        <div className="sidebar-zone-control">
          <Compass size={16} />
          <select id="sidebar-jurisdiction" value={jurisdiction.id} onChange={(event) => setJurisdictionId(event.target.value)}>
            {JURISDICTIONS.map((item) => (
              <option key={item.id} value={item.id}>{item.corto}</option>
            ))}
          </select>
          <ChevronDown size={14} />
        </div>

        <div className="sidebar-nav-caption">MENÚ CIUDADANO</div>
        <nav className="sidebar-nav" aria-label="Navegación principal">
          {navItems.map(({ to, label, icon: Icon, action }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `sidebar-nav-link${isActive ? ' active' : ''}${action ? ' sidebar-nav-action' : ''}`}
            >
              <Icon size={19} strokeWidth={2} />
              <span>{label}</span>
              {action && <span className="sidebar-action-plus">+</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-help-card">
          <div className="sidebar-help-icon"><ShieldCheck size={19} /></div>
          <strong>Tu ciudad, tu compromiso</strong>
          <p>Reporta problemas urbanos y consulta el avance de su atención.</p>
          <span>Central Aló Lima · (01) 632-1300</span>
        </div>

        <div className="sidebar-account">
          <div className="sidebar-avatar">{initials}</div>
          <div className="sidebar-account-copy">
            <strong>{[currentUser?.nombres, currentUser?.apellidos].filter(Boolean).join(' ') || 'Ciudadano SIGEIU'}</strong>
            <span>{currentUser?.dni || currentUser?.correo || 'Sesión activa'}</span>
          </div>
          <button type="button" onClick={handleLogout} className="sidebar-logout" title="Cerrar sesión" aria-label="Cerrar sesión">
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <div className="citizen-main-column">
        <header className="citizen-topbar">
          <div className="citizen-mobile-brand" aria-label="Municipalidad de Lima">
            <MunicipalityWordmark variant="mobile" />
          </div>

          <div className="citizen-desktop-heading">
            <span>PORTAL CIUDADANO</span>
            <strong>{getPageTitle(location.pathname)}</strong>
          </div>

          <div className="citizen-topbar-actions">
            <label className="topbar-zone-select" aria-label="Seleccionar jurisdicción">
              <Compass size={16} />
              <select value={jurisdiction.id} onChange={(event) => setJurisdictionId(event.target.value)}>
                {JURISDICTIONS.map((item) => (
                  <option key={item.id} value={item.id}>{item.corto}</option>
                ))}
              </select>
              <ChevronDown size={14} />
            </label>
            {IS_DEMO_MODE && <span className="demo-pill"><span /> DEMO</span>}
            <button type="button" className="topbar-notification" onClick={() => navigate('/mis-reportes')} title="Ver mis incidencias" aria-label="Ver mis incidencias">
              <Bell size={18} />
              <i />
            </button>
            <button type="button" className="topbar-user" onClick={() => navigate('/perfil')} aria-label={`Ver perfil de ${firstName}`}>
              <span className="topbar-avatar">{initials}</span>
              <span className="topbar-user-name">{firstName}</span>
            </button>
            <button type="button" onClick={handleLogout} className="topbar-logout" title="Cerrar sesión" aria-label="Cerrar sesión">
              <LogOut size={17} />
            </button>
          </div>
        </header>

        <div className="mobile-jurisdiction-bar">
          <label className="mobile-jurisdiction-select" htmlFor="mobile-jurisdiction">
            <Compass size={15} />
            <span className="sr-only">Jurisdicción activa</span>
            <select id="mobile-jurisdiction" value={jurisdiction.id} onChange={(event) => setJurisdictionId(event.target.value)}>
              {JURISDICTIONS.map((item) => (
                <option key={item.id} value={item.id}>{item.corto}</option>
              ))}
            </select>
            <ChevronDown size={14} />
          </label>
        </div>

        {!isOnline && (
          <div className="offline-notice" role="status" aria-live="polite">
            <WifiOff size={15} className="shrink-0" />
            <span>Sin conexión a internet. Enviar reportes o actualizar datos requiere estar en línea.</span>
          </div>
        )}

        {IS_DEMO_MODE && (
          <div className="demo-notice" role="status">
            <span><strong>Modo demostración:</strong> los cambios se guardan únicamente en este navegador.</span>
          </div>
        )}

        <main className="citizen-workspace">
          <Outlet />
          <footer className="citizen-footer">SIGEIU · Sistema de Gestión de Incidencias Urbanas <span>·</span> Municipalidad Metropolitana de Lima</footer>
        </main>
      </div>

      <nav className="citizen-mobile-nav" aria-label="Navegación móvil">
        {navItems.map(({ to, short, icon: Icon, action }) => (
          <NavLink
            key={to}
            to={to}
            aria-label={short}
            className={({ isActive }) => `citizen-mobile-link${isActive ? ' active' : ''}${action ? ' mobile-report-link' : ''}`}
          >
            <span className="mobile-nav-icon"><Icon size={action ? 23 : 19} /></span>
            <span>{short}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export function PortalLayout() {
  return <PortalLayoutContent />
}

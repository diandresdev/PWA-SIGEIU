import { Link, Outlet } from 'react-router-dom'
import { ArrowLeft, LogIn } from 'lucide-react'
import { MunicipalityWordmark } from '../components/common/BrandMark'

export function PublicMapLayout() {
  return (
    <div className="public-map-layout">
      <header className="public-map-header">
        <Link to="/bienvenida" className="landing-brand" aria-label="Municipalidad de Lima, inicio"><MunicipalityWordmark variant="public-map" /></Link>
        <div className="public-map-header-actions">
          <Link to="/bienvenida" className="public-map-back"><ArrowLeft size={15} /> Volver</Link>
          <Link to="/ingresar" className="landing-login-link"><LogIn size={15} /> Ingresar</Link>
        </div>
      </header>
      <main className="public-map-main"><Outlet /></main>
    </div>
  )
}

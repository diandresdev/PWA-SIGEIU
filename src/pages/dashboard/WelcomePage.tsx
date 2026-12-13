import { ArrowRight, Clock3, LocateFixed, MapPinned, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { MunicipalityWordmark, SigeiuEmblem } from '../../components/common/BrandMark'
import { useJurisdiction, JURISDICTIONS } from '../../context/JurisdictionContext'

export function WelcomePage() {
  const { jurisdiction, setJurisdictionId } = useJurisdiction()

  return (
    <main className="landing-page">
      <header className="landing-header">
        <Link to="/bienvenida" className="landing-brand" aria-label="Municipalidad de Lima, bienvenida">
          <MunicipalityWordmark variant="landing" />
        </Link>
        <Link to="/ingresar" className="landing-login-link">Acceso ciudadano <ArrowRight size={16} /></Link>
      </header>

      <div className="landing-content">
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <span className="landing-eyebrow">SISTEMA DE GESTIÓN DE INCIDENCIAS URBANAS</span>
            <h1>Reporta y mejora tu barrio.</h1>
            <p>Tu participación ayuda a construir una ciudad más segura, limpia y ordenada. Registra problemas del espacio público y sigue el avance de su atención.</p>
            <div className="landing-actions">
              <Link to="/ingresar" className="landing-primary-button">Ingresar con mi DNI <ArrowRight size={17} /></Link>
              <Link to="/mapa-publico" className="landing-secondary-button"><MapPinned size={17} /> Explorar mapa e incidencias</Link>
            </div>
          </div>
          <div className="landing-hero-art" aria-hidden="true">
            <div className="landing-art-ring landing-art-ring-one" />
            <div className="landing-art-ring landing-art-ring-two" />
            <div className="landing-art-emblem"><SigeiuEmblem width={76} height={76} /></div>
            <div className="landing-art-label"><ShieldCheck size={15} /> Tu voz cuenta</div>
          </div>
        </section>

        <section className="landing-zone-card">
          <div className="landing-zone-icon"><MapPinned size={21} /></div>
          <div className="landing-zone-copy">
            <span className="eyebrow">ÁMBITO DE ATENCIÓN</span>
            <h2>Selecciona tu jurisdicción o zona</h2>
            <p>La zona activa para consultar la información de SIGEIU.</p>
          </div>
          <label className="landing-zone-select">
            <span className="sr-only">Jurisdicción</span>
            <select value={jurisdiction.id} onChange={(event) => setJurisdictionId(event.target.value)}>
              {JURISDICTIONS.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}
            </select>
          </label>
          <div className="landing-zone-active">Activa: <strong>{jurisdiction.corto}</strong></div>
        </section>

        <section className="landing-benefits" aria-label="Características de SIGEIU">
          <article><span className="landing-benefit-icon"><MapPinned size={19} /></span><div><strong>12 categorías urbanas</strong><p>Clasificación de incidencias para orientar su atención.</p></div></article>
          <article><span className="landing-benefit-icon"><LocateFixed size={19} /></span><div><strong>Ubicación GPS</strong><p>Marca el punto exacto desde tu celular o en el mapa.</p></div></article>
          <article><span className="landing-benefit-icon"><Clock3 size={19} /></span><div><strong>Seguimiento 24/7</strong><p>Consulta los cambios de estado de tus reportes.</p></div></article>
        </section>

        <footer className="landing-footer">
          <span>SIGEIU · Municipalidad Metropolitana de Lima</span>
          <span>Central de Emergencias Aló Lima · <strong>(01) 632-1300</strong></span>
        </footer>
      </div>
    </main>
  )
}

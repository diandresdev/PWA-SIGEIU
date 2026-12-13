import { useNavigate } from 'react-router-dom'
import { AtSign, Fingerprint, LogOut, Phone, ShieldCheck, UserRound } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export function ProfilePage() {
  const { currentUser, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  if (!isAuthenticated) return null

  const fullName = [currentUser?.nombres, currentUser?.apellidos].filter(Boolean).join(' ').trim() || 'Ciudadano SIGEIU'
  const firstInitial = (currentUser?.nombres?.trim().charAt(0) || 'C').toUpperCase()
  const secondInitial = (currentUser?.apellidos?.trim().charAt(0) || '').toUpperCase()
  const initials = `${firstInitial}${secondInitial}`

  function handleLogout() {
    logout()
    navigate('/ingresar', { replace: true })
  }

  return (
    <main className="portal-content profile-page-content">
      <div className="page-heading-row">
        <div><span className="eyebrow">CUENTA CIUDADANA</span><h1 className="portal-page-title">Mi perfil</h1><p className="portal-page-description">Consulta la información de tu cuenta registrada en SIGEIU.</p></div>
      </div>

      <section className="profile-layout">
        <div className="profile-summary-card">
          <div className="profile-avatar-large">{initials}</div>
          <h2>{fullName}</h2>
          <p>Ciudadano registrado</p>
          <span className="profile-verified"><ShieldCheck size={15} /> Sesión ciudadana activa</span>
        </div>

        <div className="profile-details-card">
          <div className="profile-details-heading"><div><span className="eyebrow">DATOS PERSONALES</span><h2>Información de la cuenta</h2></div></div>
          <div className="profile-detail-row"><div className="profile-detail-icon"><UserRound size={18} /></div><div><span>Nombres y apellidos</span><strong>{fullName}</strong></div></div>
          <div className="profile-detail-row"><div className="profile-detail-icon"><Fingerprint size={18} /></div><div><span>Documento de identidad</span><strong>{currentUser?.dni || 'No disponible en el token'}</strong></div></div>
          <div className="profile-detail-row"><div className="profile-detail-icon"><AtSign size={18} /></div><div><span>Correo electrónico</span><strong>{currentUser?.correo || 'No disponible en el token'}</strong></div></div>
          <div className="profile-detail-row"><div className="profile-detail-icon"><Phone size={18} /></div><div><span>Teléfono celular</span><strong>{currentUser?.celular || 'No disponible en el token'}</strong></div></div>
          <button type="button" className="profile-logout-button" onClick={handleLogout}><LogOut size={17} /> Cerrar sesión</button>
        </div>
      </section>
    </main>
  )
}

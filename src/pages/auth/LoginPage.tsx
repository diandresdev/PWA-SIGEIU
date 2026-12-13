import { useState, type FormEvent } from 'react'
import { ArrowRight, Fingerprint, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { BrandMark } from '../../components/common/BrandMark'
import { LoadingFeedback } from '../../components/common/LoadingFeedback'
import { useAuth } from '../../context/AuthContext'
import { validateLoginIdentifier } from '../../utils/validators'
import { IS_DEMO_MODE } from '../../config/app.config'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const locationState = location.state as { registered?: boolean; sessionExpired?: boolean } | null
  const registered = Boolean(locationState?.registered)
  const sessionExpired = Boolean(locationState?.sessionExpired)
  const { login } = useAuth()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!validateLoginIdentifier(identifier)) {
      setError('Ingresa un DNI de 8 dígitos o un correo electrónico válido.')
      return
    }
    if (!password) {
      setError('Ingresa tu contraseña.')
      return
    }

    setLoading(true)
    try {
      await login({ identifier: identifier.trim(), password })
      navigate('/inicio', { replace: true })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No fue posible iniciar sesión.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand-panel">
          <BrandMark />
          <div className="mt-12 max-w-xs">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">Ciudadanía activa</p>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight text-white">Tu ciudad mejora cuando reportas.</h1>
            <p className="mt-3 text-sm leading-6 text-blue-100">Registra incidencias urbanas y sigue su atención desde un solo lugar.</p>
          </div>
          <div className="mt-9 flex items-center gap-2 text-xs font-medium text-blue-100">
            <ShieldCheck size={16} className="text-amber-300" /> Acceso protegido para ciudadanos
          </div>
        </div>

        <div className="auth-form-panel">
          <Link to="/bienvenida" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900">
            <ArrowRight size={15} className="rotate-180" /> Volver a la página principal
          </Link>
          <div className="mb-7">
            <span className="eyebrow">Bienvenido de nuevo</span>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900">Iniciar sesión</h2>
            <p className="mt-2 text-sm text-slate-500">Ingresa con tu DNI o correo registrado.</p>
          </div>

          {registered && <p className="form-success mb-4" role="status">Tu cuenta fue creada. Ahora puedes ingresar con tu DNI o correo.</p>}
          {sessionExpired && <p className="form-error mb-4" role="alert">Tu sesión expiró. Vuelve a iniciar sesión para continuar.</p>}

          {IS_DEMO_MODE && <div className="demo-login-hint"><strong>Acceso de demostración</strong><span>DNI: 12345678</span><span>Correo: demo@sigeiu.pe</span><span>Contraseña: demo1234</span></div>}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <label className="field-label">
              <span className="field-caption">DNI o correo electrónico</span>
              <span className="field-control">
                {identifier.includes('@') ? <Mail size={18} className="text-slate-400" /> : <Fingerprint size={18} className="text-slate-400" />}
                <input
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                  placeholder="Ej. 12345678 o correo@ejemplo.com"
                  autoComplete="username"
                  className="min-w-0 flex-1 bg-transparent text-base outline-none"
                  required
                />
              </span>
            </label>

            <label className="field-label">
              <span className="field-caption">Contraseña</span>
              <span className="field-control">
                <LockKeyhole size={18} className="text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Tu contraseña"
                  autoComplete="current-password"
                  className="min-w-0 flex-1 bg-transparent text-base outline-none"
                  required
                />
              </span>
            </label>

            {error && <p className="form-error" role="alert">{error}</p>}
            <LoadingFeedback loading={loading} inline label="Validando tus credenciales..." />

            <button className="primary-button w-full" type="submit" disabled={loading}>
              {loading ? 'Ingresando...' : 'Ingresar'} <ArrowRight size={18} />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            ¿No tienes una cuenta? <Link className="font-bold text-sky-700 hover:text-sky-900" to="/registro">Regístrate aquí</Link>
          </p>
          <p className="mt-8 text-center text-[11px] leading-5 text-slate-400">SIGEIU · Sistema de Gestión de Incidencias Urbanas</p>
        </div>
      </section>
    </main>
  )
}

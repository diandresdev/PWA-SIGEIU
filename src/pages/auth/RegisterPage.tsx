import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Fingerprint, LockKeyhole, Mail, Phone, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandMark } from '../../components/common/BrandMark'
import { LoadingFeedback } from '../../components/common/LoadingFeedback'
import { useAuth } from '../../context/AuthContext'
import { isValidDni, isValidEmail, isValidPassword, isValidPhone } from '../../utils/validators'

interface RegisterForm {
  dni: string
  nombres: string
  apellidos: string
  correo: string
  celular: string
  password: string
  confirmPassword: string
}

const emptyForm: RegisterForm = {
  dni: '', nombres: '', apellidos: '', correo: '', celular: '', password: '', confirmPassword: '',
}

export function RegisterPage() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const [form, setForm] = useState<RegisterForm>(emptyForm)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function update<K extends keyof RegisterForm>(key: K, value: RegisterForm[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!isValidDni(form.dni)) return setError('El DNI debe contener exactamente 8 dígitos numéricos.')
    if (!form.nombres.trim() || !form.apellidos.trim()) return setError('Completa tus nombres y apellidos.')
    if (!isValidEmail(form.correo)) return setError('Ingresa un correo electrónico válido.')
    if (!isValidPhone(form.celular)) return setError('Ingresa un número de celular válido (mínimo 9 dígitos).')
    if (!isValidPassword(form.password)) return setError('La contraseña debe tener al menos 8 caracteres.')
    if (form.password !== form.confirmPassword) return setError('Las contraseñas no coinciden.')

    setLoading(true)
    try {
      await register({
        dni: form.dni,
        nombres: form.nombres.trim(),
        apellidos: form.apellidos.trim(),
        correo: form.correo.trim(),
        celular: form.celular.trim(),
        password: form.password,
      })
      navigate('/ingresar', { replace: true, state: { registered: true } })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No fue posible completar el registro.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page auth-page-register">
      <section className="auth-card auth-card-register">
        <div className="auth-brand-panel auth-brand-panel-register">
          <BrandMark />
          <div className="mt-10 max-w-xs">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">Únete a SIGEIU</p>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight text-white">Participa en el cuidado de tu ciudad.</h1>
            <p className="mt-3 text-sm leading-6 text-blue-100">Crea tu cuenta para registrar incidencias y consultar el avance de su atención.</p>
          </div>
        </div>

        <div className="auth-form-panel auth-form-panel-register">
          <Link to="/ingresar" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900">
            <ArrowLeft size={16} /> Volver al acceso
          </Link>
          <div className="mb-5">
            <span className="eyebrow">Registro ciudadano</span>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900">Crear una cuenta</h2>
            <p className="mt-1 text-sm text-slate-500">Completa tus datos para comenzar.</p>
          </div>

          <form className="grid grid-cols-1 gap-3 sm:grid-cols-2" onSubmit={handleSubmit}>
            <label className="field-label sm:col-span-2">
              <span className="field-caption">DNI (8 dígitos)</span>
              <span className="field-control">
                <Fingerprint size={18} className="text-slate-400" />
                <input value={form.dni} onChange={(event) => update('dni', event.target.value.replace(/\D/g, '').slice(0, 8))} inputMode="numeric" maxLength={8} placeholder="12345678" autoComplete="off" className="min-w-0 flex-1 bg-transparent text-base outline-none" required />
              </span>
            </label>
            <label className="field-label">
              <span className="field-caption">Nombres</span>
              <span className="field-control">
                <UserRound size={18} className="text-slate-400" />
                <input value={form.nombres} onChange={(event) => update('nombres', event.target.value)} placeholder="Tus nombres" autoComplete="given-name" className="min-w-0 flex-1 bg-transparent text-base outline-none" required />
              </span>
            </label>
            <label className="field-label">
              <span className="field-caption">Apellidos</span>
              <span className="field-control">
                <UserRound size={18} className="text-slate-400" />
                <input value={form.apellidos} onChange={(event) => update('apellidos', event.target.value)} placeholder="Tus apellidos" autoComplete="family-name" className="min-w-0 flex-1 bg-transparent text-base outline-none" required />
              </span>
            </label>
            <label className="field-label sm:col-span-2">
              <span className="field-caption">Correo electrónico</span>
              <span className="field-control">
                <Mail size={18} className="text-slate-400" />
                <input type="email" value={form.correo} onChange={(event) => update('correo', event.target.value)} placeholder="correo@ejemplo.com" autoComplete="email" className="min-w-0 flex-1 bg-transparent text-base outline-none" required />
              </span>
            </label>
            <label className="field-label sm:col-span-2">
              <span className="field-caption">Celular</span>
              <span className="field-control">
                <Phone size={18} className="text-slate-400" />
                <input type="tel" value={form.celular} onChange={(event) => update('celular', event.target.value)} placeholder="999 999 999" autoComplete="tel" className="min-w-0 flex-1 bg-transparent text-base outline-none" required />
              </span>
            </label>
            <label className="field-label">
              <span className="field-caption">Contraseña</span>
              <span className="field-control">
                <LockKeyhole size={18} className="text-slate-400" />
                <input type="password" value={form.password} onChange={(event) => update('password', event.target.value)} placeholder="Mínimo 8 caracteres" autoComplete="new-password" className="min-w-0 flex-1 bg-transparent text-base outline-none" required />
              </span>
            </label>
            <label className="field-label">
              <span className="field-caption">Confirmar contraseña</span>
              <span className="field-control">
                <LockKeyhole size={18} className="text-slate-400" />
                <input type="password" value={form.confirmPassword} onChange={(event) => update('confirmPassword', event.target.value)} placeholder="Repite tu contraseña" autoComplete="new-password" className="min-w-0 flex-1 bg-transparent text-base outline-none" required />
              </span>
            </label>

            {error && <p className="form-error sm:col-span-2" role="alert">{error}</p>}
            <div className="sm:col-span-2">
              <LoadingFeedback loading={loading} inline label="Registrando tus datos..." />
              <button className="primary-button mt-2 w-full" type="submit" disabled={loading}>
                {loading ? 'Creando cuenta...' : 'Crear cuenta'} <ArrowRight size={18} />
              </button>
            </div>
          </form>
        </div>
      </section>
    </main>
  )
}

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, LocateFixed, MapPin, RefreshCw, Send, ShieldCheck } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { LoadingFeedback } from '../../components/common/LoadingFeedback'
import { CategorySelector } from '../../components/report/CategorySelector'
import { CameraCapture } from '../../components/report/CameraCapture'
import { ReportMap, type Coordinates } from '../../components/map/ReportMap'
import { useAuth } from '../../context/AuthContext'
import { categoriesService } from '../../services/categories.service'
import { evidenceService } from '../../services/evidence.service'
import { reportsService } from '../../services/reports.service'
import type { Category } from '../../types/category.types'
import { useSlowLoading } from '../../hooks/useSlowLoading'
import { IS_DEMO_MODE } from '../../config/app.config'
import { validateEvidenceFile } from '../../utils/validators'

const LIMA_CENTER: Coordinates = { lat: -12.0464, lng: -77.0428 }

export function NewReportPage() {
  const { currentUser } = useAuth()
  const location = useLocation()
  const initialCategoryId = (location.state as { categoryId?: string } | null)?.categoryId ?? ''
  const [categories, setCategories] = useState<Category[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [categoriesError, setCategoriesError] = useState('')
  const categoriesSlow = useSlowLoading(categoriesLoading)

  const [title, setTitle] = useState('')
  const [categoryId, setCategoryId] = useState(initialCategoryId)
  const [description, setDescription] = useState('')
  const [reference, setReference] = useState('')
  const [address, setAddress] = useState('')
  const [coordinates, setCoordinates] = useState<Coordinates>(LIMA_CENTER)
  const [locationLoading, setLocationLoading] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [evidenceDescription, setEvidenceDescription] = useState('')
  const [pendingEvidenceIncidentId, setPendingEvidenceIncidentId] = useState<string | null>(null)
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const submittingSlow = useSlowLoading(submitting)

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  async function loadCategories(forceRefresh = false) {
    setCategoriesLoading(true)
    setCategoriesError('')
    try {
      const result = await categoriesService.getAll({ forceRefresh })
      setCategories(result.filter((item) => item.activa !== false))
    } catch (cause) {
      setCategoriesError(cause instanceof Error ? cause.message : 'No se pudieron cargar las categorías.')
    } finally {
      setCategoriesLoading(false)
    }
  }

  useEffect(() => {
    void loadCategories()
    // Load once when the screen is mounted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (initialCategoryId && categories.some((item) => String(item.id) === initialCategoryId)) {
      setCategoryId(initialCategoryId)
    }
  }, [initialCategoryId, categories])

  function captureCurrentLocation() {
    setLocationError('')
    if (!('geolocation' in navigator)) {
      setLocationError('Este navegador no ofrece geolocalización.')
      return
    }

    setLocationLoading(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoordinates({ lat: position.coords.latitude, lng: position.coords.longitude })
        setLocationLoading(false)
      },
      (error) => {
        const message = error.code === error.PERMISSION_DENIED
          ? 'No se autorizó el acceso a tu ubicación. Puedes ubicar el pin manualmente.'
          : error.code === error.TIMEOUT
            ? 'La ubicación tardó demasiado. Intenta nuevamente o mueve el pin manualmente.'
            : 'No se pudo obtener tu ubicación. Mueve el pin manualmente.'
        setLocationError(message)
        setLocationLoading(false)
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
    )
  }

  function handlePositionChange(next: Coordinates) {
    setCoordinates(next)
    setLocationError('')
  }

  function resetFormFields() {
    setTitle('')
    setDescription('')
    setReference('')
    setAddress('')
    setCategoryId('')
    setFile(null)
    setEvidenceDescription('')
    setPendingEvidenceIncidentId(null)
  }

  async function retryUploadOnly() {
    if (!pendingEvidenceIncidentId || !file) return
    const fileError = validateEvidenceFile(file)
    if (fileError) {
      setSubmitError(fileError)
      return
    }

    setSubmitError('')
    setSubmitting(true)
    try {
      await evidenceService.upload(pendingEvidenceIncidentId, file, evidenceDescription)
      setLastCreatedId(pendingEvidenceIncidentId)
      resetFormFields()
      setSubmitted(true)
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : 'No se pudo subir la fotografía.'
      setSubmitError(`La incidencia ya fue registrada, pero falló la subida de evidencia: ${detail}`)
    } finally {
      setSubmitting(false)
    }
  }

  function finishWithoutEvidence() {
    if (!pendingEvidenceIncidentId) return
    setLastCreatedId(pendingEvidenceIncidentId)
    setSubmitError('')
    resetFormFields()
    setSubmitted(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    // Avoid duplicating the incident if it was already created and only the photo upload failed.
    if (pendingEvidenceIncidentId) {
      if (file) await retryUploadOnly()
      else finishWithoutEvidence()
      return
    }

    setSubmitError('')
    setSubmitted(false)

    if (title.trim().length < 5) return setSubmitError('Ingresa un título breve de al menos 5 caracteres.')
    if (!categoryId) return setSubmitError('Selecciona la categoría de la incidencia.')
    if (description.trim().length < 10) return setSubmitError('Describe la incidencia con al menos 10 caracteres.')
    if (!reference.trim()) return setSubmitError('Completa una referencia para ayudar a localizar el lugar.')
    if (!address.trim()) return setSubmitError('Ingresa una dirección o ubicación aproximada.')

    if (file) {
      const fileError = validateEvidenceFile(file)
      if (fileError) return setSubmitError(fileError)
    }

    setSubmitting(true)
    let createdIncidentId: string | null = null
    try {
      const rawCategoryId = categoryId.trim()
      const normalizedCategoryId = /^\d+$/.test(rawCategoryId) ? Number(rawCategoryId) : rawCategoryId

      // 1. Create the incident first (201 Created) to obtain id_incidencia.
      const created = await reportsService.create({
        titulo: title.trim(),
        descripcion: description.trim(),
        ubicacion: address.trim(),
        referencia: reference.trim(),
        id_categoria: normalizedCategoryId,
        latitud: coordinates.lat,
        longitud: coordinates.lng,
      }, currentUser ?? undefined)

      createdIncidentId = created.id_incidencia

      // 2. If an image is attached, upload it using the created id_incidencia.
      if (file) {
        await evidenceService.upload(createdIncidentId, file, evidenceDescription)
      }

      setLastCreatedId(createdIncidentId)
      resetFormFields()
      setSubmitted(true)
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : 'No se pudo registrar la incidencia.'
      if (createdIncidentId) {
        setPendingEvidenceIncidentId(createdIncidentId)
        setSubmitError(
          `Tu incidencia ya fue registrada, pero ocurrió un error al subir la fotografía: ${detail}. Puedes reintentar subir solo la evidencia o continuar sin foto.`,
        )
      } else {
        setSubmitError(detail)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 pb-10">
      <div className="mx-auto w-full max-w-5xl px-4 pt-6 sm:px-6 sm:pt-9">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="eyebrow">Participación ciudadana</span>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Reportar una incidencia</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Cuéntanos qué ocurre, señala el punto exacto en el mapa y adjunta una fotografía si dispones de una.</p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
            <ShieldCheck size={15} /> Reporte ciudadano
          </div>
        </div>

        {submitted && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900" role="status">
            <CheckCircle2 size={21} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-bold">¡Tu incidencia fue registrada!</p>
              <p className="mt-1 text-sm">
                {IS_DEMO_MODE
                  ? 'Tu reporte quedó guardado en este navegador.'
                  : 'Tu reporte fue enviado correctamente al sistema municipal.'}{' '}
                Ya puedes consultar su estado y seguimiento en{' '}
                {lastCreatedId ? (
                  <Link className="font-bold underline" to={`/mis-reportes/${lastCreatedId}`}>ver detalle del reporte</Link>
                ) : (
                  <Link className="font-bold underline" to="/mis-reportes">Mis incidencias</Link>
                )}
                .
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.88fr)]">
          <div className="space-y-5">
            <section className="form-card">
              <div className="form-section-heading">
                <span className="section-number">01</span>
                <div>
                  <h2>Detalles de la incidencia</h2>
                  <p>Describe el problema para orientar su atención.</p>
                </div>
              </div>

              <label className="field-label mb-4">
                <span className="field-caption">Título de la incidencia</span>
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value.slice(0, 120))}
                  maxLength={120}
                  placeholder="Ej. Poste de alumbrado apagado en Av. Abancay"
                  className="text-control"
                  disabled={Boolean(pendingEvidenceIncidentId)}
                  required
                />
              </label>

              {categoriesLoading ? (
                <div className="py-3">
                  <LoadingFeedback loading label="Cargando categorías disponibles..." />
                  {categoriesSlow && !IS_DEMO_MODE && <p className="mt-2 text-xs text-slate-500">El servicio puede estar reactivándose después de un periodo de inactividad.</p>}
                </div>
              ) : categoriesError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                  <p>{categoriesError}</p>
                  <button type="button" className="mt-2 font-bold underline" onClick={() => void loadCategories(true)}>Intentar nuevamente</button>
                </div>
              ) : (
                <CategorySelector categories={categories} value={categoryId} onChange={setCategoryId} />
              )}

              <label className="field-label mt-4">
                <span className="field-caption">Descripción</span>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value.slice(0, 700))}
                  rows={4}
                  maxLength={700}
                  placeholder="Ej. Hay un poste de alumbrado público apagado desde hace tres noches..."
                  className="textarea-control"
                  disabled={Boolean(pendingEvidenceIncidentId)}
                  required
                />
                <span className="mt-1 text-right text-[11px] text-slate-400">{description.length}/700</span>
              </label>

              <label className="field-label mt-4">
                <span className="field-caption">Referencia del lugar</span>
                <input
                  value={reference}
                  onChange={(event) => setReference(event.target.value)}
                  placeholder="Ej. Frente al colegio, al costado del parque..."
                  className="text-control"
                  disabled={Boolean(pendingEvidenceIncidentId)}
                  required
                />
              </label>

              <label className="field-label mt-4">
                <span className="field-caption">Ubicación o dirección aproximada</span>
                <input
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="Ej. Av. Abancay cuadra 5, Cercado de Lima"
                  className="text-control"
                  disabled={Boolean(pendingEvidenceIncidentId)}
                  required
                />
              </label>
            </section>

            <section className="form-card">
              <div className="form-section-heading">
                <span className="section-number">02</span>
                <div>
                  <h2>Fotografía de evidencia</h2>
                  <p>Opcional · JPG, PNG o WEBP hasta 5 MB.</p>
                </div>
              </div>
              <CameraCapture
                file={file}
                previewUrl={previewUrl}
                description={evidenceDescription}
                onDescriptionChange={setEvidenceDescription}
                onFileChange={setFile}
                disabled={submitting}
              />
            </section>
          </div>

          <div className="space-y-5">
            <section className="form-card">
              <div className="form-section-heading">
                <span className="section-number">03</span>
                <div>
                  <h2>Ubicación en el mapa</h2>
                  <p>Usa tu GPS o coloca el pin manualmente.</p>
                </div>
              </div>

              <button type="button" className="gps-button mb-3 w-full" onClick={captureCurrentLocation} disabled={locationLoading || Boolean(pendingEvidenceIncidentId)}>
                <LocateFixed size={18} /> {locationLoading ? 'Obteniendo ubicación...' : 'Usar mi ubicación actual'}
              </button>
              {locationError && <p className="mb-3 flex items-start gap-2 text-xs leading-5 text-amber-800"><AlertCircle size={15} className="mt-0.5 shrink-0" />{locationError}</p>}

              <ReportMap position={coordinates} onPositionChange={handlePositionChange} />
              <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500"><MapPin size={14} /> Toca el mapa o arrastra el pin para ajustar la ubicación.</p>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="coordinate-box">
                  <span>LATITUD</span>
                  <strong>{coordinates.lat.toFixed(6)}</strong>
                </div>
                <div className="coordinate-box">
                  <span>LONGITUD</span>
                  <strong>{coordinates.lng.toFixed(6)}</strong>
                </div>
              </div>
            </section>

            <section className="submit-card">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-white/10 p-2 text-amber-300"><ShieldCheck size={21} /></div>
                <div>
                  <h3 className="font-bold text-white">Antes de enviar</h3>
                  <p className="mt-1 text-xs leading-5 text-blue-100">Verifica el título, la ubicación del pin y los datos de referencia.</p>
                </div>
              </div>
              {submitError && <p className="mt-4 rounded-xl border border-rose-300/30 bg-rose-950/30 p-3 text-xs leading-5 text-rose-100" role="alert">{submitError}</p>}
              {submitting && <div className="mt-3"><LoadingFeedback loading inline label={pendingEvidenceIncidentId ? 'Subiendo la evidencia...' : 'Registrando incidencia...'} /></div>}
              {submittingSlow && !IS_DEMO_MODE && <p className="mt-2 text-xs text-blue-100">El servicio puede estar despertando. Mantén esta pantalla abierta mientras termina el envío.</p>}

              {pendingEvidenceIncidentId ? (
                <div className="mt-5 space-y-2">
                  {file && (
                    <button type="button" onClick={() => void retryUploadOnly()} disabled={submitting} className="submit-button w-full">
                      <RefreshCw size={17} /> {submitting ? 'Subiendo evidencia...' : 'Reintentar subir fotografía'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={finishWithoutEvidence}
                    disabled={submitting}
                    className="w-full rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-xs font-bold text-white hover:bg-white/15"
                  >
                    Continuar sin fotografía
                  </button>
                </div>
              ) : (
                <button type="submit" disabled={submitting || categoriesLoading || categories.length === 0} className="submit-button mt-5 w-full">
                  {submitting ? 'Enviando reporte...' : 'Enviar incidencia'} <Send size={17} />
                </button>
              )}
            </section>
          </div>
        </form>

        <p className="mx-auto mt-7 max-w-2xl text-center text-[11px] leading-5 text-slate-400">
          {IS_DEMO_MODE
            ? 'SIGEIU · En modo demostración, el reporte se guarda localmente y no se envía a una entidad municipal.'
            : 'SIGEIU · Portal Ciudadano conectado a la API REST de la Municipalidad Metropolitana de Lima.'}
        </p>
      </div>
    </main>
  )
}

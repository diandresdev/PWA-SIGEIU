import { AlertCircle, Camera, ImagePlus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { validateEvidenceFile } from '../../utils/validators'

interface CameraCaptureProps {
  file: File | null
  previewUrl: string | null
  description?: string
  onDescriptionChange?: (value: string) => void
  onFileChange: (file: File | null) => void
  disabled?: boolean
}

export function CameraCapture({
  file,
  previewUrl,
  description = '',
  onDescriptionChange,
  onFileChange,
  disabled = false,
}: CameraCaptureProps) {
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const [validationError, setValidationError] = useState('')

  function acceptFile(nextFile?: File) {
    if (!nextFile) return
    const error = validateEvidenceFile(nextFile)
    if (error) {
      setValidationError(error)
      return
    }
    setValidationError('')
    onFileChange(nextFile)
  }

  useEffect(() => {
    if (cameraRef.current) cameraRef.current.value = ''
    if (galleryRef.current) galleryRef.current.value = ''
  }, [file])

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="secondary-action" disabled={disabled} onClick={() => cameraRef.current?.click()}>
          <Camera size={18} /> Tomar foto
        </button>
        <button type="button" className="secondary-action" disabled={disabled} onClick={() => galleryRef.current?.click()}>
          <ImagePlus size={18} /> Elegir archivo
        </button>
      </div>
      <input
        ref={cameraRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        disabled={disabled}
        onChange={(event) => acceptFile(event.target.files?.[0])}
      />
      <input
        ref={galleryRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        disabled={disabled}
        onChange={(event) => acceptFile(event.target.files?.[0])}
      />

      {validationError && (
        <p className="form-error flex items-start gap-2" role="alert">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{validationError}</span>
        </p>
      )}

      {previewUrl ? (
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
            <img src={previewUrl} alt="Vista previa de la evidencia" className="max-h-64 w-full object-cover" />
            <div className="flex items-center justify-between gap-3 p-3">
              <span className="min-w-0 truncate text-xs font-semibold text-slate-600">{file?.name}</span>
              <button
                type="button"
                className="icon-action text-rose-600"
                disabled={disabled}
                onClick={() => {
                  setValidationError('')
                  onFileChange(null)
                }}
                aria-label="Quitar fotografía"
              >
                <Trash2 size={17} />
              </button>
            </div>
          </div>

          {onDescriptionChange && (
            <label className="field-label">
              <span className="field-caption">Descripción de la evidencia (opcional)</span>
              <input
                value={description}
                onChange={(event) => onDescriptionChange(event.target.value.slice(0, 200))}
                placeholder="Ej. Poste apagado frente a la puerta principal..."
                maxLength={200}
                disabled={disabled}
                className="text-control"
              />
            </label>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center">
          <ImagePlus className="mx-auto mb-2 text-slate-400" size={25} />
          <p className="text-sm font-semibold text-slate-700">Adjunta una fotografía (opcional)</p>
          <p className="mt-1 text-xs text-slate-500">Formatos JPG, PNG o WEBP · Máximo 5 MB</p>
        </div>
      )}
    </div>
  )
}

import { LoaderCircle } from 'lucide-react'
import { useSlowLoading } from '../../hooks/useSlowLoading'

interface LoadingFeedbackProps {
  loading: boolean
  inline?: boolean
  label?: string
}

export function LoadingFeedback({ loading, inline = false, label = 'Conectando con SIGEIU...' }: LoadingFeedbackProps) {
  const isSlow = useSlowLoading(loading)
  if (!loading) return null

  return (
    <div className={inline ? 'loading-inline' : 'loading-panel'} role="status" aria-live="polite">
      <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
      <span>
        {isSlow
          ? 'El servidor está iniciando. La primera conexión puede tardar hasta 15 segundos.'
          : label}
      </span>
    </div>
  )
}

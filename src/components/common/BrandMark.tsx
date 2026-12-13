import type { ImgHTMLAttributes } from 'react'

const MUNICIPAL_CREST_SRC = '/images/escudo-municipalidad-lima.png'

type CrestImageProps = ImgHTMLAttributes<HTMLImageElement>

/** Official municipal coat of arms supplied for the SIGEIU citizen portal. */
export function MunicipalCrest({
  alt = 'Escudo de la Municipalidad de Lima',
  className = '',
  style,
  ...props
}: CrestImageProps) {
  return (
    <img
      src={MUNICIPAL_CREST_SRC}
      alt={alt}
      className={`municipal-crest-image ${className}`.trim()}
      decoding="async"
      style={{ objectFit: 'contain', ...style }}
      {...props}
    />
  )
}

/** Compatibility alias used by existing decorative crest placements. */
export function SigeiuEmblem(props: CrestImageProps) {
  return <MunicipalCrest {...props} />
}

export type MunicipalityWordmarkVariant = 'auth' | 'sidebar' | 'mobile' | 'landing' | 'public-map'

/** Full horizontal municipal logo supplied by the user: coat of arms + MUNICIPALIDAD DE LIMA. */
export function MunicipalityWordmark({
  variant = 'landing',
  className = '',
}: {
  variant?: MunicipalityWordmarkVariant
  className?: string
}) {
  return (
    <div className={`municipality-wordmark municipality-wordmark--${variant} ${className}`.trim()}>
      <img
        src="/images/logo-municipalidad-lima-horizontal.png"
        alt="Escudo y nombre de la Municipalidad de Lima"
        decoding="async"
      />
    </div>
  )
}

/** Auth screens keep the shared component API, now displaying the complete official wordmark. */
export function BrandMark({ compact = false }: { compact?: boolean }) {
  return <MunicipalityWordmark variant={compact ? 'mobile' : 'auth'} />
}

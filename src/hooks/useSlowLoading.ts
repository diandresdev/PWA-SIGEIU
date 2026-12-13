import { useEffect, useState } from 'react'

export function useSlowLoading(loading: boolean, delay = 10_000) {
  const [isSlow, setIsSlow] = useState(false)

  useEffect(() => {
    if (!loading) {
      setIsSlow(false)
      return
    }
    const timeout = window.setTimeout(() => setIsSlow(true), delay)
    return () => window.clearTimeout(timeout)
  }, [loading, delay])

  return isSlow
}

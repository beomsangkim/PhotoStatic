import { useEffect, useRef } from 'react'

const KEY = 'exifLogView'

/**
 * The analyzer has no routes, so leaving the start screen pushes one history entry.
 * Browser Back then returns to the start screen instead of leaving the site,
 * and the in-app reset buttons pop that entry so Back keeps working afterwards.
 */
export function useBackToStart(status: 'idle' | 'parsing' | 'ready', reset: () => void) {
  const resetRef = useRef(reset)
  resetRef.current = reset

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      if (!(e.state as Record<string, unknown> | null)?.[KEY]) resetRef.current()
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    const inWork = !!(history.state as Record<string, unknown> | null)?.[KEY]
    if (status !== 'idle' && !inWork) history.pushState({ ...(history.state ?? {}), [KEY]: true }, '')
    else if (status === 'idle' && inWork) history.back()
  }, [status])
}

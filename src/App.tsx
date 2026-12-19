import { useEffect, useState } from 'react'
import { useExifParser } from './hooks/useExifParser'
import { readCardFromHash } from './lib/shareLink'
import { Dropzone } from './components/Dropzone'
import { Progress } from './components/Progress'
import { Dashboard } from './components/Dashboard'
import { MobileCardView } from './components/MobileCardView'

export default function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const h = () => setHash(location.hash)
    window.addEventListener('hashchange', h)
    return () => window.removeEventListener('hashchange', h)
  }, [])
  const shared = readCardFromHash(hash)
  if (shared !== undefined) return <MobileCardView data={shared} />
  return <Analyzer />
}

function Analyzer() {
  const p = useExifParser()
  if (p.status === 'parsing') return <Progress p={p} />
  if (p.status === 'ready') return <Dashboard p={p} />
  return <Dropzone p={p} />
}

import { Suspense, lazy, useEffect, useState } from 'react'
import { useExifParser } from './hooks/useExifParser'
import { useBackToStart } from './hooks/useBackToStart'
import { readCardFromHash } from './lib/shareLink'
import { Dropzone } from './components/Dropzone'
import { Progress } from './components/Progress'

// Charts, PNG export and QR code are only needed after analysis or on a shared card,
// so they load in their own chunks and the first screen stays light.
const loadDashboard = () => import('./components/Dashboard')
const Dashboard = lazy(() => loadDashboard().then((m) => ({ default: m.Dashboard })))
const MobileCardView = lazy(() => import('./components/MobileCardView').then((m) => ({ default: m.MobileCardView })))

export default function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const h = () => setHash(location.hash)
    window.addEventListener('hashchange', h)
    return () => window.removeEventListener('hashchange', h)
  }, [])
  const shared = readCardFromHash(hash)
  return <Suspense fallback={null}>{shared !== undefined ? <MobileCardView data={shared} /> : <Analyzer />}</Suspense>
}

function Analyzer() {
  const p = useExifParser()
  useBackToStart(p.status, p.reset)
  // Fetch the dashboard while the user is still picking folders, so it is ready (and from this deploy) when parsing ends.
  useEffect(() => {
    const t = setTimeout(() => void loadDashboard().catch(() => {}), 1500)
    return () => clearTimeout(t)
  }, [])
  if (p.status === 'parsing') return <Progress p={p} />
  if (p.status === 'ready') return <Dashboard p={p} />
  return <Dropzone p={p} />
}

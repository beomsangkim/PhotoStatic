import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { ThemeProvider } from './hooks/useTheme'
import { Analytics } from '@vercel/analytics/react'
import { stripPrivateUrl } from './lib/analytics'

// A file dropped where no screen takes it (e.g. during analysis) must not make the browser open it and leave the app.
for (const t of ['dragover', 'drop'] as const) window.addEventListener(t, (e) => e.preventDefault())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
    <Analytics beforeSend={stripPrivateUrl} />
  </StrictMode>,
)

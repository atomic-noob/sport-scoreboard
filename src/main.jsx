import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { initSyncEngine } from './lib/syncEngine'
import { registerServiceWorker } from './lib/registerSW'
import { applyStoredTheme } from './lib/theme'

applyStoredTheme()
initSyncEngine()
registerServiceWorker()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { theme } from './config'
import './index.css'

const root = document.documentElement.style
root.setProperty('--bg', theme.background)
root.setProperty('--fg', theme.text)
root.setProperty('--muted', theme.muted)
root.setProperty('--accent', theme.accent)
root.setProperty('--accent-hover', theme.accentHover)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

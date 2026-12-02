import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import '@fontsource-variable/atkinson-hyperlegible-next'
import './styles.css'
import { appliquerTheme, lireTheme } from './ui/affichage'

appliquerTheme(lireTheme())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

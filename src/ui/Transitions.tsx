// Transition entre pages : View Transitions API si le navigateur la connaît, sinon fondu CSS (.sans-vt dans styles.css).
// HashRouter (mode déclaratif) ne gère pas `viewTransition` : on intercepte les clics sur les liens internes,
// puis la navigation est appliquée tout de suite (flushSync, HashRouter useTransitions={false}) pendant la transition.
import { useEffect } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router-dom'

const disponible = typeof document !== 'undefined' && 'startViewTransition' in document
if (!disponible && typeof document !== 'undefined') document.documentElement.classList.add('sans-vt')

export function TransitionsPages() {
  const navigate = useNavigate()
  useEffect(() => {
    if (!disponible) return
    const clic = (ev: MouseEvent) => {
      if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return
      const a = (ev.target as Element | null)?.closest?.('a[href^="#/"]')
      // liens d'une feuille basse ou marqués `data-etat` : ils naviguent avec `replace` ou `state` (perdus ici), on les laisse au routeur
      if (!a || a.closest('dialog') || a.hasAttribute('data-etat') || a.getAttribute('target') || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      ev.preventDefault()
      const vers = a.getAttribute('href')!.slice(1)
      document.startViewTransition(() => flushSync(() => navigate(vers)))
    }
    document.addEventListener('click', clic, true)
    return () => document.removeEventListener('click', clic, true)
  }, [navigate])
  return null
}

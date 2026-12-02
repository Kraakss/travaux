import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ArrowLeft, Euro, House, MapPinOff, Settings } from 'lucide-react'
import { Vide } from './Composants'
import { AlerteStockage } from './Alertes'

const ONGLETS = [
  { to: '/', nom: 'Chantiers', Icone: House, end: true },
  { to: '/prix', nom: 'Prix', Icone: Euro, end: false },
  { to: '/reglages', nom: 'Réglages', Icone: Settings, end: false },
]

/** `pied` : action gardée en bas de l'écran dans sa propre bande ; la page défile au-dessus et ne passe jamais dessous */
export function Page({ titre, retour, children, actions, pied }: { titre: string; retour?: string; children: ReactNode; actions?: ReactNode; pied?: ReactNode }) {
  return (
    <div className={pied ? 'app avec-pied' : 'app'}>
      <header className="entete no-print">
        {retour ? (
          <Link to={retour} className="bouton icone" aria-label="Retour">
            <ArrowLeft size={26} />
          </Link>
        ) : (
          <span className="marque" aria-hidden="true">
            {/* même maison que l'icône de l'appli (public/icon.svg) : graphite sur jaune chantier */}
            <svg viewBox="110 110 292 292" width={30} height={30}>
              <path d="M256 130 126 245h40v125h180V245h40zM226 290v80h60v-80z" fill="currentColor" fillRule="evenodd" />
            </svg>
          </span>
        )}
        <h1>{titre}</h1>
        {actions}
      </header>
      <main className="contenu">
        <AlerteStockage />
        {children}
      </main>
      {pied && <div className="pied no-print">{pied}</div>}
      <nav className="onglets no-print" aria-label="Menu principal">
        {ONGLETS.map(({ to, nom, Icone, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'actif' : '')}>
            <span className="pilule">
              <Icone size={22} />
            </span>
            {nom}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export function Introuvable({ quoi }: { quoi: string }) {
  return (
    <Page titre="Introuvable" retour="/">
      <Vide icone={MapPinOff} titre={`${quoi} n’existe plus`} texte="Il a peut-être été supprimé, ou le lien est ancien.">
        <Link to="/" className="bouton principal">
          Revenir aux chantiers
        </Link>
      </Vide>
    </Page>
  )
}

/** Petit formulaire « nom + bouton » pour créer un chantier ou une pièce */
export function AjoutNom({ placeholder, bouton, onAjout, label }: { placeholder: string; bouton: string; onAjout: (nom: string) => void; label: string }) {
  return (
    <form
      className="ajout"
      onSubmit={(ev) => {
        ev.preventDefault()
        const input = ev.currentTarget.elements.namedItem('nom') as HTMLInputElement
        onAjout(input.value)
        input.value = ''
      }}
    >
      <input name="nom" type="text" placeholder={placeholder} aria-label={label} autoComplete="off" maxLength={60} />
      <button type="submit" className="bouton principal">
        {bouton}
      </button>
    </form>
  )
}

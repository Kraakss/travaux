import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Clock, Euro, HardDriveDownload, Presentation, RefreshCw, RotateCcw, SearchCheck } from 'lucide-react'
import { useStore, type PrixEnLigne } from '../store'
import { Page } from '../ui/Page'
import { ChampNombre } from '../ui/Champs'
import { Introduction } from '../ui/Introduction'
import { appliquerTheme, lireTheme, type Theme } from '../ui/affichage'
import { PERTES_DEFAUT, type Pertes } from '../calculs/commun'
import { MATERIAUX, DATE_RELEVE_PRIX } from '../data/materiaux'

const CHAMPS: { id: keyof Pertes; label: string }[] = [
  { id: 'placo', label: 'Placo (plafond, cloison)' },
  { id: 'carrelageDroite', label: 'Carrelage posé droit' },
  { id: 'carrelageDiagonale', label: 'Carrelage posé en diagonale' },
  { id: 'peinture', label: 'Peinture' },
  { id: 'maconnerie', label: 'Maçonnerie (dalle, parpaings)' },
]

const THEMES: { id: Theme; label: string }[] = [
  { id: 'auto', label: 'Comme le téléphone' },
  { id: 'clair', label: 'Clair' },
  { id: 'sombre', label: 'Sombre' },
]

const dateFr = (iso: string) => new Date(iso).toLocaleDateString('fr-FR')

export function ReglagesPage() {
  const { etat, setPertes, resetPertes, appliquerPrixEnLigne } = useStore()
  const pertesModifiees = CHAMPS.some((c) => etat.pertes[c.id] !== PERTES_DEFAUT[c.id])
  const [enCours, setEnCours] = useState(false)
  const [message, setMessage] = useState<{ texte: string; ok: boolean } | null>(null)
  const [theme, setTheme] = useState<Theme>(lireTheme)
  const [intro, setIntro] = useState(false)
  const nbEstimes = MATERIAUX.filter((m) => m.statut === 'estime').length
  const nbVous = Object.values(etat.prix).filter((p) => p.source === 'utilisateur').length

  const mettreAJour = async () => {
    setEnCours(true)
    setMessage(null)
    try {
      const rep = await fetch(`${import.meta.env.BASE_URL}prix.json`, { cache: 'no-store' })
      if (!rep.ok) throw new Error(`HTTP ${rep.status}`)
      const donnees = (await rep.json()) as PrixEnLigne
      if (!donnees || typeof donnees.prix !== 'object') throw new Error('fichier de prix invalide')
      const nb = appliquerPrixEnLigne(donnees)
      setMessage({ ok: true, texte: nb > 0 ? `${nb} prix mis à jour.` : 'Vos prix sont déjà à jour.' })
    } catch {
      setMessage({ ok: false, texte: 'Pas de connexion : réessayez plus tard. En attendant, vos derniers prix restent utilisés.' })
    } finally {
      setEnCours(false)
    }
  }

  return (
    <Page titre="Réglages">
      {intro && <Introduction onFin={() => setIntro(false)} />}

      <h2 className="titre-section">Données</h2>
      <p className="note">Vos chantiers restent sur ce téléphone, même sans réseau. Une sauvegarde évite de tout perdre.</p>
      <Link to="/reglages/donnees" className="bouton large">
        <HardDriveDownload /> Sauvegarder ou restaurer
      </Link>

      <h2 className="titre-section">Prix</h2>
      <div className="formulaire">
        <button className="bouton principal large" onClick={mettreAJour} disabled={enCours}>
          <RefreshCw /> {enCours ? 'Mise à jour…' : 'Mettre à jour les prix'}
        </button>
        {message && (
          <p className={message.ok ? 'message' : 'alerte'} role="status">
            {message.texte}
          </p>
        )}
        <p className="note">
          Prix du {etat.majPrix.misAJour ? dateFr(etat.majPrix.misAJour) : dateFr(DATE_RELEVE_PRIX)}. Vos {nbVous} prix à vous ne sont jamais
          remplacés.
        </p>
        <div className="actions">
          <Link to="/prix" className="bouton">
            <Euro /> Voir
          </Link>
          <Link to="/prix/verifier" className="bouton">
            <SearchCheck /> À vérifier ({nbEstimes})
          </Link>
        </div>
        <details className="options">
          <summary>Marges pour les chutes</summary>
          <div className="formulaire">
            <p className="note">Quantité ajoutée pour les découpes et la casse. Chaque travail peut avoir la sienne.</p>
            {CHAMPS.map((c) => (
              <label key={c.id} className="champ">
                <span className="etiquette">{c.label}</span>
                <span className="avec-unite">
                  <ChampNombre value={etat.pertes[c.id]} onChange={(v) => setPertes({ ...etat.pertes, [c.id]: v ?? 0 })} />
                  <span>%</span>
                </span>
              </label>
            ))}
            <button className="bouton large" disabled={!pertesModifiees} onClick={resetPertes}>
              <RotateCcw /> Revenir aux marges conseillées
            </button>
          </div>
        </details>
      </div>

      <h2 className="titre-section">Affichage</h2>
      <div className="formulaire">
        <div className="champ">
          <span className="etiquette">Thème</span>
          <span className="aide">Le thème sombre fatigue moins les yeux le soir ; le clair se lit mieux au soleil.</span>
          <div className="segments">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                className={theme === t.id ? 'segment actif' : 'segment'}
                aria-pressed={theme === t.id}
                onClick={() => {
                  appliquerTheme(t.id)
                  setTheme(t.id)
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <h2 className="titre-section">Main-d’œuvre</h2>
      <Link to="/reglages/main-oeuvre" className="bouton large">
        <Clock /> Taux horaire et cadences (indicatif)
      </Link>

      <h2 className="titre-section">Aide</h2>
      <div className="actions">
        <button className="bouton" onClick={() => setIntro(true)}>
          <Presentation /> Présentation
        </button>
        <Link to="/reglages/sources" className="bouton">
          <BookOpen /> Sources des calculs
        </Link>
      </div>
      <p className="note">
        Quantités : celles de toutes les pièces sont additionnées puis arrondies à ce qui se vend (un sac, un pot, 0,5 m³ de sable).
        Les prix sont TTC et indicatifs.
      </p>
    </Page>
  )
}

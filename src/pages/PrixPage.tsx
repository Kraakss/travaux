import { useState, type ReactNode } from 'react'
import { useStore } from '../store'
import { Page } from '../ui/Page'
import { ChampNombre } from '../ui/Champs'
import { FAMILLES, MATERIAUX, type Materiau } from '../data/materiaux'
import { fmtEuro, normaliser } from '../calculs/format'
import { Link } from 'react-router-dom'
import { RotateCcw, SearchCheck } from 'lucide-react'
import { Pastille, Recherche } from '../ui/Composants'


export function LignePrix({ m, extra }: { m: Materiau; extra?: ReactNode }) {
  const { id, nom, unite } = m
  const { etat, prixMap, setPrix } = useStore()
  const [edition, setEdition] = useState(false)
  const [valeur, setValeur] = useState<number | null>(null)
  const modifie = etat.prix[id]
  const actuel = prixMap[id] ?? m.prix
  const source = m.sources[0]
  const jour = (iso: string) => new Date(iso).toLocaleDateString('fr-FR')
  // « relevé le 16/11/2026 » (avec fiche produit) ou « relevé en novembre 2026 » (date au mois seulement)
  const releve = (() => {
    const d = source?.date ?? m.date ?? ''
    if (/^d{4}-d{2}$/.test(d)) return `relevé en ${new Date(`${d}-01`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}`
    return d ? `relevé le ${jour(d)}` : 'relevé'
  })()

  const terminer = () => {
    if (valeur !== null && valeur !== actuel) setPrix(id, valeur)
    setEdition(false)
  }

  return (
    <li className="ligne-prix">
      <div className="prix-nom">
        <strong>{nom}</strong>
        <small>
          <span>{unite}</span>
          {m.gamme !== 'milieu' && <Pastille ton="neutre">{m.gamme === 'entree' ? 'premier prix' : 'haut de gamme'}</Pastille>}
          {modifie?.source === 'utilisateur' ? (
            <Pastille ton="info">votre prix, {jour(modifie.modifieLe)}</Pastille>
          ) : modifie ? (
            <Pastille ton="neutre">mis à jour le {jour(modifie.modifieLe)}</Pastille>
          ) : m.statut === 'estime' ? (
            <Pastille ton="attention">estimé</Pastille>
          ) : (
            <Pastille ton="ok">{releve}</Pastille>
          )}
          {!modifie && source && (
            <a href={source.url} target="_blank" rel="noopener noreferrer">
              {source.enseigne}
            </a>
          )}
          {extra}
        </small>
      </div>
      {edition ? (
        <span className="avec-unite prix-saisie">
          <ChampNombre value={valeur} onChange={setValeur} autoFocus onBlur={terminer} onEnter={terminer} />
          <span>€</span>
        </span>
      ) : (
        <button
          className={
            modifie?.source === 'utilisateur' ? 'prix-bouton modifie' : !modifie && m.statut === 'estime' ? 'prix-bouton estime' : 'prix-bouton'
          }
          onClick={() => {
            setValeur(actuel)
            setEdition(true)
          }}
        >
          {fmtEuro(actuel)}
        </button>
      )}
    </li>
  )
}

export function PrixPage() {
  const { resetPrix, etat } = useStore()
  const [recherche, setRecherche] = useState('')
  const q = normaliser(recherche.trim())
  const nbModifies = Object.keys(etat.prix).length

  return (
    <Page titre="Prix">
      <Recherche valeur={recherche} onChange={setRecherche} placeholder="Chercher un matériau" />
      <p className="note">Prix TTC relevés en magasin. Touchez un prix pour mettre le vôtre : il ne sera jamais remplacé.</p>
      <Link to="/prix/verifier" className="bouton large">
        <SearchCheck /> Prix à vérifier
      </Link>

      {FAMILLES.map((f) => {
        const liste = MATERIAUX.filter((m) => m.famille === f.id && (q === '' || normaliser(m.nom).includes(q)))
        if (liste.length === 0) return null
        return (
          <details key={f.id} className="famille-menu" open={q !== ''}>
            <summary>
              {f.nom} <span className="nb">{liste.length}</span>
            </summary>
            <ul className="liste-prix rangee">
              {liste.map((m) => (
                <LignePrix key={m.id} m={m} />
              ))}
            </ul>
          </details>
        )
      })}

      <button
        className="bouton danger large"
        disabled={nbModifies === 0}
        onClick={() => {
          if (window.confirm('Effacer vos prix et revenir aux prix relevés en magasin ?')) resetPrix()
        }}
      >
        <RotateCcw /> Revenir aux prix du magasin{nbModifies > 0 ? ` (${nbModifies} modifié${nbModifies > 1 ? 's' : ''})` : ''}
      </button>
    </Page>
  )
}

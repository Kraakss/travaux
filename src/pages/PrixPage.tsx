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
  const [magasin, setMagasin] = useState(modifie?.magasin ?? '')
  const actuel = prixMap[id] ?? m.prix
  const source = m.sources[0]
  const jour = (iso: string) => new Date(iso).toLocaleDateString('fr-FR')
  // « relevé le 16/11/2026 » (avec fiche produit) ou « relevé en novembre 2026 » (date au mois seulement)
  const releve = (() => {
    const d = source?.date ?? m.date ?? ''
    if (/^\d{4}-\d{2}$/.test(d)) return `relevé en ${new Date(`${d}-01`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}`
    return d ? `relevé le ${jour(d)}` : 'relevé'
  })()
  // prix de référence : médiane de plusieurs produits de même gamme, ou un seul produit affiché comme tel
  const base = m.comparables >= 3 ? `médiane de ${m.comparables} produits` : 'produit de référence'

  const terminer = () => {
    if (valeur !== null && (valeur !== actuel || magasin.trim() !== (modifie?.magasin ?? ''))) setPrix(id, valeur, magasin.trim() || undefined)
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
            <Pastille ton="info">
              votre prix magasin{modifie.magasin ? `, ${modifie.magasin}` : ''}, {jour(modifie.modifieLe)}
            </Pastille>
          ) : modifie ? (
            <Pastille ton="neutre">référence mise à jour le {jour(modifie.modifieLe)}</Pastille>
          ) : m.statut === 'estime' ? (
            <Pastille ton="attention">référence estimée</Pastille>
          ) : (
            <Pastille ton="ok">
              {base}, {releve}
            </Pastille>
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
        <form
          className="prix-saisie-form"
          onSubmit={(ev) => {
            ev.preventDefault()
            terminer()
          }}
        >
          <span className="avec-unite prix-saisie">
            <ChampNombre value={valeur} onChange={setValeur} autoFocus onEnter={terminer} />
            <span>€</span>
          </span>
          <input
            type="text"
            value={magasin}
            onChange={(ev) => setMagasin(ev.target.value)}
            placeholder="Magasin (facultatif)"
            aria-label="Magasin où vous avez vu ce prix"
            maxLength={40}
          />
          <button type="submit" className="bouton">
            OK
          </button>
        </form>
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
      <p className="note">
        <strong>Prix de référence</strong> : prix TTC relevés en ligne, en milieu de gamme. Touchez un prix pour saisir{' '}
        <strong>votre prix magasin</strong> (avec le magasin) : il ne sera jamais remplacé. Les <strong>prix payés</strong> se notent
        dans la liste de courses et les dépenses.
      </p>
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

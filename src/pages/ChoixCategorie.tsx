import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { normaliser } from '../calculs/format'
import type { Fiche } from '../calculs/commun'
import { useStore } from '../store'
import { Page, Introuvable } from '../ui/Page'
import { FICHES, GROUPES_FICHES } from '../calculs'
import { IconeCategorie } from '../components/icones'

export function ChoixCategorie() {
  const { cid, pid } = useParams()
  const { etat } = useStore()
  const [recherche, setRecherche] = useState('')
  const piece = etat.chantiers.find((c) => c.id === cid)?.pieces.find((p) => p.id === pid)
  if (!piece) return <Introuvable quoi="Cette pièce" />
  const q = normaliser(recherche.trim())
  const tuiles = (fiches: Fiche[]) => (
    <div className="tuiles">
      {fiches.map((f) => (
        <Link key={f.id} to={`/chantier/${cid}/piece/${pid}/nouveau/${f.id}`} className="tuile">
          <span className="icone"><IconeCategorie nom={f.icone} taille={56} /></span>
          <span>{f.nom}</span>
        </Link>
      ))}
    </div>
  )
  const trouvees = FICHES.filter((f) => normaliser(f.nom).includes(q))

  return (
    <Page titre="Quel travail ?" retour={`/chantier/${cid}/piece/${pid}`}>
      <input
        className="recherche"
        type="search"
        placeholder="🔍 Rechercher un travail"
        aria-label="Rechercher un travail"
        value={recherche}
        onChange={(ev) => setRecherche(ev.target.value)}
      />
      {q !== '' && (trouvees.length > 0 ? tuiles(trouvees) : <p className="vide">Aucun travail ne correspond.</p>)}
      {q === '' && GROUPES_FICHES.map((g) => {
        const fiches = FICHES.filter((f) => f.groupe === g.id)
        if (fiches.length === 0) return null
        return (
          <details key={g.id} className="famille-menu">
            <summary>
              {g.nom} <span className="nb">{fiches.length}</span>
            </summary>
            {tuiles(fiches)}
          </details>
        )
      })}
    </Page>
  )
}

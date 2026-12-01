import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ListChecks, RotateCcw } from 'lucide-react'
import { useStore } from '../store'
import { Page, Introuvable } from '../ui/Page'
import { Vide } from '../ui/Composants'
import { devisGlobal } from '../calculs/chantier'
import { prixDuChantier } from '../calculs/versions'
import { texteAvancement, verificationsMagasin, verifsFaites, type Verification } from '../calculs/magasin'

/** « Avant d'aller au magasin » : liste cochable, mémorisée par chantier. */
export function MagasinPage() {
  const { cid } = useParams()
  const { etat, prixMap, basculerVerif } = useStore()
  const chantier = etat.chantiers.find((c) => c.id === cid)
  const liste = useMemo(
    () => (chantier ? verificationsMagasin(chantier, devisGlobal(chantier, etat.pertes, prixDuChantier(chantier, prixMap)), etat.prix) : []),
    [chantier, etat.pertes, etat.prix, prixMap],
  )
  if (!chantier) return <Introuvable quoi="Ce chantier" />
  const retour = `/chantier/${chantier.id}/courses`
  const cochees = new Set(chantier.verifsMagasin ?? [])
  const faites = verifsFaites(liste, chantier.verifsMagasin)
  const vide = chantier.pieces.every((p) => p.travaux.length === 0)

  const groupe = (titre: string, items: Verification[]) => (
    <section className="famille" aria-label={titre}>
      <h2>{titre}</h2>
      <ul className="courses">
        {items.map((x) => (
          <li key={x.id}>
            <label className={cochees.has(x.id) ? 'course fait' : 'course'}>
              <input type="checkbox" checked={cochees.has(x.id)} onChange={() => basculerVerif(chantier.id, x.id)} />
              <span className="quoi">
                <span>{x.titre}</span>
                <small>{x.detail}</small>
              </span>
            </label>
            {x.lien && (
              <Link to={x.lien.vers} className="lien-verif">
                {x.lien.texte}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  )

  return (
    <Page titre="Avant d’aller au magasin" retour={retour}>
      {vide ? (
        <Vide icone={ListChecks} titre="Rien à vérifier pour l’instant" texte="Ajoutez des travaux dans les pièces : la liste de courses et ces vérifications se remplissent toutes seules.">
          <Link to={`/chantier/${chantier.id}`} className="bouton principal">
            Voir les pièces
          </Link>
        </Vide>
      ) : (
        <>
          <div className="bande-total">
            <div className="ligne">
              <span>{chantier.nom}</span>
              <strong>{texteAvancement(faites, liste.length)}</strong>
            </div>
          </div>
          {groupe('Selon votre chantier', liste.filter((x) => x.origine === 'chantier'))}
          {groupe('Rappels pratiques', liste.filter((x) => x.origine === 'rappel'))}
          <button
            className="bouton large"
            hidden={faites === 0}
            onClick={() => {
              if (window.confirm('Tout décocher ?')) for (const x of liste) if (cochees.has(x.id)) basculerVerif(chantier.id, x.id)
            }}
          >
            <RotateCcw /> Tout décocher
          </button>
        </>
      )}
    </Page>
  )
}

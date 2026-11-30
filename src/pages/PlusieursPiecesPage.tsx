// « Appliquer à plusieurs pièces » : réglages communs saisis une fois, mesures prises dans chaque pièce,
// puis un travail indépendant par pièce (copie, sans lien), modifiable seul ensuite.
import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { CopyPlus, TriangleAlert } from 'lucide-react'
import { useStore } from '../store'
import { Page, Introuvable } from '../ui/Page'
import { FormulaireFiche } from '../ui/Champs'
import { ChoixTravail } from './PiecePage'
import { trouverFiche } from '../calculs'
import type { Entrees } from '../calculs/commun'
import { champsDeLaPiece, travauxPourPieces } from '../calculs/plusieurs'
import { devisTravail } from '../calculs/chantier'
import { prixDuChantier } from '../calculs/versions'
import { fmtEuro } from '../calculs/format'
import { effacerStockage } from '../ui/affichage'
import { CLE_BROUILLON } from '../calculs/brouillon'

export function PlusieursPiecesPage() {
  const { cid, cat } = useParams()
  const { etat, prixMap, ajouterTravail } = useStore()
  const nav = useNavigate()
  // venu d'une fiche : ses réglages de départ, et la pièce dont le travail existe déjà (non cochée)
  const depart = useLocation().state as { reglages?: Entrees; exclure?: string } | null
  const chantier = etat.chantiers.find((c) => c.id === cid)
  const fiche = trouverFiche(cat ?? '')
  const [reglages, setReglages] = useState<Entrees>(() => (fiche ? { ...fiche.defauts(), ...(depart?.reglages ?? {}) } : {}))
  const [coches, setCoches] = useState<Set<string>>(() => new Set((chantier?.pieces ?? []).map((p) => p.id).filter((id) => id !== depart?.exclure)))
  const ficheCommune = useMemo(
    () => (fiche ? { ...fiche, champs: fiche.champs.filter((c) => !champsDeLaPiece(fiche.id).includes(c.id)) } : null),
    [fiche],
  )

  if (!chantier) return <Introuvable quoi="Ce chantier" />
  const retour = `/chantier/${chantier.id}`
  if (!fiche || !ficheCommune)
    return (
      <Page titre="Un travail, plusieurs pièces" retour={retour}>
        <p className="note">Choisissez le travail à faire dans plusieurs pièces.</p>
        <ChoixTravail lien={(id) => `${retour}/plusieurs/${id}`} />
      </Page>
    )

  const choisies = chantier.pieces.filter((p) => coches.has(p.id))
  const { prets, incomplets } = travauxPourPieces(fiche, reglages, choisies)
  const prix = prixDuChantier(chantier, prixMap)
  const basculer = (id: string) =>
    setCoches((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const creer = () => {
    for (const { piece, entrees } of prets) ajouterTravail(chantier.id, piece.id, fiche.id, entrees, [])
    effacerStockage(CLE_BROUILLON)
    nav(retour, { replace: true })
  }

  return (
    <Page titre={`${fiche.nom} : plusieurs pièces`} retour={retour}>
      <p className="note">Les mesures viennent de chaque pièce. Les réglages communs valent pour toutes. Chaque pièce reçoit son propre travail.</p>
      <h2 className="titre-section">Pièces</h2>
      {chantier.pieces.length === 0 && <p className="note">Ce chantier n’a pas encore de pièce.</p>}
      <ul className="liste-pieces-choix">
        {chantier.pieces.map((p) => {
          const pret = prets.find((x) => x.piece.id === p.id)
          const manque = incomplets.find((x) => x.piece.id === p.id)
          return (
            <li key={p.id}>
              <label className="course">
                <input type="checkbox" checked={coches.has(p.id)} onChange={() => basculer(p.id)} />
                <span className="quoi">
                  <span>{p.nom}</span>
                  {pret && <small>{fmtEuro(devisTravail({ id: '', categorie: fiche.id, entrees: pret.entrees }, etat.pertes, prix).total)} estimés</small>}
                  {manque && (
                    <small className="manque">
                      <TriangleAlert size={16} /> Mesure manquante : {manque.manquants.join(', ')}
                    </small>
                  )}
                </span>
              </label>
              {manque && (
                <Link to={`${retour}/piece/${p.id}`} className="lien-completer">
                  Compléter les dimensions de {p.nom}
                </Link>
              )}
            </li>
          )
        })}
      </ul>
      <h2 className="titre-section">Réglages communs</h2>
      <FormulaireFiche fiche={ficheCommune} entrees={reglages} pertes={etat.pertes} onChange={setReglages} />
      <div className="collant-bas">
        <button className="bouton principal large" onClick={creer} disabled={prets.length === 0}>
          <CopyPlus /> Créer {prets.length} {prets.length > 1 ? 'travaux' : 'travail'}
          {incomplets.length > 0 ? ` (${incomplets.length} pièce${incomplets.length > 1 ? 's' : ''} à compléter)` : ''}
        </button>
      </div>
    </Page>
  )
}

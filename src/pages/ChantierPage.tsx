import { prixDuChantier } from '../calculs/versions'
import { Link, useParams } from 'react-router-dom'
import { useMemo } from 'react'
import { Copy, CopyPlus, DoorOpen, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import { Page, AjoutNom, Introuvable } from '../ui/Page'
import { BandeTotal, OngletsChantier, Vide } from '../ui/Composants'
import { totalPiece, totauxChantier } from '../calculs/chantier'
import { fmtEuro, fmtNombre } from '../calculs/format'
import { deriverPiece, DIMENSIONS_VIDES } from '../calculs/piece'

export function ChantierPage() {
  const { cid } = useParams()
  const { etat, prixMap, ajouterPiece, supprimerPiece, dupliquerPiece } = useStore()
  const chantier = etat.chantiers.find((c) => c.id === cid)
  const totaux = useMemo(
    () => (chantier ? totauxChantier(chantier, etat.pertes, prixDuChantier(chantier, prixMap)) : null),
    [chantier, etat.pertes, prixMap],
  )
  if (!chantier || !totaux) return <Introuvable quoi="Ce chantier" />
  const ajout = (
    <AjoutNom label="Nom de la nouvelle pièce" placeholder="ex. Salon, Cuisine…" bouton="Ajouter" onAjout={(nom) => ajouterPiece(chantier.id, nom)} />
  )

  return (
    <Page titre={chantier.nom} retour="/">
      <OngletsChantier cid={chantier.id} />
      <BandeTotal libelle="Total du chantier TTC" total={totaux.materiaux} totaux={totaux} cid={chantier.id} />

      <h2 className="titre-section">Pièces</h2>
      {chantier.pieces.length === 0 ? (
        <Vide icone={DoorOpen} titre="Ajoutez la première pièce" texte="Nommez-la (Salon, Cuisine…). Vous saisirez ensuite ses dimensions une seule fois.">
          {ajout}
        </Vide>
      ) : (
        <>
          <ul className="liste">
            {chantier.pieces.map((p) => {
              const surface = deriverPiece({ ...DIMENSIONS_VIDES, ...p.dims }).surfaceSol
              return (
                <li key={p.id} className="carte">
                  <Link to={`/chantier/${chantier.id}/piece/${p.id}`} className="carte-lien">
                    <span className="textes">
                      <strong>{p.nom}</strong>
                      <small>
                        {surface !== null ? `${fmtNombre(surface, 1)} m² · ` : ''}
                        {p.travaux.length} {p.travaux.length > 1 ? 'travaux' : 'travail'}
                      </small>
                    </span>
                    <span className="montant">{fmtEuro(totalPiece(p, etat.pertes, prixDuChantier(chantier, prixMap)))}</span>
                  </Link>
                  <button className="bouton icone" aria-label={`Dupliquer ${p.nom}`} onClick={() => dupliquerPiece(chantier.id, p.id)}>
                    <Copy size={22} />
                  </button>
                  <button
                    className="bouton icone danger"
                    aria-label={`Supprimer ${p.nom}`}
                    onClick={() => {
                      if (window.confirm(`Supprimer la pièce « ${p.nom} » et ses travaux ?`)) supprimerPiece(chantier.id, p.id)
                    }}
                  >
                    <Trash2 size={22} />
                  </button>
                </li>
              )
            })}
          </ul>
          {chantier.pieces.length > 1 && (
            <Link to={`/chantier/${chantier.id}/plusieurs`} className="bouton large">
              <CopyPlus /> Un travail pour plusieurs pièces
            </Link>
          )}
          {ajout}
        </>
      )}
    </Page>
  )
}

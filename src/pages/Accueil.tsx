import { prixDuChantier } from '../calculs/versions'
import { Link, useNavigate } from 'react-router-dom'
import { Copy, HardHat, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import { Page, AjoutNom } from '../ui/Page'
import { Vide } from '../ui/Composants'
import { resumeChantier } from '../calculs/chantier'
import { fmtEuro, fmtNombre } from '../calculs/format'
import { EstimationRapide } from '../ui/EstimationRapide'

export function Accueil() {
  const { etat, prixMap, ajouterChantier, supprimerChantier, dupliquerChantier } = useStore()
  const nav = useNavigate()
  const creer = (nom: string) => nav(`/chantier/${ajouterChantier(nom)}`)

  return (
    <Page titre="Mes chantiers">
      {etat.chantiers.length === 0 ? (
        <>
          <Vide icone={HardHat} titre="Aucun chantier pour l’instant" texte="Un chantier regroupe les pièces d’une maison ou d’un appartement. Donnez-lui un nom pour commencer.">
            <AjoutNom label="Nom du chantier" placeholder="ex. Maison de Lille" bouton="Créer" onAjout={creer} />
          </Vide>
          <EstimationRapide />
        </>
      ) : (
        <>
          <AjoutNom label="Nom du nouveau chantier" placeholder="Nouveau chantier" bouton="Créer" onAjout={creer} />
          <EstimationRapide />
          <ul className="liste">
            {etat.chantiers.map((c) => {
              const r = resumeChantier(c, etat.pertes, prixDuChantier(c, prixMap))
              const part = r.budget > 0 ? Math.min(1, r.depense / r.budget) : 0
              return (
              <li key={c.id} className="carte">
                <Link to={`/chantier/${c.id}`} className="carte-lien">
                  <span className="textes tableau-bord">
                    <strong>{c.nom}</strong>
                    <small>
                      {c.pieces.length} pièce{c.pieces.length > 1 ? 's' : ''}
                      {r.restants > 0 ? `, ${r.restants} article${r.restants > 1 ? 's' : ''} à acheter` : r.budget > 0 ? ', tout est acheté' : ''}
                    </small>
                    {r.budget > 0 && (
                      <>
                        <span className="mini-jauge" aria-hidden="true">
                          <span className={r.depense > r.budget ? 'rempli depasse' : 'rempli'} style={{ width: `${part * 100}%` }} />
                        </span>
                        <small>
                          {fmtEuro(r.depense)} dépensés sur {fmtEuro(r.budget)} estimés
                        </small>
                      </>
                    )}
                    {r.totaux.pourcent > 0 && (
                      <small className="marge-accueil">
                        Matériaux {fmtEuro(r.totaux.materiaux)} + marge pour imprévus ({fmtNombre(r.totaux.pourcent, 1)} %) {fmtEuro(r.totaux.marge)}
                      </small>
                    )}
                  </span>
                  <span className="montant">{fmtEuro(r.budget)}</span>
                </Link>
                <button className="bouton icone" aria-label={`Dupliquer ${c.nom}`} onClick={() => dupliquerChantier(c.id)}>
                  <Copy size={22} />
                </button>
                <button
                  className="bouton icone danger"
                  aria-label={`Supprimer ${c.nom}`}
                  onClick={() => {
                    if (window.confirm(`Supprimer le chantier « ${c.nom} » avec toutes ses pièces ?`)) supprimerChantier(c.id)
                  }}
                >
                  <Trash2 size={22} />
                </button>
              </li>
              )
            })}
          </ul>
        </>
      )}
    </Page>
  )
}

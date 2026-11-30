import { prixDuChantier } from '../calculs/versions'
import { Link, useNavigate } from 'react-router-dom'
import { Copy, HardHat, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import { Page, AjoutNom } from '../ui/Page'
import { Vide } from '../ui/Composants'
import { devisGlobal } from '../calculs/chantier'
import { fmtEuro } from '../calculs/format'

export function Accueil() {
  const { etat, prixMap, ajouterChantier, supprimerChantier, dupliquerChantier } = useStore()
  const nav = useNavigate()
  const creer = (nom: string) => nav(`/chantier/${ajouterChantier(nom)}`)

  return (
    <Page titre="Mes chantiers">
      {etat.chantiers.length === 0 ? (
        <Vide icone={HardHat} titre="Aucun chantier pour l’instant" texte="Un chantier regroupe les pièces d’une maison ou d’un appartement. Donnez-lui un nom pour commencer.">
          <AjoutNom label="Nom du chantier" placeholder="ex. Maison de Lille" bouton="Créer" onAjout={creer} />
        </Vide>
      ) : (
        <>
          <AjoutNom label="Nom du nouveau chantier" placeholder="Nouveau chantier" bouton="Créer" onAjout={creer} />
          <ul className="liste">
            {etat.chantiers.map((c) => (
              <li key={c.id} className="carte">
                <Link to={`/chantier/${c.id}`} className="carte-lien">
                  <span className="textes">
                    <strong>{c.nom}</strong>
                    <small>
                      {c.pieces.length} pièce{c.pieces.length > 1 ? 's' : ''}
                    </small>
                  </span>
                  <span className="montant">{fmtEuro(devisGlobal(c, etat.pertes, prixDuChantier(c, prixMap)).total)}</span>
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
            ))}
          </ul>
        </>
      )}
    </Page>
  )
}

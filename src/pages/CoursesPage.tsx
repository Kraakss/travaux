import { prixDuChantier } from '../calculs/versions'
import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { RotateCcw, ShoppingCart } from 'lucide-react'
import { Vide } from '../ui/Composants'
import { ChampNombre } from '../ui/Champs'
import { useStore } from '../store'
import { Page, Introuvable } from '../ui/Page'
import { devisGlobal } from '../calculs/chantier'
import { fmtEuro, fmtNombre } from '../calculs/format'

export function CoursesPage() {
  const { cid } = useParams()
  const { etat, prixMap, basculerCoche, decocherTout, setPaye } = useStore()
  const chantier = etat.chantiers.find((c) => c.id === cid)
  const devis = useMemo(() => (chantier ? devisGlobal(chantier, etat.pertes, prixDuChantier(chantier, prixMap)) : null), [chantier, etat.pertes, prixMap])
  if (!chantier || !devis) return <Introuvable quoi="Ce chantier" />

  const coches = new Set(chantier.coches ?? [])
  const lignes = devis.familles.flatMap((f) => f.lignes)
  const restant = lignes.filter((l) => !coches.has(l.cle)).reduce((s, l) => s + l.total, 0)
  const nbCoches = lignes.filter((l) => coches.has(l.cle)).length
  const payes = chantier.payes ?? {}
  const totalPaye = lignes.reduce((s, l) => s + (coches.has(l.cle) ? (payes[l.cle] ?? 0) : 0), 0)

  return (
    <Page titre="Liste de courses" retour={`/chantier/${chantier.id}`}>
      {lignes.length === 0 ? (
        <Vide icone={ShoppingCart} titre="Rien à acheter pour l’instant" texte="Ajoutez des travaux dans les pièces : la liste se remplit toute seule.">
          <Link to={`/chantier/${chantier.id}`} className="bouton principal">
            Voir les pièces
          </Link>
        </Vide>
      ) : (
        <div className="bande-total">
          <div className="ligne">
            <span>
              Reste à acheter · {lignes.length - nbCoches} sur {lignes.length}
            </span>
            <strong>{fmtEuro(restant)}</strong>
          </div>
          {totalPaye > 0 && (
            <div className="ligne">
              <span>Prix payés notés</span>
              <span>{fmtEuro(totalPaye)}</span>
            </div>
          )}
        </div>
      )}

      {devis.familles.map((f) => {
        const faits = f.lignes.filter((l) => coches.has(l.cle)).length
        return (
          <details key={f.famille} className="famille-menu" open={faits < f.lignes.length}>
            <summary>
              {f.nom}{' '}
              <span className="nb">
                {faits}/{f.lignes.length}
              </span>
            </summary>
            <ul className="courses">
              {f.lignes.map((l) => (
                <li key={l.cle}>
                  <label className={coches.has(l.cle) ? 'course fait' : 'course'}>
                    <input type="checkbox" checked={coches.has(l.cle)} onChange={() => basculerCoche(chantier.id, l.cle)} />
                    <span className="quoi">
                      <span>
                        <strong>{fmtNombre(l.quantite, 1)}</strong> × {l.nom}
                      </span>
                      <small>{l.unite}</small>
                    </span>
                    <span className="num">{fmtEuro(l.total)}</span>
                  </label>
                  {coches.has(l.cle) && (
                    <label className="paye">
                      <span className="note">Prix payé (facultatif)</span>
                      <span className="avec-unite">
                        <ChampNombre value={payes[l.cle] ?? null} placeholder={String(l.total).replace('.', ',')} onChange={(v) => setPaye(chantier.id, l.cle, v)} />
                        <span>€</span>
                      </span>
                    </label>
                  )}
                </li>
              ))}
            </ul>
          </details>
        )
      })}

      <button
        className="bouton large"
        hidden={nbCoches === 0}
        onClick={() => {
          if (window.confirm('Tout décocher ?')) decocherTout(chantier.id)
        }}
      >
        <RotateCcw /> Tout décocher
      </button>
    </Page>
  )
}

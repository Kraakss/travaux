import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { useStore } from '../store'
import { Page, Introuvable } from '../ui/Page'
import { devisGlobal } from '../calculs/chantier'
import { fmtEuro, fmtNombre } from '../calculs/format'

export function CoursesPage() {
  const { cid } = useParams()
  const { etat, prixMap, basculerCoche, decocherTout } = useStore()
  const chantier = etat.chantiers.find((c) => c.id === cid)
  const devis = useMemo(() => (chantier ? devisGlobal(chantier, etat.pertes, prixMap) : null), [chantier, etat.pertes, prixMap])
  if (!chantier || !devis) return <Introuvable quoi="Ce chantier" />

  const coches = new Set(chantier.coches ?? [])
  const lignes = devis.familles.flatMap((f) => f.lignes)
  const restant = lignes.filter((l) => !coches.has(l.cle)).reduce((s, l) => s + l.total, 0)
  const nbCoches = lignes.filter((l) => coches.has(l.cle)).length

  return (
    <Page titre="Liste de courses" retour={`/chantier/${chantier.id}/devis`}>
      <div className="total grand">
        <span>Reste à acheter</span>
        <strong>{fmtEuro(restant)}</strong>
      </div>
      {lignes.length === 0 && <p className="vide">Rien à acheter : ajoutez des travaux dans les pièces.</p>}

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
                </li>
              ))}
            </ul>
          </details>
        )
      })}

      <button
        className="bouton large"
        disabled={nbCoches === 0}
        onClick={() => {
          if (window.confirm('Tout décocher ?')) decocherTout(chantier.id)
        }}
      >
        ↺ Tout décocher
      </button>
    </Page>
  )
}

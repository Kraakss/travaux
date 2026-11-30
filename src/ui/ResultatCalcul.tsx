import { useMemo } from 'react'
import { BadgeCheck, Info, ShieldAlert, TriangleAlert } from 'lucide-react'
import { Pastille } from './Composants'
import { fiabiliteDe, NIVEAUX } from '../calculs/fiabilite'
import type { Fiche, Entrees } from '../calculs/commun'
import type { Pertes } from '../calculs/commun'
import { construireDevis, type Prix } from '../calculs/devis'
import { fmtEuro, fmtNombre } from '../calculs/format'
import { entreesEffectives } from '../calculs/ajustements'

/** Résultat d'une fiche : « Quoi acheter » d'abord, détails du calcul repliés. */
export function ResultatCalcul({ fiche, entrees, pertes, prix }: { fiche: Fiche; entrees: Entrees; pertes: Pertes; prix: Prix }) {
  const { res, devis } = useMemo(() => {
    const res = fiche.calculer(entreesEffectives(fiche, entrees, pertes), pertes)
    return { res, devis: construireDevis([res], prix) }
  }, [fiche, entrees, pertes, prix])
  const lignes = devis.familles.flatMap((f) => f.lignes)
  const details = res.infos.length > 0 || (res.notes ?? []).length > 0

  const fiabilite = fiabiliteDe(fiche.id)
  const niveau = NIVEAUX[fiabilite.niveau]

  return (
    <section className="resultat">
      <h2>Quoi acheter</h2>
      <div className={`fiabilite ${fiabilite.niveau}`}>
        <Pastille ton={fiabilite.niveau === 'courant' ? 'ok' : fiabilite.niveau === 'estimation' ? 'info' : 'attention'}>
          {fiabilite.niveau === 'pro' ? <ShieldAlert size={16} /> : <BadgeCheck size={16} />} {niveau.titre}
        </Pastille>
        <small>
          {niveau.texte}
          {fiabilite.precision ? ` ${fiabilite.precision}` : ''}
        </small>
      </div>
      {res.avertissements.map((a) => (
        <p key={a} className="alerte">
          <TriangleAlert size={20} /> <span>{a}</span>
        </p>
      ))}
      {lignes.length === 0 ? (
        <p className="note">Remplissez les mesures ci-dessous : la liste des matériaux s’affiche ici.</p>
      ) : (
        <ul className="achats">
          {lignes.map((l) => (
            <li className="achat" key={l.cle}>
              <span className="qte">{fmtNombre(l.quantite, 1)}</span>
              <span className="quoi">
                <span>{l.nom}</span>
                <small>
                  {l.unite} à {fmtEuro(l.prixUnitaire)}
                  {l.note ? ` · ${l.note}` : ''}
                </small>
              </span>
              <span className="prix">{fmtEuro(l.total)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="total">
        <span>Total TTC</span>
        <strong>{fmtEuro(devis.total)}</strong>
      </div>
      {details && (
        <details className="options">
          <summary>Détails du calcul</summary>
          {(res.notes ?? []).map((n) => (
            <p key={n} className="conseil">
              <Info size={20} /> <span>{n}</span>
            </p>
          ))}
          <dl className="infos">
            {res.infos.map((i) => (
              <div key={i.cle}>
                <dt>{i.label}</dt>
                <dd>
                  {fmtNombre(i.valeur, 2)} {i.unite ?? ''}
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </section>
  )
}

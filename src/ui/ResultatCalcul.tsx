import { useMemo } from 'react'
import { BadgeCheck, Info, ShieldAlert, TriangleAlert } from 'lucide-react'
import { Pastille } from './Composants'
import { fiabiliteDe, NIVEAUX } from '../calculs/fiabilite'
import type { Fiche, Entrees } from '../calculs/commun'
import type { Pertes } from '../calculs/commun'
import type { Prix } from '../calculs/devis'
import { datePrix, decompte, materiauDeLigne } from '../calculs/decompte'
import { useStore } from '../store'
import { mainOeuvreTravail } from '../calculs/mainOeuvre'
import { MainOeuvre } from './MainOeuvre'
import { fmtEuro, fmtNombre } from '../calculs/format'
import { entreesEffectives } from '../calculs/ajustements'

/** Résultat d'une fiche : « Quoi acheter » d'abord, détails du calcul repliés. */
export function ResultatCalcul({ fiche, entrees, pertes, prix }: { fiche: Fiche; entrees: Entrees; pertes: Pertes; prix: Prix }) {
  const { etat } = useStore()
  const { res, d } = useMemo(
    () => ({ res: fiche.calculer(entreesEffectives(fiche, entrees, pertes), pertes), d: decompte(fiche, entrees, pertes, prix) }),
    [fiche, entrees, pertes, prix],
  )
  const devis = d.devis
  const lignes = devis.familles.flatMap((f) => f.lignes)
  // dates des prix utilisés : « prix du 16/11/2026 au 30/11/2026 », et combien sont estimés
  const dates = lignes.map((l) => datePrix(materiauDeLigne(l.cle), etat.prix))
  const connues = dates.filter((x): x is string => !!x).sort()
  const nbEstimes = dates.length - connues.length
  const jour = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR')
  const details = res.infos.length > 0 || (res.notes ?? []).length > 0

  const fiabilite = fiabiliteDe(fiche.id)
  const niveau = NIVEAUX[fiabilite.niveau]

  return (
    <section className="resultat">
      <h2>À acheter</h2>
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
      {lignes.length > 0 && d.marge !== null && (
        <p className="note">Quantités avec {fmtNombre(d.marge, 1)} % de marge de perte, arrondies au conditionnement vendu.</p>
      )}
      {lignes.length === 0 ? (
        <p className="note">Remplissez les mesures ci-dessous : la liste des matériaux s’affiche ici.</p>
      ) : (
        <ul className="achats">
          {lignes.map((l) => {
            const x = d.lignes[l.cle]
            return (
              <li className="achat" key={l.cle}>
                <span className="qte">{fmtNombre(l.quantite, 1)}</span>
                <span className="quoi">
                  <span>{l.nom}</span>
                  <small>
                    {l.unite}{l.prixUnitaire > 0 ? ` à ${fmtEuro(l.prixUnitaire)}` : ", prix à compléter (Prix à vérifier)"}
                    {l.note ? ` · ${l.note}` : ''}
                  </small>
                  {x && (
                    <dl className="decompte">
                      <div>
                        <dt>Besoin calculé</dt>
                        <dd>{fmtNombre(x.besoin, 1)}</dd>
                      </div>
                      <div>
                        <dt>Surplus</dt>
                        <dd>{fmtNombre(x.surplus, 1)}</dd>
                      </div>
                    </dl>
                  )}
                </span>
                <span className="prix">{fmtEuro(l.total)}</span>
              </li>
            )
          })}
        </ul>
      )}
      <div className="total">
        <span>Total TTC</span>
        <strong key={devis.total} className="chiffre">{fmtEuro(devis.total)}</strong>
      </div>
      {connues.length > 0 && (
        <p className="note">
          Prix {connues[0] === connues.at(-1) ? `du ${jour(connues[0])}` : `du ${jour(connues[0])} au ${jour(connues.at(-1)!)}`}
          {nbEstimes > 0 ? `, dont ${nbEstimes} estimé${nbEstimes > 1 ? 's' : ''}` : ''}.
        </p>
      )}
      {lignes.length > 0 && <MainOeuvre estimation={mainOeuvreTravail(fiche.id, entrees, etat.mainOeuvre)} reglages={etat.mainOeuvre} />}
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

// Main-d'œuvre indicative : temps estimé (selon le niveau de l'exécutant) et coût si artisan (TTC), à part du total des matériaux.
import { Clock } from 'lucide-react'
import { NIVEAUX, type EstimationMO, type ReglagesMainOeuvre } from '../calculs/mainOeuvre'
import { fmtEuro, fmtNombre } from '../calculs/format'
import { Pastille } from './Composants'

export const MENTION_MO = 'Durée variable selon le chantier, le support et le niveau de l’exécutant.'

/** « taux de 40 € HT de l'heure, TVA 10 % » */
export const baseMO = (r: ReglagesMainOeuvre) => `taux de ${fmtEuro(r.taux)} HT de l’heure, TVA ${fmtNombre(r.tva, 1)} %`

/** « 12 à 18 h (≈ 2 à 3 jours à 7 h) » */
export const texteTemps = (min: number, max: number, r: ReglagesMainOeuvre) =>
  `${fmtNombre(min, 0)} à ${fmtNombre(max, 0)} h (≈ ${fmtNombre(min / r.heuresJour, 1)} à ${fmtNombre(max / r.heuresJour, 1)} jours à ${fmtNombre(r.heuresJour, 0)} h)`

const STATUTS = { sourcee: 'sourcée', estimee: 'estimée', modifiee: 'modifiée par vous' } as const

export function MainOeuvre({ estimation, reglages }: { estimation: EstimationMO; reglages: ReglagesMainOeuvre }) {
  if (estimation.etat === 'non-estimee') return <p className="note">Main-d’œuvre : non estimée ({estimation.raison}).</p>
  return (
    <div className="main-oeuvre">
      <p>
        <Clock size={18} /> Temps estimé ({NIVEAUX[reglages.niveau].nom.toLowerCase()}) :{' '}
        <strong>{texteTemps(estimation.heuresMin, estimation.heuresMax, reglages)}</strong>
        <Pastille ton={estimation.statut === 'sourcee' ? 'ok' : estimation.statut === 'modifiee' ? 'info' : 'attention'}>
          {STATUTS[estimation.statut]}
        </Pastille>
      </p>
      <p>
        Coût si artisan : <strong>{fmtEuro(estimation.min)} à {fmtEuro(estimation.max)} TTC</strong>
      </p>
      <small>
        {estimation.pro ? 'Validation professionnelle nécessaire : ordre de grandeur, jamais un chiffrage. ' : ''}
        Non compris dans le total ({baseMO(reglages)}). {MENTION_MO}
      </small>
    </div>
  )
}

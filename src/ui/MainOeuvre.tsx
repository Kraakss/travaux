// Affichage de la main-d'œuvre indicative (TTC), toujours séparé du total des matériaux.
import { Clock } from 'lucide-react'
import type { EstimationMO, ReglagesMainOeuvre } from '../calculs/mainOeuvre'
import { fmtEuro, fmtNombre } from '../calculs/format'

export const MENTION_MO = 'Durée variable selon le chantier, le support et le niveau de l’exécutant.'

/** « taux de 40 € HT de l'heure, TVA 10 % » */
export const baseMO = (r: ReglagesMainOeuvre) => `taux de ${fmtEuro(r.taux)} HT de l’heure, TVA ${fmtNombre(r.tva, 1)} %`

export function MainOeuvre({ estimation, reglages }: { estimation: EstimationMO; reglages: ReglagesMainOeuvre }) {
  if (estimation.etat === 'pro') return null // travail à confier à un professionnel : pas de poste main-d'œuvre
  if (estimation.etat === 'non-estimee') return <p className="note">Main-d’œuvre : non estimée pour ce travail.</p>
  return (
    <div className="main-oeuvre">
      <p>
        <Clock size={18} /> Main-d’œuvre indicative : <strong>{fmtEuro(estimation.min)} à {fmtEuro(estimation.max)} TTC</strong>
      </p>
      <small>
        Environ {fmtNombre(estimation.heuresMin, 0)} à {fmtNombre(estimation.heuresMax, 0)} h ({baseMO(reglages)}), non comprise dans le total.
        {estimation.cadenceEstimee ? ' Cadence estimée (déduite de sa source, non lue telle quelle).' : ''} {MENTION_MO}
      </small>
    </div>
  )
}

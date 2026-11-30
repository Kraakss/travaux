// Affichage de la main-d'œuvre indicative, toujours séparé du total des matériaux.
import { Clock } from 'lucide-react'
import type { EstimationMO } from '../calculs/mainOeuvre'
import { fmtEuro, fmtNombre } from '../calculs/format'

export const MENTION_MO = 'Durée variable selon le chantier, le support et le niveau de l’exécutant.'

export function MainOeuvre({ estimation }: { estimation: EstimationMO }) {
  if (estimation.etat === 'pro') return null // travail à confier à un professionnel : pas de poste main-d'œuvre
  if (estimation.etat === 'non-estimee') return <p className="note">Main-d’œuvre : non estimée pour ce travail.</p>
  return (
    <div className="main-oeuvre">
      <p>
        <Clock size={18} /> Main-d’œuvre indicative : <strong>{fmtEuro(estimation.min)} à {fmtEuro(estimation.max)} HT</strong>
      </p>
      <small>
        Environ {fmtNombre(estimation.heuresMin, 0)} à {fmtNombre(estimation.heuresMax, 0)} h, non comprise dans le total. {MENTION_MO}
      </small>
    </div>
  )
}

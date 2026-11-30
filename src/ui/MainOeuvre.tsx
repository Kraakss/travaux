// Main-d'œuvre indicative d'un professionnel : temps estimé et coût si artisan (TTC), à part du total des matériaux.
import { Clock } from 'lucide-react'
import type { EstimationMO, ReglagesMainOeuvre, StatutTemps } from '../calculs/mainOeuvre'
import { fmtEuro, fmtNombre } from '../calculs/format'
import { Pastille } from './Composants'

export const MENTION_MO = 'Durée variable selon le chantier, le support et l’accès.'

/** « taux de 40 € HT de l'heure, TVA 10 % » */
export const baseMO = (r: ReglagesMainOeuvre) => `taux de ${fmtEuro(r.taux)} HT de l’heure, TVA ${fmtNombre(r.tva, 1)} %`

/** « 12 à 18 h (≈ 1,7 à 2,6 jours à 7 h) » */
export const texteTemps = (min: number, max: number, r: ReglagesMainOeuvre) =>
  `${fmtNombre(min, 0)} à ${fmtNombre(max, 0)} h (≈ ${fmtNombre(min / r.heuresJour, 1)} à ${fmtNombre(max / r.heuresJour, 1)} jours à ${fmtNombre(r.heuresJour, 0)} h)`

/** Libellés et tons des statuts : une valeur déduite ou indicative n'est jamais présentée comme sourcée */
export const STATUTS_MO: Record<StatutTemps | 'modifiee', { texte: string; ton: 'ok' | 'info' | 'attention' | 'neutre' }> = {
  sourcee: { texte: 'sourcée', ton: 'ok' },
  estimee: { texte: 'estimée', ton: 'attention' },
  deduite: { texte: 'déduite', ton: 'attention' },
  indicative: { texte: 'indicative', ton: 'neutre' },
  modifiee: { texte: 'modifiée par vous', ton: 'info' },
}

export function MainOeuvre({ estimation, reglages }: { estimation: EstimationMO; reglages: ReglagesMainOeuvre }) {
  if (estimation.etat === 'non-estimee') return <p className="note">Main-d’œuvre : non estimée ({estimation.raison}).</p>
  const statut = STATUTS_MO[estimation.statut]
  return (
    <div className="main-oeuvre">
      <p>
        <Clock size={18} /> Temps estimé (professionnel) : <strong>{texteTemps(estimation.heuresMin, estimation.heuresMax, reglages)}</strong>
        <Pastille ton={statut.ton}>{statut.texte}</Pastille>
        {estimation.unique && <Pastille ton="neutre">valeur unique</Pastille>}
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

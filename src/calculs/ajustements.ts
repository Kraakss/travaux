// Réglages par travail appliqués AVANT les calculateurs, qui ne changent pas (fonctions pures, testées) :
// - difficulté de pose : modifie la marge de perte des matériaux découpés ;
// - état des murs (peinture) : modifie le rendement en m² par litre.
// Valeur absente = « normale » / « normal » = comportement d'avant.
import type { Entrees, Fiche, Pertes } from './commun'

export type Difficulte = 'simple' | 'normale' | 'complexe'
export type Support = 'lisse' | 'normal' | 'rugueux'

/** Fiches dont les matériaux sont découpés (carrelage, placo, parquet, plinthes, lames…) */
export const FICHES_DECOUPE = new Set([
  'plafond-placo', 'cloison-placo', 'doublage-colle', 'doublage-ossature', 'carreaux-platre', 'cloison-alveolaire',
  'carrelage', 'carrelage-mural', 'parquet', 'terrasse-lambourdes', 'terrasse-dalles',
])

/** Simple : 5 points de moins (sans descendre sous la moitié) ; complexe : 5 points de plus. Sources : Sources des calculs. */
export function pertesDifficulte(normale: number): Record<Difficulte, number> {
  return { simple: Math.max(normale - 5, Math.round(normale / 2)), normale, complexe: normale + 5 }
}

/** Rendement réel / rendement indiqué sur le pot */
export const FACTEUR_SUPPORT: Record<Support, number> = { lisse: 1.1, normal: 1, rugueux: 0.7 }

const r2 = (x: number) => Math.round(x * 100) / 100

export function entreesEffectives(fiche: Fiche, e: Entrees, pertes: Pertes): Entrees {
  let r = e
  const d = e.difficulte
  const perteSaisie = e.perte !== null && e.perte !== undefined
  if (FICHES_DECOUPE.has(fiche.id) && fiche.perteDefaut && !perteSaisie && (d === 'simple' || d === 'complexe'))
    r = { ...r, perte: pertesDifficulte(fiche.perteDefaut(e, pertes))[d] }
  const s = e.support
  if (fiche.id === 'peinture' && (s === 'lisse' || s === 'rugueux')) {
    const f = FACTEUR_SUPPORT[s]
    const rsc = typeof e.rendementSousCouche === 'number' ? e.rendementSousCouche : 9 // même défaut que le calculateur
    r = { ...r, rendement: typeof e.rendement === 'number' ? r2(e.rendement * f) : e.rendement, rendementSousCouche: r2(rsc * f) }
  }
  return r
}

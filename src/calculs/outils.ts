// Outils de pose : ceux d'une fiche, et ceux de tout un chantier fusionnés sans doublon (écran Courses).
import { OUTILS, type OutilsFiche } from '../data/outils'
import { trouverFiche } from './index'
import type { Chantier } from './chantier'

export const outilsDeFiche = (ficheId: string): OutilsFiche => OUTILS[ficheId] ?? { outils: [] }

/** Outils de tout le chantier, sans doublon, dans l'ordre où ils apparaissent ; `fiches` : travaux qui en ont besoin */
export function outilsChantier(c: Pick<Chantier, 'pieces'>): { nom: string; fiches: string[] }[] {
  const outils = new Map<string, Set<string>>()
  for (const p of c.pieces)
    for (const t of p.travaux) {
      const fiche = trouverFiche(t.categorie)?.nom ?? t.categorie
      for (const nom of outilsDeFiche(t.categorie).outils) {
        if (!outils.has(nom)) outils.set(nom, new Set())
        outils.get(nom)!.add(fiche)
      }
    }
  return [...outils].map(([nom, fiches]) => ({ nom, fiches: [...fiches] }))
}

// Versionnement d'un travail : date, version des calculs, version des prix et prix appliqués (fonctions pures).
import { GROUPES_PAR_ID } from '../data/materiaux'
import { prixDe, type Prix } from './devis'
import { resultatTravail, type Chantier, type Travail } from './chantier'
import type { Pertes } from './commun'

/** À incrémenter quand une formule de calcul change (les anciens travaux gardent leur numéro). */
export const VERSION_CALCULS = 4 // 2 : cloison placo, bande et enduit par m² de parement (SNIP fiche n° 18), 01/12/2026 ; 3 : bande du plafond placo 1,58 ml/m² (SNIP), 02/12/2026 ; 4 : bande du doublage sur ossature 1,73 ml/m², enduit du plafond 0,35 / 0,45 kg/m² (SNIP), 03/12/2026

export interface Calcul {
  /** Date ISO de l'estimation */
  le: string
  versionCalculs: number
  versionPrix: number
  /** Prix unitaires appliqués aux matériaux de ce travail (pots compris) */
  prix: Prix
}

/** Matériaux réellement utilisés par un travail (un groupe au litre compte pour tous ses pots) */
function materiauxDe(t: Pick<Travail, 'categorie' | 'entrees'>, pertes: Pertes): string[] {
  const ids = new Set<string>()
  for (const l of resultatTravail(t as Travail, pertes).lignes) {
    const g = GROUPES_PAR_ID[l.materiauId]
    if (g) g.pots.forEach((p) => ids.add(p.materiauId))
    else ids.add(l.materiauId)
  }
  return [...ids]
}

export function instantane(t: Pick<Travail, 'categorie' | 'entrees'>, pertes: Pertes, prix: Prix, versionPrix: number, le: string): Calcul {
  return {
    le,
    versionCalculs: VERSION_CALCULS,
    versionPrix,
    prix: Object.fromEntries(materiauxDe(t, pertes).map((id) => [id, prixDe(id, prix)])),
  }
}

/** Matériaux dont le prix a changé depuis l'estimation (travaux sans estimation enregistrée : ignorés). */
export function prixChanges(c: Chantier, prix: Prix): string[] {
  const ids = new Set<string>()
  for (const p of c.pieces)
    for (const t of p.travaux)
      for (const [id, v] of Object.entries(t.calcul?.prix ?? {})) if (Math.abs(prixDe(id, prix) - v) > 0.005) ids.add(id)
  return [...ids]
}

/** Prix à utiliser pour un chantier : les prix actuels, sauf si l'utilisateur a choisi de garder ceux de l'estimation. */
export function prixDuChantier(c: Chantier | undefined, prix: Prix): Prix {
  if (!c?.garderPrix) return prix
  const gardes: Prix = {}
  // la plus récente estimation l'emporte quand deux travaux ont le même matériau
  const travaux = c.pieces.flatMap((p) => p.travaux).filter((t) => t.calcul)
  travaux.sort((a, b) => a.calcul!.le.localeCompare(b.calcul!.le)).forEach((t) => Object.assign(gardes, t.calcul!.prix))
  return { ...prix, ...gardes }
}

/** Date de l'estimation la plus récente du chantier (null : aucun travail daté, données d'avant) */
export function dateEstimation(c: Chantier): string | null {
  const dates = c.pieces.flatMap((p) => p.travaux).map((t) => t.calcul?.le).filter((d): d is string => !!d)
  return dates.length ? dates.sort().at(-1)! : null
}

/** « Recalculer » : tous les travaux prennent les prix actuels. */
export function recalculer(c: Chantier, pertes: Pertes, prix: Prix, versionPrix: number, le: string): Chantier {
  return {
    ...c,
    garderPrix: undefined,
    pieces: c.pieces.map((p) => ({ ...p, travaux: p.travaux.map((t) => ({ ...t, calcul: instantane(t, pertes, prix, versionPrix, le) })) })),
  }
}

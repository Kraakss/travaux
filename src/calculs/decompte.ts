// Résultat d'un travail décomposé : besoin calculé, marge de perte, à acheter (conditionnements), surplus.
import type { Entrees, Fiche, Pertes } from './commun'
import { construireDevis, type Devis, type Prix } from './devis'
import { entreesEffectives } from './ajustements'
import { MATERIAUX_PAR_ID } from '../data/materiaux'
import type { PrixModifie } from './prix'

export interface Decompte {
  devis: Devis
  /** Marge de perte appliquée, en % (null : fiche sans marge) */
  marge: number | null
  /** Par clé de ligne : besoin sans marge, besoin avec marge, surplus (unités de vente) */
  lignes: Record<string, { besoin: number; avecMarge: number; surplus: number }>
}

export function decompte(fiche: Fiche, entrees: Entrees, pertes: Pertes, prix: Prix): Decompte {
  const eff = entreesEffectives(fiche, entrees, pertes)
  const res = fiche.calculer(eff, pertes)
  const devis = construireDevis([res], prix)
  const marge = fiche.perteDefaut ? (typeof eff.perte === 'number' ? eff.perte : fiche.perteDefaut(eff, pertes)) : null
  // même calcul sans marge de perte : le besoin réel
  const net = marge !== null ? construireDevis([fiche.calculer({ ...eff, perte: 0 }, pertes)], prix) : devis
  const besoins = new Map(net.familles.flatMap((f) => f.lignes).map((l) => [l.cle, l.quantiteExacte]))
  const lignes: Decompte['lignes'] = {}
  for (const l of devis.familles.flatMap((f) => f.lignes)) {
    if (l.groupe) continue // pots de peinture : besoin en litres, déjà détaillé dans la note
    lignes[l.cle] = { besoin: besoins.get(l.cle) ?? l.quantiteExacte, avecMarge: l.quantiteExacte, surplus: Math.max(0, l.quantite - l.quantiteExacte) }
  }
  return { devis, marge, lignes }
}

/** Matériau d'une ligne de devis (« id|facteur » ou « groupe:pot ») */
export const materiauDeLigne = (cle: string) => (cle.includes(':') ? cle.split(':')[1] : cle.split('|')[0])

/** Date du prix utilisé (AAAA-MM-JJ) : votre prix, une mise à jour, ou le relevé ; null pour un prix estimé */
export function datePrix(id: string, prix: Record<string, PrixModifie>): string | null {
  const p = prix[id]
  if (p) return p.modifieLe.slice(0, 10)
  const m = MATERIAUX_PAR_ID[id]
  if (!m || m.statut === 'estime') return null
  const d = m.sources[0]?.date ?? m.date ?? null
  return d && /^\d{4}-\d{2}$/.test(d) ? `${d}-01` : d
}

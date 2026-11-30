// Main-d'œuvre INDICATIVE (fonctions pures) : jamais ajoutée au total sans le choix de l'utilisateur.
// Sources lues le 30/11/2026, détaillées dans sources-formules.ts (« main-oeuvre-… »).
import type { Entrees } from './commun'
import type { Chantier } from './chantier'
import { trouverFiche } from './index'
import { fiabiliteDe } from './fiabilite'
import { nb } from './commun'

/** Unités posées par jour et par personne, en fourchette */
export interface Cadence {
  min: number
  max: number
}

export interface ReglagesMainOeuvre {
  /** € HT de l'heure (à confirmer) */
  taux: number
  /** Heures de travail par jour */
  heuresJour: number
  /** TVA de la main-d'œuvre, en % (absente dans les données d'avant : valeur par défaut) */
  tva: number
  /** Cadences modifiées par l'utilisateur, par fiche */
  cadences: Record<string, Cadence>
}

/**
 * Taux : 40 € HT/h, à confirmer. Obat (29/06/2026) : peintre 30 à 40 €, plaquiste 35 à 45 € ; prix-travaux-m2 (2026) :
 * moyenne 40 à 60 €. Aucune donnée propre aux Hauts-de-France trouvée.
 * Heures par jour : 7, estimé (35 h par semaine, service-public.fr vérifié le 25/09/2025, réparties sur 5 jours).
 * TVA : 10 %, à confirmer (travaux de rénovation d'un logement achevé depuis plus de 2 ans ; impots.gouv.fr modifié le 05/03/2026,
 * service-public.gouv.fr F23568 vérifié le 21/02/2026 ; 5,5 % pour la rénovation énergétique, 20 % pour un logement de moins de 2 ans).
 */
export const MAIN_OEUVRE_DEFAUT: ReglagesMainOeuvre = { taux: 40, heuresJour: 7, tva: 10, cadences: {} }

const L = (e: Entrees, id: string) => nb(e[id])

/** Cadences par fiche : unité, fourchette par défaut, quantité posée tirée des mesures du travail */
// `estimee` : cadence qui n'est pas lue telle quelle dans sa source (calculée à partir d'un exemple ou d'une durée)
export const CADENCES: Record<string, { unite: string; defaut: Cadence; quantite: (e: Entrees) => number; source: string; estimee?: boolean }> = {
  // Habitatpresto (28/10/2026) : faux plafond BA13 d'environ 35 m² en 3 à 4 jours → 8,75 à 11,7 m²/jour
  'plafond-placo': { unite: 'm²/jour', defaut: { min: 8.75, max: 11.7 }, quantite: (e) => L(e, 'longueur') * L(e, 'largeur'), source: 'main-oeuvre-placo', estimee: true },
  // La Maison Saint-Gobain (24/04/2025) : carrelage 7 à 8 m²/jour (plus 24 h de séchage avant les joints)
  carrelage: { unite: 'm²/jour', defaut: { min: 7, max: 8 }, quantite: (e) => Math.max(0, L(e, 'longueur') * L(e, 'largeur') - L(e, 'retire')), source: 'main-oeuvre-saint-gobain' },
  'carrelage-mural': { unite: 'm²/jour', defaut: { min: 7, max: 8 }, quantite: (e) => L(e, 'longueur') * L(e, 'hauteur'), source: 'main-oeuvre-saint-gobain' },
  // même source : parquet massif 10 m²/jour, contrecollé ou stratifié 30 m²/jour
  parquet: { unite: 'm²/jour', defaut: { min: 10, max: 30 }, quantite: (e) => L(e, 'longueur') * L(e, 'largeur'), source: 'main-oeuvre-saint-gobain' },
  // même source : 1 jour par pièce de 15 à 20 m² au sol
  'papier-peint': { unite: 'm² au sol/jour', defaut: { min: 15, max: 20 }, quantite: (e) => L(e, 'longueur') * L(e, 'largeur'), source: 'main-oeuvre-saint-gobain', estimee: true },
  // même source : 2 à 3 jours par pièce dont 1 jour de séchage → 1 à 2 jours de travail, soit 0,5 à 1 pièce par jour
  peinture: { unite: 'pièce/jour', defaut: { min: 0.5, max: 1 }, quantite: () => 1, source: 'main-oeuvre-saint-gobain', estimee: true },
}

/** Lit des réglages venus du navigateur ou d'un fichier ; valeurs invalides → défaut */
export function lireReglagesMainOeuvre(o: any): ReglagesMainOeuvre {
  const positif = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : d)
  const cadences: Record<string, Cadence> = {}
  for (const [id, c] of Object.entries(o?.cadences ?? {}) as [string, any][])
    if (CADENCES[id] && positif(c?.min, 0) > 0 && positif(c?.max, 0) >= c.min) cadences[id] = { min: c.min, max: c.max }
  const tva = typeof o?.tva === 'number' && Number.isFinite(o.tva) && o.tva >= 0 && o.tva <= 100 ? o.tva : MAIN_OEUVRE_DEFAUT.tva
  return { taux: positif(o?.taux, MAIN_OEUVRE_DEFAUT.taux), heuresJour: positif(o?.heuresJour, MAIN_OEUVRE_DEFAUT.heuresJour), tva, cadences }
}

export type EstimationMO =
  | { etat: 'pro' } // fiche « validation professionnelle » : jamais de poste main-d'œuvre
  | { etat: 'non-estimee' }
  /** min, max : montants TTC (taux horaire HT × heures × (1 + TVA)) ; cadenceEstimee : cadence non lue telle quelle */
  | { etat: 'estimee'; heuresMin: number; heuresMax: number; min: number; max: number; cadenceEstimee: boolean }

const centimes = (x: number) => Math.round(x * 100) / 100

/** Fourchette de main-d'œuvre d'un travail : la cadence haute donne le coût bas, la cadence basse le coût haut. */
export function mainOeuvreTravail(categorie: string, entrees: Entrees, r: ReglagesMainOeuvre): EstimationMO {
  if (fiabiliteDe(categorie).niveau === 'pro') return { etat: 'pro' }
  const def = CADENCES[categorie]
  const fiche = trouverFiche(categorie)
  if (!def || !fiche) return { etat: 'non-estimee' }
  const q = def.quantite({ ...(fiche.defauts() as Entrees), ...entrees })
  const c = r.cadences[categorie] ?? def.defaut
  if (!(q > 0) || !(c.min > 0) || !(c.max >= c.min)) return { etat: 'non-estimee' }
  const heuresMin = (q / c.max) * r.heuresJour
  const heuresMax = (q / c.min) * r.heuresJour
  const ttc = r.taux * (1 + r.tva / 100)
  // une cadence modifiée par l'utilisateur est la sienne : elle n'est plus « estimée » par l'appli
  const cadenceEstimee = !r.cadences[categorie] && !!def.estimee
  return { etat: 'estimee', heuresMin, heuresMax, min: centimes(heuresMin * ttc), max: centimes(heuresMax * ttc), cadenceEstimee }
}

/** Somme TTC sur le chantier ; les travaux non estimés sont comptés à part (jamais ajoutés en silence). */
export function mainOeuvreChantier(c: Chantier, r: ReglagesMainOeuvre): { min: number; max: number; estimes: number; nonEstimes: number; pro: number } {
  let min = 0, max = 0, estimes = 0, nonEstimes = 0, pro = 0
  for (const p of c.pieces)
    for (const t of p.travaux) {
      const e = mainOeuvreTravail(t.categorie, t.entrees, r)
      if (e.etat === 'estimee') {
        min += e.min
        max += e.max
        estimes++
      } else if (e.etat === 'pro') pro++
      else nonEstimes++
    }
  return { min: centimes(min), max: centimes(max), estimes, nonEstimes, pro }
}

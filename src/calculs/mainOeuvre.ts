// Main-d'œuvre INDICATIVE (fonctions pures) : temps estimé et coût si artisan, jamais ajoutés au total sans le choix de l'utilisateur.
// Sources lues le 30/11/2026, détaillées dans sources-formules.ts (« mo-… »). Aucune valeur de mémoire.
import type { Entrees } from './commun'
import type { Chantier } from './chantier'
import { trouverFiche } from './index'
import { fiabiliteDe } from './fiabilite'
import { nb } from './commun'

/** Heures de travail d'une personne par unité de la fiche (m², ml, pièce…), en fourchette */
export interface Temps {
  min: number
  max: number
}

export type Niveau = 'pro' | 'averti' | 'debutant'

/**
 * Niveau de l'exécutant : multiplie le TEMPS estimé, jamais le coût artisan (calculé au temps professionnel).
 * Hypothèses non sourcées, modifiables : aucune étude trouvée. Seul repère lu : info.fr (27/12/2025), clôture de 20 m
 * « une journée » pour 2 professionnels contre « un week-end complet » en autoconstruction, soit environ deux fois plus.
 */
export const NIVEAUX: Record<Niveau, { nom: string; coef: number }> = {
  pro: { nom: 'Professionnel', coef: 1 },
  averti: { nom: 'Bricoleur averti', coef: 1.5 },
  debutant: { nom: 'Débutant', coef: 2 },
}

export interface ReglagesMainOeuvre {
  /** € HT de l'heure (à confirmer) */
  taux: number
  /** Heures de travail par jour */
  heuresJour: number
  /** TVA de la main-d'œuvre, en % */
  tva: number
  /** Niveau de l'exécutant pour le temps estimé */
  niveau: Niveau
  /** Coefficients de temps par niveau (modifiables) */
  coefs: Record<Niveau, number>
  /** Temps modifiés par l'utilisateur, par fiche (heures par unité) */
  temps: Record<string, Temps>
}

/**
 * Taux : 40 € HT/h, à confirmer (Obat 29/06/2026, prix-travaux-m2 2026). Heures par jour : 7, estimé (35 h/semaine,
 * service-public.fr, sur 5 jours). TVA : 10 %, à confirmer (impots.gouv.fr 05/03/2026, service-public F23568 21/02/2026).
 */
export const MAIN_OEUVRE_DEFAUT: ReglagesMainOeuvre = {
  taux: 40,
  heuresJour: 7,
  tva: 10,
  niveau: 'averti',
  coefs: { pro: 1, averti: 1.5, debutant: 2 },
  temps: {},
}

const L = (e: Entrees, id: string) => nb(e[id])
const surface = (e: Entrees) => L(e, 'longueur') * L(e, 'largeur')
const mur = (e: Entrees) => L(e, 'longueur') * L(e, 'hauteur')

/**
 * Temps par fiche, en heures d'une personne par unité. `statut` : « sourcee » (au moins 2 sources concordantes lues),
 * « estimee » (une seule source, ou valeur déduite / convertie : jours × 7 h, équipe de 2, exemple chiffré).
 */
export const TEMPS: Record<string, { unite: string; defaut: Temps; quantite: (e: Entrees) => number; source: string; statut: 'sourcee' | 'estimee' }> = {
  // Habitatpresto 28/10/2026 : faux plafond BA13 d'environ 35 m² en 3 à 4 jours → 0,6 à 0,8 h/m²
  'plafond-placo': { unite: 'm²', defaut: { min: 0.6, max: 0.8 }, quantite: surface, source: 'mo-habitatpresto', statut: 'estimee' },
  // Saint-Gobain 24/04/2025 : carrelage 7 à 8 m²/jour → 0,875 à 1 h/m²
  carrelage: { unite: 'm²', defaut: { min: 0.875, max: 1 }, quantite: (e) => Math.max(0, surface(e) - L(e, 'retire')), source: 'mo-saint-gobain', statut: 'estimee' },
  'carrelage-mural': { unite: 'm²', defaut: { min: 0.875, max: 1 }, quantite: mur, source: 'mo-saint-gobain', statut: 'estimee' },
  // Saint-Gobain : parquet massif 10 m²/jour, contrecollé ou stratifié 30 m²/jour → 0,23 à 0,7 h/m²
  parquet: { unite: 'm²', defaut: { min: 0.23, max: 0.7 }, quantite: surface, source: 'mo-saint-gobain', statut: 'estimee' },
  // Saint-Gobain : 1 jour par pièce de 15 à 20 m² au sol → 0,35 à 0,47 h par m² au sol
  'papier-peint': { unite: 'm² au sol', defaut: { min: 0.35, max: 0.47 }, quantite: surface, source: 'mo-saint-gobain', statut: 'estimee' },
  // Saint-Gobain : 2 à 3 jours par pièce dont 1 jour de séchage → 1 à 2 jours de travail → 7 à 14 h par pièce
  peinture: { unite: 'pièce', defaut: { min: 7, max: 14 }, quantite: () => 1, source: 'mo-saint-gobain', statut: 'estimee' },
  // Quelle Énergie et izi by EDF (24/11/2026) : 2 à 3 h pour 100 m², par une équipe de 2 (Quelle Énergie) → 0,04 à 0,06 h/m²
  'isolation-combles': { unite: 'm²', defaut: { min: 0.04, max: 0.06 }, quantite: (e) => L(e, 'surface'), source: 'mo-combles', statut: 'sourcee' },
  // IUT Strasbourg (Polyvert) : bétonnage d'un dallage de 10 à 15 cm, 0,17 à 0,25 h/m² (bétonnage seul)
  'dalle-beton': { unite: 'm²', defaut: { min: 0.17, max: 0.25 }, quantite: surface, source: 'mo-polyvert', statut: 'estimee' },
  // Polyvert : parpaings 15 et 20 cm, 1,00 (grandes surfaces) à 1,50 h/m² (petites) ; réhabilitation : 1 m²/h à 2 personnes = 2 h/m²
  'mur-parpaings': { unite: 'm²', defaut: { min: 1, max: 2 }, quantite: mur, source: 'mo-polyvert', statut: 'estimee' },
  // Polyvert : briques creuses de 10 à 20 cm, 0,80 à 1,70 h/m²
  'mur-briques': { unite: 'm²', defaut: { min: 0.8, max: 1.7 }, quantite: mur, source: 'mo-polyvert', statut: 'estimee' },
  // Polyvert : chape rapportée de 4 à 6 cm, 0,50 (grande surface) à 1,70 h/m² (petite surface)
  chape: { unite: 'm²', defaut: { min: 0.5, max: 1.7 }, quantite: surface, source: 'mo-polyvert', statut: 'estimee' },
  // Polyvert : enduit intérieur ou extérieur en deux couches, 0,90 à 2,00 h/m²
  'enduit-facade': { unite: 'm²', defaut: { min: 0.9, max: 2 }, quantite: mur, source: 'mo-polyvert', statut: 'estimee' },
  // Habitatpresto 24/06/2026 : terrasse d'environ 18 m², 20 à 30 heures de travail → 1,1 à 1,7 h/m²
  'terrasse-lambourdes': { unite: 'm²', defaut: { min: 1.1, max: 1.7 }, quantite: surface, source: 'mo-habitatpresto', statut: 'estimee' },
  // Habitatpresto 02/04/2026 : 40 h pour 40 m² et 50 h pour 50 m² de dalles sur plots → 1 h/m²
  'terrasse-dalles': { unite: 'm²', defaut: { min: 1, max: 1 }, quantite: surface, source: 'mo-habitatpresto', statut: 'estimee' },
  // abctravaux (20/04/2026) : 10 à 20 m par jour ; info.fr (27/12/2025) : 20 m par jour à 2 → 0,35 à 0,7 h/m
  'cloture-rigide': { unite: 'm', defaut: { min: 0.35, max: 0.7 }, quantite: (e) => L(e, 'longueur'), source: 'mo-cloture', statut: 'estimee' },
  // Saint-Gobain : 100 m², dépose 1 jour + pose 2 jours à 2 personnes → 0,42 h/m² ; abctravaux : 30 à 40 m² en 4 à 5 jours à 2 → jusqu'à 2,33 h/m²
  'toiture-tuiles': { unite: 'm²', defaut: { min: 0.42, max: 2.33 }, quantite: (e) => L(e, 'rampant') * L(e, 'largeur') * Math.max(1, L(e, 'pans')), source: 'mo-toiture', statut: 'estimee' },
  // Saint-Gobain : rénovation encastrée 2 à 3 semaines pour 120 m² ; izi by EDF (14/09/2026) : 10 jours minimum pour 90 m² → 0,58 à 0,88 h/m²
  electricite: { unite: 'm² de pièce', defaut: { min: 0.58, max: 0.88 }, quantite: (e) => L(e, 'surface'), source: 'mo-electricite', statut: 'estimee' },
}

/** Fiches sans temps : aucune source lue ne donne de rendement (raison affichée) */
export const NON_ESTIMEES: Record<string, string> = {
  'cloison-placo': 'aucun rendement de pose lu dans les pages publiques consultées',
  'doublage-colle': 'aucun rendement de pose lu dans les pages publiques consultées',
  'doublage-ossature': 'aucun rendement de pose lu dans les pages publiques consultées',
  'carreaux-platre': 'aucun rendement de pose lu dans les pages publiques consultées',
  'cloison-alveolaire': 'aucun rendement de pose lu dans les pages publiques consultées',
  'isolation-sous-chape': 'aucune durée de pose trouvée',
  'mur-beton-cellulaire': 'seule valeur trouvée pour de grands éléments muraux, pas pour des blocs',
  'melange-beton': 'pas de temps de gâchage à la main trouvé (seulement à la benne ou à la pompe)',
  ragreage: 'seulement des temps de séchage, pas de rendement de pose',
  'enduit-lissage': 'aucune durée de pose trouvée',
  'toile-de-verre': 'aucune durée de pose trouvée',
  'paves-sable': 'pages lues sans rendement (prix au forfait seulement)',
  'saturateur-bois': 'aucune durée d’application trouvée',
  plomberie: 'aucune durée par appareil trouvée',
}

/** Lit des réglages venus du navigateur ou d'un fichier ; valeurs invalides → défaut. Anciennes cadences (unités/jour) converties. */
export function lireReglagesMainOeuvre(o: any): ReglagesMainOeuvre {
  const positif = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : d)
  const heuresJour = positif(o?.heuresJour, MAIN_OEUVRE_DEFAUT.heuresJour)
  const temps: Record<string, Temps> = {}
  // format 5 : cadences en unités par jour, modifiées par l'utilisateur → heures par unité (jamais écrasées)
  for (const [id, c] of Object.entries(o?.cadences ?? {}) as [string, any][])
    if (TEMPS[id] && positif(c?.min, 0) > 0 && positif(c?.max, 0) >= c.min) temps[id] = { min: heuresJour / c.max, max: heuresJour / c.min }
  for (const [id, t] of Object.entries(o?.temps ?? {}) as [string, any][])
    if (TEMPS[id] && positif(t?.min, 0) > 0 && positif(t?.max, 0) >= t.min) temps[id] = { min: t.min, max: t.max }
  const tva = typeof o?.tva === 'number' && Number.isFinite(o.tva) && o.tva >= 0 && o.tva <= 100 ? o.tva : MAIN_OEUVRE_DEFAUT.tva
  const niveau: Niveau = o?.niveau === 'pro' || o?.niveau === 'debutant' || o?.niveau === 'averti' ? o.niveau : MAIN_OEUVRE_DEFAUT.niveau
  const coefs = { ...MAIN_OEUVRE_DEFAUT.coefs }
  for (const n of Object.keys(coefs) as Niveau[]) coefs[n] = positif(o?.coefs?.[n], coefs[n])
  return { taux: positif(o?.taux, MAIN_OEUVRE_DEFAUT.taux), heuresJour, tva, niveau, coefs, temps }
}

export type EstimationMO =
  | { etat: 'non-estimee'; raison: string }
  | {
      etat: 'estimee'
      /** Temps de l'exécutant choisi (niveau appliqué), en heures */
      heuresMin: number
      heuresMax: number
      /** Coût si artisan, TTC (temps professionnel × taux HT × (1 + TVA)) */
      min: number
      max: number
      /** « sourcee », « estimee », ou « modifiee » (temps saisi par l'utilisateur) */
      statut: 'sourcee' | 'estimee' | 'modifiee'
      /** Fiche « validation professionnelle » : ordre de grandeur, jamais un chiffrage ferme */
      pro: boolean
    }

const centimes = (x: number) => Math.round(x * 100) / 100

export function mainOeuvreTravail(categorie: string, entrees: Entrees, r: ReglagesMainOeuvre): EstimationMO {
  const def = TEMPS[categorie]
  const fiche = trouverFiche(categorie)
  if (!def || !fiche) return { etat: 'non-estimee', raison: NON_ESTIMEES[categorie] ?? 'aucune source trouvée' }
  const q = def.quantite({ ...(fiche.defauts() as Entrees), ...entrees })
  const t = r.temps[categorie] ?? def.defaut
  if (!(q > 0)) return { etat: 'non-estimee', raison: 'mesures à remplir' }
  if (!(t.min > 0) || !(t.max >= t.min)) return { etat: 'non-estimee', raison: 'temps invalide' }
  const proMin = q * t.min
  const proMax = q * t.max
  const coef = r.coefs[r.niveau] ?? 1
  const ttc = r.taux * (1 + r.tva / 100)
  return {
    etat: 'estimee',
    heuresMin: proMin * coef,
    heuresMax: proMax * coef,
    min: centimes(proMin * ttc),
    max: centimes(proMax * ttc),
    statut: r.temps[categorie] ? 'modifiee' : def.statut,
    pro: fiabiliteDe(categorie).niveau === 'pro',
  }
}

/** Somme sur le chantier (coût artisan TTC, temps de l'exécutant) ; les travaux non estimés sont comptés à part. */
export function mainOeuvreChantier(
  c: Chantier,
  r: ReglagesMainOeuvre,
): { min: number; max: number; heuresMin: number; heuresMax: number; estimes: number; nonEstimes: number; pro: number } {
  const res = { min: 0, max: 0, heuresMin: 0, heuresMax: 0, estimes: 0, nonEstimes: 0, pro: 0 }
  for (const p of c.pieces)
    for (const t of p.travaux) {
      const e = mainOeuvreTravail(t.categorie, t.entrees, r)
      if (e.etat !== 'estimee') {
        res.nonEstimes++
        continue
      }
      res.min += e.min
      res.max += e.max
      res.heuresMin += e.heuresMin
      res.heuresMax += e.heuresMax
      res.estimes++
      if (e.pro) res.pro++
    }
  return { ...res, min: centimes(res.min), max: centimes(res.max) }
}

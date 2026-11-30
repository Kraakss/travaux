// Main-d'œuvre INDICATIVE d'un PROFESSIONNEL (fonctions pures) : temps estimé et coût si artisan, jamais ajoutés au total
// sans le choix de l'utilisateur. Sources lues pendant les recherches du 30/11/2026, détaillées dans sources-formules.ts (« mo-… »).
import type { Entrees } from './commun'
import type { Chantier } from './chantier'
import { trouverFiche } from './index'
import { fiabiliteDe } from './fiabilite'
import { nb } from './commun'

/** Heures d'une personne de métier par unité de la fiche (m², m, m³, appareil, pièce), en fourchette */
export interface Temps {
  min: number
  max: number
}

/**
 * « sourcee » : au moins 2 sources concordantes ; « estimee » : 1 source, ou valeur convertie (jours × 7 h, équipe ramenée à 1 personne) ;
 * « deduite » : analogie avec une fiche voisine, règle écrite ; « indicative » : ordre de grandeur sans source, justifié.
 */
export type StatutTemps = 'sourcee' | 'estimee' | 'deduite' | 'indicative'

export interface ReglagesMainOeuvre {
  /** € HT de l'heure (à confirmer) */
  taux: number
  /** Heures de travail par jour */
  heuresJour: number
  /** TVA de la main-d'œuvre, en % */
  tva: number
  /** Temps modifiés par l'utilisateur, par fiche (heures par unité) */
  temps: Record<string, Temps>
}

/**
 * Taux : 40 € HT/h, à confirmer (Obat 29/06/2026, prix-travaux-m2 2026). Heures par jour : 7, estimé (35 h/semaine,
 * service-public.fr, sur 5 jours). TVA : 10 %, à confirmer (impots.gouv.fr 05/03/2026, service-public F23568 21/02/2026).
 */
export const MAIN_OEUVRE_DEFAUT: ReglagesMainOeuvre = { taux: 40, heuresJour: 7, tva: 10, temps: {} }

const L = (e: Entrees, id: string) => nb(e[id])
const surface = (e: Entrees) => L(e, 'longueur') * L(e, 'largeur')
const mur = (e: Entrees) => L(e, 'longueur') * L(e, 'hauteur')
/** Murs (ouvertures non déduites) et plafond éventuel d'une pièce rectangulaire */
const mursEtPlafond = (e: Entrees) => 2 * (L(e, 'longueur') + L(e, 'largeur')) * L(e, 'hauteur') + (e.plafond ? surface(e) : 0)
const APPAREILS = ['lavabos', 'wc', 'douches', 'baignoires', 'eviers', 'lavelinge', 'lavevaisselle']

export interface DefTemps {
  unite: string
  defaut: Temps
  quantite: (e: Entrees) => number
  /** Entrée de « Sources des calculs » */
  source: string
  statut: StatutTemps
  /** Une seule valeur lue (min = max), affichée comme telle */
  unique?: boolean
}

/** Temps par fiche (personne de métier). Le détail des sources, des équipes et des règles de passage est dans sources-formules.ts. */
export const TEMPS: Record<string, DefTemps> = {
  // ----- valeurs lues (une source ou conversion) -----
  'plafond-placo': { unite: 'm²', defaut: { min: 0.6, max: 0.8 }, quantite: surface, source: 'mo-habitatpresto', statut: 'estimee' },
  carrelage: { unite: 'm²', defaut: { min: 0.875, max: 1 }, quantite: (e) => Math.max(0, surface(e) - L(e, 'retire')), source: 'mo-saint-gobain', statut: 'estimee' },
  'carrelage-mural': { unite: 'm²', defaut: { min: 0.875, max: 1 }, quantite: mur, source: 'mo-saint-gobain', statut: 'estimee' },
  parquet: { unite: 'm²', defaut: { min: 0.23, max: 0.7 }, quantite: surface, source: 'mo-saint-gobain', statut: 'estimee' },
  'papier-peint': { unite: 'm² au sol', defaut: { min: 0.35, max: 0.47 }, quantite: surface, source: 'mo-saint-gobain', statut: 'estimee' },
  peinture: { unite: 'pièce', defaut: { min: 7, max: 14 }, quantite: () => 1, source: 'mo-saint-gobain', statut: 'estimee' },
  'isolation-combles': { unite: 'm²', defaut: { min: 0.04, max: 0.06 }, quantite: (e) => L(e, 'surface'), source: 'mo-combles', statut: 'sourcee' },
  'dalle-beton': { unite: 'm²', defaut: { min: 0.17, max: 0.25 }, quantite: surface, source: 'mo-polyvert', statut: 'estimee' },
  'mur-parpaings': { unite: 'm²', defaut: { min: 1, max: 2 }, quantite: mur, source: 'mo-polyvert', statut: 'estimee' },
  'mur-briques': { unite: 'm²', defaut: { min: 0.8, max: 1.7 }, quantite: mur, source: 'mo-polyvert', statut: 'estimee' },
  chape: { unite: 'm²', defaut: { min: 0.5, max: 1.7 }, quantite: surface, source: 'mo-polyvert', statut: 'estimee' },
  'enduit-facade': { unite: 'm²', defaut: { min: 0.9, max: 2 }, quantite: mur, source: 'mo-polyvert', statut: 'estimee' },
  'terrasse-lambourdes': { unite: 'm²', defaut: { min: 1.1, max: 1.7 }, quantite: surface, source: 'mo-habitatpresto', statut: 'estimee' },
  // deux exemples de la même source, tous deux à 1 h/m² : valeur unique, affichée comme telle
  'terrasse-dalles': { unite: 'm²', defaut: { min: 1, max: 1 }, quantite: surface, source: 'mo-habitatpresto', statut: 'estimee', unique: true },
  'cloture-rigide': { unite: 'm', defaut: { min: 0.35, max: 0.7 }, quantite: (e) => L(e, 'longueur'), source: 'mo-cloture', statut: 'estimee' },
  'toiture-tuiles': { unite: 'm²', defaut: { min: 0.42, max: 2.33 }, quantite: (e) => L(e, 'rampant') * L(e, 'largeur') * Math.max(1, L(e, 'pans')), source: 'mo-toiture', statut: 'estimee' },
  electricite: { unite: 'm² de pièce', defaut: { min: 0.58, max: 0.88 }, quantite: (e) => L(e, 'surface'), source: 'mo-electricite', statut: 'estimee' },
  ragreage: { unite: 'm²', defaut: { min: 0.07, max: 0.093 }, quantite: surface, source: 'mo-ragreage', statut: 'estimee' },
  // cloison complète 2 faces 1 peau (ossature, plaques, bandes) : deux sources converties (« mo-cloison »)
  'cloison-placo': { unite: 'm² de cloison', defaut: { min: 1, max: 1.6 }, quantite: mur, source: 'mo-cloison', statut: 'estimee' },
  // ----- valeurs déduites par analogie (règle écrite dans « mo-analogies ») -----
  'doublage-ossature': { unite: 'm²', defaut: { min: 0.6, max: 1.2 }, quantite: mur, source: 'mo-analogies', statut: 'deduite' },
  // durées lues pour WC, lavabo, douche, baignoire (« mo-plomberie ») ; évier, lave-linge, lave-vaisselle déduits
  plomberie: { unite: 'appareil', defaut: { min: 1, max: 4 }, quantite: (e) => APPAREILS.reduce((n, id) => n + Math.floor(L(e, id)), 0), source: 'mo-analogies', statut: 'deduite' },
  'cloison-alveolaire': { unite: 'm²', defaut: { min: 0.6, max: 0.8 }, quantite: mur, source: 'mo-analogies', statut: 'deduite' },
  'carreaux-platre': { unite: 'm²', defaut: { min: 0.8, max: 1.5 }, quantite: mur, source: 'mo-analogies', statut: 'deduite' },
  'mur-beton-cellulaire': { unite: 'm²', defaut: { min: 0.6, max: 0.9 }, quantite: mur, source: 'mo-analogies', statut: 'deduite' },
  'isolation-sous-chape': { unite: 'm²', defaut: { min: 0.04, max: 0.08 }, quantite: surface, source: 'mo-analogies', statut: 'deduite' },
  'toile-de-verre': { unite: 'm² de mur (et plafond)', defaut: { min: 0.15, max: 0.18 }, quantite: mursEtPlafond, source: 'mo-analogies', statut: 'deduite' },
  'paves-sable': { unite: 'm²', defaut: { min: 1, max: 1.5 }, quantite: surface, source: 'mo-analogies', statut: 'deduite' },
  // ----- ordres de grandeur sans source (justification dans « mo-indicatives ») -----
  'doublage-colle': { unite: 'm²', defaut: { min: 0.4, max: 0.6 }, quantite: mur, source: 'mo-indicatives', statut: 'indicative' },
  'enduit-lissage': { unite: 'm² par passe', defaut: { min: 0.15, max: 0.3 }, quantite: (e) => mursEtPlafond(e) * Math.max(1, L(e, 'passes')), source: 'mo-indicatives', statut: 'indicative' },
  'saturateur-bois': { unite: 'm² (2 couches)', defaut: { min: 0.1, max: 0.2 }, quantite: surface, source: 'mo-indicatives', statut: 'indicative' },
  'melange-beton': {
    unite: 'm³',
    defaut: { min: 3, max: 5 },
    quantite: (e) => (L(e, 'volume') > 0 ? L(e, 'volume') : L(e, 'surface') * (L(e, 'epaisseur') / 100)),
    source: 'mo-indicatives',
    statut: 'indicative',
  },
}

/** Lit des réglages venus du navigateur ou d'un fichier ; valeurs invalides → défaut. */
export function lireReglagesMainOeuvre(o: any): ReglagesMainOeuvre {
  const positif = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : d)
  const heuresJour = positif(o?.heuresJour, MAIN_OEUVRE_DEFAUT.heuresJour)
  const temps: Record<string, Temps> = {}
  // format 5 : cadences en unités par jour, modifiées par l'utilisateur → heures par unité (jamais écrasées)
  for (const [id, c] of Object.entries(o?.cadences ?? {}) as [string, any][])
    if (TEMPS[id] && positif(c?.min, 0) > 0 && positif(c?.max, 0) >= c.min) temps[id] = { min: heuresJour / c.max, max: heuresJour / c.min }
  for (const [id, t] of Object.entries(o?.temps ?? {}) as [string, any][])
    if (TEMPS[id] && positif(t?.min, 0) > 0 && positif(t?.max, 0) >= t.min) temps[id] = { min: t.min, max: t.max }
  // `niveau` et `coefs` (anciennes sauvegardes format 6) : lus sans erreur, plus utilisés (main-d'œuvre toujours professionnelle)
  const tva = typeof o?.tva === 'number' && Number.isFinite(o.tva) && o.tva >= 0 && o.tva <= 100 ? o.tva : MAIN_OEUVRE_DEFAUT.tva
  return { taux: positif(o?.taux, MAIN_OEUVRE_DEFAUT.taux), heuresJour, tva, temps }
}

export type EstimationMO =
  | { etat: 'non-estimee'; raison: string }
  | {
      etat: 'estimee'
      /** Temps d'un professionnel, en heures */
      heuresMin: number
      heuresMax: number
      /** Coût si artisan, TTC (temps × taux HT × (1 + TVA)) */
      min: number
      max: number
      /** Statut de la valeur, ou « modifiee » (temps saisi par l'utilisateur) */
      statut: StatutTemps | 'modifiee'
      /** Une seule valeur lue (min = max) */
      unique: boolean
      /** Fiche « validation professionnelle » : ordre de grandeur, jamais un chiffrage ferme */
      pro: boolean
    }

const centimes = (x: number) => Math.round(x * 100) / 100

export function mainOeuvreTravail(categorie: string, entrees: Entrees, r: ReglagesMainOeuvre): EstimationMO {
  const def = TEMPS[categorie]
  const fiche = trouverFiche(categorie)
  if (!def || !fiche) return { etat: 'non-estimee', raison: 'fiche inconnue' }
  const q = def.quantite({ ...(fiche.defauts() as Entrees), ...entrees })
  const modifie = r.temps[categorie]
  const t = modifie ?? def.defaut
  if (!(q > 0)) return { etat: 'non-estimee', raison: 'mesures à remplir' }
  if (!(t.min > 0) || !(t.max >= t.min)) return { etat: 'non-estimee', raison: 'temps invalide' }
  const ttc = r.taux * (1 + r.tva / 100)
  return {
    etat: 'estimee',
    heuresMin: q * t.min,
    heuresMax: q * t.max,
    min: centimes(q * t.min * ttc),
    max: centimes(q * t.max * ttc),
    statut: modifie ? 'modifiee' : def.statut,
    unique: !modifie && !!def.unique,
    pro: fiabiliteDe(categorie).niveau === 'pro',
  }
}

/** Somme sur le chantier (temps professionnel, coût artisan TTC) ; les travaux non estimés sont comptés à part. */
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

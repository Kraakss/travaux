import {
  type Fiche, type Resultat, type Pertes, FORMATS_PLAQUE, TYPES_PLAQUE,
  idPlaque, surfacePlaque, nb, div, perteEffective, arrondiSup,
} from './commun'

/** Écart maximal entre deux suspentes le long d'une fourrure (m) */
export const ECART_SUSPENTES = 1.2
/** Bande à joint (ml par m² de plafond) : SNIP fiche n° 18 (2025), plafond sur fourrures, périphérie et 5 % de chutes compris */
export const BANDE_PLAFOND = 1.58
/** Enduit à joint (kg par m² de plafond, une face, plaques de 1200 mm) : SNIP fiche n° 18 (2025), « 350 g/m² par face » en poudre,
 *  « 450 g/m² par face » pour les enduits prêts à l'emploi (en pâte) */
export const ENDUIT_PLAFOND_KG = { poudre: 0.35, pate: 0.45 }

export interface EntreesPlafond {
  longueur: number | null
  largeur: number | null
  format: string
  type: string
  entraxe: string
  enduit: string
  isolant: boolean
  perte: number | null
}

/**
 * Plaques et vis : surface avec marge Sm = S x (1 + perte).
 * Tout le reste : surface réelle S.
 */
export function calculerPlafond(e: EntreesPlafond, pertes: Pertes): Resultat {
  const L = nb(e.longueur), l = nb(e.largeur)
  const perte = perteEffective(e.perte, pertes.placo)
  const entraxe = e.entraxe === '0.6' ? 0.6 : 0.5
  const S = L * l
  const Sm = S * (1 + perte)
  const perimetre = 2 * (L + l)
  // Placo (fiches plafonds sur fourrures F530) : 1,20 m au plus entre deux suspentes le long d'une fourrure
  const suspentes = S / (entraxe * ECART_SUSPENTES)
  // fourrures de 3 m : une éclisse à chaque aboutage sur une ligne plus longue que 3 m
  const eclisses = L > 0 && l > 0 ? arrondiSup(l / entraxe) * Math.max(0, arrondiSup(L / 3) - 1) : 0

  const lignes: Resultat['lignes'] = [
    { materiauId: idPlaque(e.type, e.format), quantite: div(Sm, surfacePlaque(e.format)) },
    { materiauId: 'fourrure-f530', quantite: S / entraxe / 3 },
    { materiauId: 'suspente', quantite: suspentes },
    { materiauId: 'cheville', quantite: suspentes },
    { materiauId: 'eclisse-f530', quantite: eclisses },
    { materiauId: 'rail-rive', quantite: perimetre / 3 },
    { materiauId: 'vis-25', quantite: (Sm * 10) / 1000 },
    { materiauId: 'bande-joint', quantite: (S * BANDE_PLAFOND) / 150 },
    { materiauId: e.enduit === 'pate' ? 'enduit-pate' : 'enduit-poudre', quantite: (S * ENDUIT_PLAFOND_KG[e.enduit === 'pate' ? 'pate' : 'poudre']) / 25 },
  ]
  if (e.isolant) lignes.push({ materiauId: 'isolant-rouleau', quantite: Sm / 9 })

  return {
    lignes: lignes.filter((x) => x.quantite > 0),
    infos: [
      { cle: 'surface', label: 'Surface', valeur: S, unite: 'm²' },
      { cle: 'surfaceMarge', label: 'Surface avec marge', valeur: Sm, unite: 'm²' },
    ],
    avertissements: [],
  }
}

export const fichePlafond: Fiche<EntreesPlafond> = {
  id: 'plafond-placo',
  nom: 'Plafond placo',
  groupe: 'cloisons',
  icone: 'plafond',
  champs: [
    { type: 'nombre', id: 'longueur', label: 'Longueur', unite: 'm' },
    { type: 'nombre', id: 'largeur', label: 'Largeur', unite: 'm' },
    { type: 'choix', id: 'format', label: 'Format des plaques', options: FORMATS_PLAQUE.map((f) => ({ valeur: f.valeur, label: f.label })) },
    { type: 'choix', id: 'type', label: 'Type de plaque', options: TYPES_PLAQUE },
    { type: 'choix', id: 'entraxe', label: 'Entraxe des fourrures', options: [{ valeur: '0.5', label: '0,50 m' }, { valeur: '0.6', label: '0,60 m' }] },
    { type: 'choix', id: 'enduit', label: 'Enduit à joint', options: [{ valeur: 'poudre', label: 'En poudre' }, { valeur: 'pate', label: 'En pâte' }] },
    { type: 'oui_non', id: 'isolant', label: 'Ajouter un isolant' },
  ],
  defauts: () => ({ longueur: null, largeur: null, format: '250', type: 'standard', entraxe: '0.5', enduit: 'poudre', isolant: false, perte: null }),
  perteDefaut: (_e, p) => p.placo,
  calculer: calculerPlafond,
  materiaux: [
    ...['standard', 'hydro', 'feu'].flatMap((t) => ['250', '240', '300'].map((f) => idPlaque(t, f))),
    'fourrure-f530', 'suspente', 'cheville', 'eclisse-f530', 'rail-rive', 'vis-25', 'bande-joint', 'enduit-poudre', 'enduit-pate', 'isolant-rouleau',
  ],
}

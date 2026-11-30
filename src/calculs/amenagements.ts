// Aménagements extérieurs ajoutés le 30/11/2026 : clôture en panneaux rigides, pavés sur lit de sable, saturateur bois.
// Sources dans sources-formules.ts.
import { type Fiche, type Resultat, type Pertes, nb, div, arrondiSup, perteEffective } from './commun'

// ---------- Clôture en panneaux rigides ----------

/** Notice clotures-grillages.com « Grillage rigide avec poteau rond » : panneau de 2,02 m, trous d'environ 30 cm de diamètre */
export const LARGEUR_PANNEAU = 2.02
export const DIAMETRE_TROU_CM = 30
/** Même notice : 2 colliers par poteau de 1,03 à 1,23 m de haut, 3 de 1,53 à 1,73 m, 4 à 1,93 m */
export const COLLIERS: Record<string, number> = { '1.03': 2, '1.23': 2, '1.53': 3, '1.73': 3, '1.93': 4 }

export interface EntreesCloture {
  longueur: number | null
  angles: number | null
  hauteur: string
  largeurPanneau: number | null
  profondeur: number | null
}

export function calculerCloture(e: EntreesCloture): Resultat {
  const L = nb(e.longueur)
  const w = nb(e.largeurPanneau)
  const panneaux = L > 0 && w > 0 ? arrondiSup(L / w) : 0
  // un poteau entre chaque panneau, plus le départ et un par angle (notice : poteaux de début, d'angle et de fin)
  const poteaux = panneaux > 0 ? panneaux + 1 + Math.round(nb(e.angles)) : 0
  const r = DIAMETRE_TROU_CM / 200
  const beton = poteaux * Math.PI * r * r * (nb(e.profondeur) / 100)
  return {
    lignes: [
      { materiauId: 'panneau-rigide', quantite: panneaux },
      { materiauId: 'poteau-cloture', quantite: poteaux },
      { materiauId: 'collier-cloture', quantite: poteaux * (COLLIERS[e.hauteur] ?? 3) },
      // béton de scellement dosé comme un béton courant (350 kg de ciment, 0,4 m³ de sable, 0,8 m³ de gravillons par m³)
      { materiauId: 'ciment', quantite: (beton * 350) / 35 },
      { materiauId: 'sable', quantite: beton * 0.4 },
      { materiauId: 'gravillons', quantite: beton * 0.8 },
    ].filter((x) => x.quantite > 0),
    infos: [
      { cle: 'panneaux', label: 'Panneaux', valeur: panneaux },
      { cle: 'poteaux', label: 'Poteaux', valeur: poteaux },
      { cle: 'beton', label: 'Béton de scellement', valeur: beton, unite: 'm³' },
    ],
    avertissements: [],
    notes: ['Profondeur des trous selon la hauteur des poteaux : suivez la notice du modèle choisi.'],
  }
}

export const ficheCloture: Fiche<EntreesCloture> = {
  id: 'cloture-rigide',
  nom: 'Clôture en panneaux rigides',
  groupe: 'exterieur',
  icone: 'defaut',
  champs: [
    { type: 'nombre', id: 'longueur', label: 'Longueur à clôturer', unite: 'm' },
    { type: 'nombre', id: 'angles', label: 'Nombre d’angles', unite: '', entier: true },
    {
      type: 'choix', id: 'hauteur', label: 'Hauteur des panneaux',
      options: ['1.03', '1.23', '1.53', '1.73', '1.93'].map((v) => ({ valeur: v, label: `${v.replace('.', ',')} m` })),
    },
    { type: 'nombre', id: 'largeurPanneau', label: 'Largeur d’un panneau', unite: 'm' },
    { type: 'nombre', id: 'profondeur', label: 'Profondeur des trous', unite: 'cm', aide: 'Donnée par la notice selon la hauteur du poteau.' },
  ],
  defauts: () => ({ longueur: null, angles: 0, hauteur: '1.53', largeurPanneau: LARGEUR_PANNEAU, profondeur: 40 }),
  calculer: calculerCloture,
  materiaux: ['panneau-rigide', 'poteau-cloture', 'collier-cloture', 'ciment', 'sable', 'gravillons'],
}

// ---------- Pavés sur lit de sable ----------

/** CERIB, guide de pose des pavés, dalles et bordures (août 2010) : lit de pose de 3 cm ± 1 cm après mise en place */
export const LIT_DE_POSE_CM = 3

export interface EntreesPaves {
  longueur: number | null
  largeur: number | null
  lit: number | null
  perte: number | null
}

export function calculerPaves(e: EntreesPaves, pertes: Pertes): Resultat {
  const S = nb(e.longueur) * nb(e.largeur)
  const paves = S * (1 + perteEffective(e.perte, pertes.maconnerie))
  const sable = S * (nb(e.lit) / 100)
  return {
    lignes: [
      { materiauId: 'paves-beton', quantite: paves },
      { materiauId: 'sable', quantite: sable },
    ].filter((x) => x.quantite > 0),
    infos: [
      { cle: 'surface', label: 'Surface', valeur: S, unite: 'm²' },
      { cle: 'sable', label: 'Sable du lit de pose', valeur: sable, unite: 'm³' },
    ],
    avertissements: nb(e.lit) > 0 && (nb(e.lit) < 2 || nb(e.lit) > 4) ? ['Lit de pose conseillé : 3 cm ± 1 cm après mise en place des pavés (CERIB).'] : [],
    notes: ['Non comptés : couche de fondation, géotextile, bordures et sable des joints (2 à 4 mm de large).'],
  }
}

export const fichePaves: Fiche<EntreesPaves> = {
  id: 'paves-sable',
  nom: 'Pavés sur lit de sable',
  groupe: 'exterieur',
  icone: 'terrasse-dalles',
  champs: [
    { type: 'nombre', id: 'longueur', label: 'Longueur', unite: 'm' },
    { type: 'nombre', id: 'largeur', label: 'Largeur', unite: 'm' },
    { type: 'nombre', id: 'lit', label: 'Épaisseur du lit de sable', unite: 'cm' },
  ],
  defauts: () => ({ longueur: null, largeur: null, lit: LIT_DE_POSE_CM, perte: null }),
  perteDefaut: (_e, p) => p.maconnerie,
  calculer: calculerPaves,
  materiaux: ['paves-beton', 'sable'],
}

// ---------- Saturateur bois ----------

/** Tollens, fiche « Saturateur soin du bois » (mise à jour septembre 2023) : environ 14 m²/L/couche, 2 couches */
export const RENDEMENT_SATURATEUR = 14
export const POT_SATURATEUR_L = 0.75

export interface EntreesSaturateur {
  longueur: number | null
  largeur: number | null
  couches: number | null
  rendement: number | null
  perte: number | null
}

export function calculerSaturateur(e: EntreesSaturateur, pertes: Pertes): Resultat {
  const S = nb(e.longueur) * nb(e.largeur)
  const litres = div(S * nb(e.couches) * (1 + perteEffective(e.perte, pertes.peinture)), nb(e.rendement))
  return {
    lignes: litres > 0 ? [{ materiauId: 'saturateur-075l', quantite: litres / POT_SATURATEUR_L }] : [],
    infos: [
      { cle: 'surface', label: 'Surface', valeur: S, unite: 'm²' },
      { cle: 'litres', label: 'Saturateur', valeur: litres, unite: 'L' },
    ],
    avertissements: nb(e.rendement) <= 0 ? ['Indiquez le rendement (écrit sur le pot).'] : [],
    notes: ['Bois brut ou très sec : il boit davantage, le rendement réel peut être plus faible.'],
  }
}

export const ficheSaturateur: Fiche<EntreesSaturateur> = {
  id: 'saturateur-bois',
  nom: 'Saturateur bois (terrasse)',
  groupe: 'exterieur',
  icone: 'terrasse-lames',
  champs: [
    { type: 'nombre', id: 'longueur', label: 'Longueur', unite: 'm' },
    { type: 'nombre', id: 'largeur', label: 'Largeur', unite: 'm' },
    { type: 'nombre', id: 'couches', label: 'Nombre de couches', unite: '', entier: true },
    { type: 'nombre', id: 'rendement', label: 'Rendement', unite: 'm²/L/couche' },
  ],
  defauts: () => ({ longueur: null, largeur: null, couches: 2, rendement: RENDEMENT_SATURATEUR, perte: null }),
  perteDefaut: (_e, p) => p.peinture,
  calculer: calculerSaturateur,
  materiaux: ['saturateur-075l'],
}

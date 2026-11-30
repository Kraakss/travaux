// Finitions murales ajoutées le 30/11/2026 : enduit de lissage et toile de verre (sources dans sources-formules.ts).
import { type ChampDef, type Fiche, type Resultat, type Pertes, type Ouvertures, OUVERTURES_DEFAUT, nb, div, perteEffective, surfaceOuvertures } from './commun'

interface Murs {
  longueur: number | null
  largeur: number | null
  hauteur: number | null
  ouvertures: Ouvertures
  plafond: boolean
}

/** Surface des murs (ouvertures déduites) et du plafond d'une pièce rectangulaire */
function surfaces(e: Murs): { murs: number; plafond: number } {
  const L = nb(e.longueur), l = nb(e.largeur), H = nb(e.hauteur)
  return { murs: Math.max(0, 2 * (L + l) * H - surfaceOuvertures(e.ouvertures)), plafond: e.plafond ? L * l : 0 }
}

const CHAMPS_MURS: ChampDef[] = [
  { type: 'nombre', id: 'longueur', label: 'Longueur de la pièce', unite: 'm' },
  { type: 'nombre', id: 'largeur', label: 'Largeur de la pièce', unite: 'm' },
  { type: 'nombre', id: 'hauteur', label: 'Hauteur sous plafond', unite: 'm' },
  { type: 'ouvertures', id: 'ouvertures', label: 'Ouvertures (portes, fenêtres)' },
  { type: 'oui_non', id: 'plafond', label: 'Aussi le plafond' },
]

// ---------- Enduit de lissage ----------

/** Bostik, fiche « Enduit de lissage pâte » (édition du 07/08/2024) : lissage de 2 mm, 5 kg = 20 m² environ */
export const LISSAGE_KG_M2 = 0.25
export const SEAU_LISSAGE_KG = 5

export interface EntreesLissage extends Murs {
  passes: number | null
  consommation: number | null
  perte: number | null
}

export function calculerLissage(e: EntreesLissage, pertes: Pertes): Resultat {
  const { murs, plafond } = surfaces(e)
  const S = murs + plafond
  const kg = S * nb(e.passes) * nb(e.consommation) * (1 + perteEffective(e.perte, pertes.peinture))
  return {
    lignes: kg > 0 ? [{ materiauId: 'enduit-lissage-5kg', quantite: div(kg, SEAU_LISSAGE_KG) }] : [],
    infos: [
      { cle: 'surface', label: 'Surface à lisser', valeur: S, unite: 'm²' },
      { cle: 'kg', label: 'Enduit (avec marge)', valeur: kg, unite: 'kg' },
    ],
    avertissements: [],
    notes: ['Lissage de 2 mm environ par passe ; un mur très abîmé demande un enduit de rebouchage avant.'],
  }
}

export const ficheLissage: Fiche<EntreesLissage> = {
  id: 'enduit-lissage',
  nom: 'Enduit de lissage',
  groupe: 'sols',
  icone: 'peinture',
  champs: [
    ...CHAMPS_MURS,
    { type: 'titre', id: 'options', label: 'Options' },
    { type: 'nombre', id: 'passes', label: 'Nombre de passes', unite: '', entier: true },
    { type: 'nombre', id: 'consommation', label: 'Consommation par passe', unite: 'kg/m²', aide: 'Écrite sur le seau ou sa fiche technique.' },
  ],
  defauts: () => ({ longueur: null, largeur: null, hauteur: 2.5, ouvertures: { ...OUVERTURES_DEFAUT }, plafond: false, passes: 1, consommation: LISSAGE_KG_M2, perte: null }),
  perteDefaut: (_e, p) => p.peinture,
  calculer: calculerLissage,
  materiaux: ['enduit-lissage-5kg'],
}

// ---------- Toile de verre ----------

/** Rouleau de toile de verre : 49,90 € soit 2,00 €/m² sur la fiche Brico Dépôt (30/11/2026), donc environ 25 m² */
export const ROULEAU_TOILE_M2 = 25
/** Bostik, fiche « Colle Fibre de verre » : ± 200 g/m² */
export const COLLE_TOILE_KG_M2 = 0.2
export const SEAU_COLLE_TOILE_KG = 5

export interface EntreesToile extends Murs {
  surfaceRouleau: number | null
  colle: number | null
  perte: number | null
}

export function calculerToile(e: EntreesToile, pertes: Pertes): Resultat {
  const { murs, plafond } = surfaces(e)
  const S = (murs + plafond) * (1 + perteEffective(e.perte, pertes.peinture))
  const colleKg = S * nb(e.colle)
  return {
    lignes: [
      { materiauId: 'toile-verre-25', quantite: div(S, nb(e.surfaceRouleau)) },
      { materiauId: 'colle-toile-verre-5kg', quantite: div(colleKg, SEAU_COLLE_TOILE_KG) },
    ].filter((x) => x.quantite > 0),
    infos: [
      { cle: 'surface', label: 'Surface à couvrir (avec marge)', valeur: S, unite: 'm²' },
      { cle: 'colleKg', label: 'Colle', valeur: colleKg, unite: 'kg' },
    ],
    avertissements: nb(e.surfaceRouleau) <= 0 ? ['Indiquez la surface d’un rouleau (écrite sur l’étiquette).'] : [],
    notes: ['La peinture de finition se calcule avec la fiche Peinture.'],
  }
}

export const ficheToile: Fiche<EntreesToile> = {
  id: 'toile-de-verre',
  nom: 'Toile de verre',
  groupe: 'sols',
  icone: 'papier-peint',
  champs: [
    ...CHAMPS_MURS,
    { type: 'titre', id: 'options', label: 'Options' },
    { type: 'nombre', id: 'surfaceRouleau', label: 'Surface d’un rouleau', unite: 'm²', aide: 'Écrite sur l’étiquette (souvent 25 ou 50 m²).' },
    { type: 'nombre', id: 'colle', label: 'Consommation de colle', unite: 'kg/m²' },
  ],
  defauts: () => ({ longueur: null, largeur: null, hauteur: 2.5, ouvertures: { ...OUVERTURES_DEFAUT }, plafond: false, surfaceRouleau: ROULEAU_TOILE_M2, colle: COLLE_TOILE_KG_M2, perte: null }),
  perteDefaut: (_e, p) => p.peinture,
  calculer: calculerToile,
  materiaux: ['toile-verre-25', 'colle-toile-verre-5kg'],
}

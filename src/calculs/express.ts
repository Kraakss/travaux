// Estimation rapide (accueil) : un travail calculé à partir des mesures d'une pièce rectangulaire, sans créer de chantier.
// Aucune logique de calcul ici : la pièce remplit les champs liés de la fiche (`valeursPiece`), le calculateur fait le reste.
import type { Entrees, Fiche } from './commun'
import { trouverFiche } from './index'
import { DIMENSIONS_VIDES, LIENS_FICHES, valeursPiece, type Dimensions } from './piece'

/**
 * Fiches proposées : liées aux mesures de la pièce, calculables sans autre saisie avec leurs valeurs par défaut, niveau « calcul
 * courant ». Exclues : cloisons et murs neufs (leur longueur n'est pas celle de la pièce), carrelage mural (hauteur de faïence à
 * saisir), toile de verre (format de rouleau à saisir), dalle et isolant sous chape (« estimation » : l'épaisseur décide de tout),
 * électricité (validation professionnelle), fiches d'extérieur et de toiture (sans mesures de pièce).
 */
export const FICHES_EXPRESS = [
  'peinture',
  'carrelage',
  'parquet',
  'papier-peint',
  'enduit-lissage',
  'plafond-placo',
  'doublage-colle',
  'doublage-ossature',
  'isolation-combles',
  'ragreage',
  'chape',
] as const

export interface MesuresExpress {
  longueur: number | null
  largeur: number | null
  hauteur: number | null
}

/** La fiche a-t-elle besoin de la hauteur sous plafond ? */
export const besoinHauteur = (ficheId: string) => Object.values(LIENS_FICHES[ficheId] ?? {}).includes('hauteur')

const positif = (x: number | null) => typeof x === 'number' && Number.isFinite(x) && x > 0

/** Mesures suffisantes pour ce travail */
export const mesuresCompletes = (ficheId: string, m: MesuresExpress) =>
  positif(m.longueur) && positif(m.largeur) && (!besoinHauteur(ficheId) || positif(m.hauteur))

/** Fiche, pièce et saisie du travail, comme si la pièce avait été créée avec ces mesures */
export function estimationExpress(ficheId: string, m: MesuresExpress, nomPiece = 'Pièce'): { fiche: Fiche; dims: Dimensions; entrees: Entrees; liens: string[] } | null {
  const fiche = trouverFiche(ficheId)
  if (!fiche || !(FICHES_EXPRESS as readonly string[]).includes(ficheId) || !mesuresCompletes(ficheId, m)) return null
  const dims: Dimensions = { ...DIMENSIONS_VIDES, longueur: m.longueur, largeur: m.largeur, hauteur: positif(m.hauteur) ? m.hauteur : null }
  const valeurs = valeursPiece(ficheId, dims, nomPiece)
  return { fiche, dims, entrees: { ...(fiche.defauts() as Entrees), ...valeurs }, liens: Object.keys(valeurs) }
}

// Brouillon de la saisie d'un travail : gardé à chaque modification, proposé après une interruption.
import type { Entrees } from './commun'

export const CLE_BROUILLON = 'travaux:brouillon'

export interface Brouillon {
  /** Travail concerné (voir cleBrouillon) */
  cle: string
  entrees: Entrees
  liens: string[]
  /** Date ISO de la dernière modification */
  le: string
}

/** Un seul brouillon à la fois : celui du travail en cours de saisie (existant ou nouveau). */
export const cleBrouillon = (cid: string, pid: string, tid: string | undefined, fiche: string) =>
  tid ? `${cid}/${pid}/travail/${tid}` : `${cid}/${pid}/nouveau/${fiche}`

export function lireBrouillon(texte: string | null): Brouillon | null {
  if (!texte) return null
  try {
    const b = JSON.parse(texte)
    return b && typeof b.cle === 'string' && b.entrees && typeof b.entrees === 'object' && Array.isArray(b.liens) && typeof b.le === 'string' ? b : null
  } catch {
    return null
  }
}

/** Brouillon à proposer : même travail, et différent de ce qui s'affiche déjà. */
export function brouillonAProposer(b: Brouillon | null, cle: string, actuelles: Entrees): Brouillon | null {
  return b && b.cle === cle && JSON.stringify(b.entrees) !== JSON.stringify(actuelles) ? b : null
}

/** Pas de mise à jour de l'appli (rechargement) pendant la saisie d'un travail. */
export const saisieEnCours = (chemin: string) => /\/(nouveau|travail)\//.test(chemin)

// Un même travail sur plusieurs pièces : réglages communs, mesures prises dans chaque pièce (fonctions pures).
import type { Entrees, Fiche } from './commun'
import type { Piece } from './chantier'
import { LIENS_FICHES, valeursPiece } from './piece'

/** Champs remplis par la pièce pour cette fiche (ils ne font pas partie des réglages communs) */
export const champsDeLaPiece = (ficheId: string) => Object.keys(LIENS_FICHES[ficheId] ?? {})

/** Mesures obligatoires (sans valeur par défaut) encore vides, par libellé */
export function mesuresManquantes(fiche: Fiche, entrees: Entrees): string[] {
  const defauts = fiche.defauts() as Entrees
  return fiche.champs
    .filter((c) => c.type === 'nombre' && !c.facultatif && c.id !== 'perte' && defauts[c.id] === null && (!c.visible || c.visible(entrees)))
    .filter((c) => entrees[c.id] === null || entrees[c.id] === undefined)
    .map((c) => c.label)
}

/**
 * Un travail indépendant par pièce (copie, sans lien) : valeurs par défaut, puis réglages communs, puis mesures de la pièce.
 * Une pièce à qui il manque une mesure obligatoire est signalée, sans bloquer les autres.
 */
export function travauxPourPieces(
  fiche: Fiche,
  reglages: Entrees,
  pieces: Piece[],
): { prets: { piece: Piece; entrees: Entrees }[]; incomplets: { piece: Piece; manquants: string[] }[] } {
  const parPiece = new Set(champsDeLaPiece(fiche.id))
  const communs = Object.fromEntries(Object.entries(reglages).filter(([id]) => !parPiece.has(id)))
  const prets: { piece: Piece; entrees: Entrees }[] = []
  const incomplets: { piece: Piece; manquants: string[] }[] = []
  for (const piece of pieces) {
    const entrees = { ...(fiche.defauts() as Entrees), ...communs, ...valeursPiece(fiche.id, piece.dims, piece.nom) }
    const manquants = mesuresManquantes(fiche, entrees)
    if (manquants.length) incomplets.push({ piece, manquants })
    else prets.push({ piece, entrees })
  }
  return { prets, incomplets }
}

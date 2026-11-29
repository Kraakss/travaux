// Photos : règles pures (taille réduite, lecture d'une sauvegarde), testées. Stockage : src/ui/photosStockage.ts.

/** Photo telle qu'écrite dans un fichier de sauvegarde (image JPEG en base64) */
export interface PhotoSauvegardee {
  id: string
  cid: string
  pid: string
  tid?: string
  date: string
  data: string
}

export const COTE_MAX = 1280
export const QUALITE_JPEG = 0.7

/** Taille réduite pour que le plus grand côté fasse au plus `max` px (jamais agrandie) */
export function dimensionsReduites(largeur: number, hauteur: number, max = COTE_MAX): { largeur: number; hauteur: number } {
  const k = Math.min(1, max / Math.max(largeur, hauteur, 1))
  return { largeur: Math.max(1, Math.round(largeur * k)), hauteur: Math.max(1, Math.round(hauteur * k)) }
}

/** Taille en octets d'un fichier une fois écrit en base64 (+33 %) */
export const tailleBase64 = (octets: number) => Math.ceil(octets / 3) * 4

const MAX_DATA = 15_000_000 // une photo compressée fait ~200 Ko : au-delà, le fichier est suspect
const texte = (x: unknown): x is string => typeof x === 'string' && x.length > 0

/** Photos d'un fichier de sauvegarde : seules les entrées complètes et en base64 valide sont gardées. */
export function lirePhotosSauvegarde(liste: unknown): PhotoSauvegardee[] {
  if (!Array.isArray(liste)) return []
  return liste.filter(
    (p): p is PhotoSauvegardee =>
      !!p && typeof p === 'object' && texte(p.id) && texte(p.cid) && texte(p.pid) && texte(p.date) &&
      (p.tid === undefined || texte(p.tid)) && texte(p.data) && p.data.length < MAX_DATA && /^[A-Za-z0-9+/]+={0,2}$/.test(p.data),
  )
}

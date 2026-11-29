// Dimensions d'une pièce et pré-remplissage des fiches (fonctions pures, testées).
// Les calculateurs ne changent pas : on remplit seulement leurs champs d'entrée.
import { OUVERTURES_DEFAUT, surfaceOuvertures, type Entrees, type Ouvertures, type Valeur } from './commun'
import { normaliser } from './format'

export interface Dimensions {
  longueur: number | null
  largeur: number | null
  hauteur: number | null
  portes: number
  surfPorte: number
  fenetres: number
  surfFenetre: number
  /** Pièce en L, etc. : surface au sol et périmètre saisis à la main */
  formeLibre: boolean
  surfaceSol: number | null
  perimetre: number | null
}

export const DIMENSIONS_VIDES: Dimensions = {
  longueur: null,
  largeur: null,
  hauteur: null,
  portes: 0,
  surfPorte: OUVERTURES_DEFAUT.surfPorte,
  fenetres: 0,
  surfFenetre: OUVERTURES_DEFAUT.surfFenetre,
  formeLibre: false,
  surfaceSol: null,
  perimetre: null,
}

export interface Derivees {
  surfaceSol: number | null
  perimetre: number | null
  surfaceMurs: number | null
  surfacePlafond: number | null
  /** Rectangle de même surface et même périmètre (forme libre) : sert aux fiches « longueur × largeur » */
  longueur: number | null
  largeur: number | null
  hauteur: number | null
  ouvertures: Ouvertures
}

const pos = (x: number | null | undefined) => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : null)
const r2 = (x: number) => Math.round(x * 1000) / 1000

export function deriverPiece(d: Dimensions): Derivees {
  const ouvertures: Ouvertures = {
    ...OUVERTURES_DEFAUT,
    portes: d.portes || 0,
    surfPorte: d.surfPorte,
    fenetres: d.fenetres || 0,
    surfFenetre: d.surfFenetre,
  }
  let L = pos(d.longueur)
  let l = pos(d.largeur)
  let S = L && l ? L * l : null
  let P = L && l ? 2 * (L + l) : null
  if (d.formeLibre) {
    S = pos(d.surfaceSol)
    P = pos(d.perimetre)
    // L + l = P/2 et L × l = S ; sans solution (périmètre trop court), on garde la surface (carré)
    if (S && P) {
      const delta = (P / 2) ** 2 - 4 * S
      const rac = Math.sqrt(Math.max(0, delta))
      L = delta >= 0 ? r2((P / 2 + rac) / 2) : r2(Math.sqrt(S))
      l = delta >= 0 ? r2((P / 2 - rac) / 2) : r2(Math.sqrt(S))
    } else L = l = S ? r2(Math.sqrt(S)) : null
  }
  const H = pos(d.hauteur)
  const murs = P && H ? r2(Math.max(0, P * H - surfaceOuvertures(ouvertures))) : null
  return { surfaceSol: S && r2(S), perimetre: P && r2(P), surfaceMurs: murs, surfacePlafond: S && r2(S), longueur: L, largeur: l, hauteur: H, ouvertures }
}

type Cle = 'longueur' | 'largeur' | 'hauteur' | 'perimetre' | 'surfaceSol' | 'surfacePlafond' | 'ouvertures' | 'portes' | 'typePiece'

/**
 * Champs de chaque fiche remplis par la pièce. Les fiches absentes (toiture, façade, terrasse,
 * plomberie, mélange de béton) n'ont pas de lien. Cloisons et murs neufs : seule la hauteur est liée
 * (leur longueur n'est pas celle de la pièce).
 */
export const LIENS_FICHES: Record<string, Record<string, Cle>> = {
  'plafond-placo': { longueur: 'longueur', largeur: 'largeur' },
  'cloison-placo': { hauteur: 'hauteur' },
  'doublage-colle': { longueur: 'perimetre', hauteur: 'hauteur', ouvertures: 'ouvertures' },
  'doublage-ossature': { longueur: 'perimetre', hauteur: 'hauteur', ouvertures: 'ouvertures' },
  'carreaux-platre': { hauteur: 'hauteur' },
  'cloison-alveolaire': { hauteur: 'hauteur' },
  'isolation-combles': { surface: 'surfacePlafond' },
  'isolation-sous-chape': { longueur: 'longueur', largeur: 'largeur' },
  'dalle-beton': { longueur: 'longueur', largeur: 'largeur' },
  'mur-parpaings': { hauteur: 'hauteur' },
  'mur-briques': { hauteur: 'hauteur' },
  'mur-beton-cellulaire': { hauteur: 'hauteur' },
  chape: { longueur: 'longueur', largeur: 'largeur' },
  carrelage: { longueur: 'longueur', largeur: 'largeur', ouvertures: 'ouvertures' },
  'carrelage-mural': { longueur: 'perimetre', ouvertures: 'ouvertures' },
  parquet: { longueur: 'longueur', largeur: 'largeur', ouvertures: 'ouvertures' },
  ragreage: { longueur: 'longueur', largeur: 'largeur' },
  peinture: { longueur: 'longueur', largeur: 'largeur', hauteur: 'hauteur', ouvertures: 'ouvertures' },
  'papier-peint': { longueur: 'longueur', largeur: 'largeur', hauteur: 'hauteur', portes: 'portes' },
  electricite: { piece: 'typePiece', surface: 'surfaceSol' },
}

/** Type de pièce (fiche électricité) deviné d'après le nom ; null si le nom ne dit rien. */
export function typeDePiece(nom: string): string | null {
  const n = normaliser(nom)
  if (/salle de bain|salle d.eau|sdb|douche/.test(n)) return 'sdb'
  if (/\bwc\b|toilette/.test(n)) return 'wc'
  if (/cuisine/.test(n)) return 'cuisine'
  if (/chambre/.test(n)) return 'chambre'
  if (/salon|sejour|salle a manger/.test(n)) return 'sejour'
  return null
}

/** Valeurs que la pièce donne aux champs liés d'une fiche (seulement celles qui sont connues). */
export function valeursPiece(ficheId: string, d: Dimensions | undefined, nomPiece: string): Entrees {
  const liens = LIENS_FICHES[ficheId]
  if (!liens || !d) return {}
  d = { ...DIMENSIONS_VIDES, ...d } // pièce venue d'un fichier incomplet
  const der = deriverPiece(d)
  const source: Record<Cle, Valeur> = { ...der, portes: d.portes || 0, typePiece: typeDePiece(nomPiece) }
  const res: Entrees = {}
  for (const [champ, cle] of Object.entries(liens)) {
    const v = source[cle]
    // les ouvertures ne comptent que si la pièce a au moins une porte ou une fenêtre
    if (cle === 'ouvertures' ? d.portes > 0 || d.fenetres > 0 : v !== null) res[champ] = v
  }
  return res
}

/** Applique la pièce aux seuls champs encore liés. */
export function appliquerLiens(entrees: Entrees, liens: string[] | undefined, valeurs: Entrees): Entrees {
  const res = { ...entrees }
  for (const id of liens ?? []) if (id in valeurs) res[id] = valeurs[id]
  return res
}

/** Un champ lié modifié à la main devient libre. */
export function majLiens(liens: string[], avant: Entrees, apres: Entrees): string[] {
  return liens.filter((id) => JSON.stringify(avant[id]) === JSON.stringify(apres[id]))
}

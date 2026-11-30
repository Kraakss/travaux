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
  /** Forme dessinée (absente = rectangle, comme avant) ; `formeLibre` reste prioritaire */
  forme?: Forme
}

// ---------- Formes dessinées ----------

export type TypeForme = 'L' | 'U' | 'T'
export interface Mur {
  longueur: number | null
  /** Virage à la fin du mur, en tournant le dos à la pièce à gauche : G = gauche, D = droite (90°) */
  virage: 'G' | 'D'
}
export interface Forme {
  type: 'rectangle' | TypeForme | 'murs'
  /** Cotes A, B, C, D de chaque forme prête (gardées si on change de forme) */
  cotes?: Partial<Record<TypeForme, (number | null)[]>>
  murs?: Mur[]
}
export type Mode = 'rectangle' | TypeForme | 'murs' | 'libre'
export type Point = [number, number]

/** Cotes demandées pour chaque forme prête, dans l'ordre A, B, C, D */
export const COTES_FORMES: Record<TypeForme, string[]> = {
  L: ['Longueur totale', 'Largeur totale', 'Longueur du haut', 'Largeur du bas'],
  U: ['Longueur totale', 'Largeur totale', 'Largeur d’un bras', 'Profondeur du creux'],
  T: ['Longueur du haut', 'Longueur du pied', 'Largeur du pied', 'Largeur du haut'],
}
/** Valeurs d'exemple : servent seulement à dessiner le schéma tant que les cotes manquent */
export const EXEMPLES_FORMES: Record<TypeForme, number[]> = { L: [5, 4, 2.5, 2], U: [6, 4, 1.5, 2], T: [6, 2.5, 2, 2] }
export const LETTRES = ['A', 'B', 'C', 'D']

export function modeForme(d: Partial<Dimensions>): Mode {
  if (d.formeLibre) return 'libre'
  return d.forme?.type ?? 'rectangle'
}

/**
 * Contour d'une forme prête (sens inverse des aiguilles d'une montre, en mètres).
 * `lettres[i]` = lettre de la cote portée par le côté i (côté i = du point i au point i+1).
 */
export function polygoneForme(type: TypeForme, c: number[]): { points: Point[]; lettres: (string | undefined)[] } | { erreur: string } {
  const [a, b, cc, d] = c
  if (![a, b, cc, d].every((x) => x > 0)) return { erreur: 'Saisissez les 4 cotes A, B, C et D.' }
  if (type === 'L') {
    if (cc >= a) return { erreur: 'C doit être plus petit que A.' }
    if (d >= b) return { erreur: 'D doit être plus petit que B.' }
    return { points: [[0, 0], [a, 0], [a, d], [cc, d], [cc, b], [0, b]], lettres: ['A', 'D', undefined, undefined, 'C', 'B'] }
  }
  if (type === 'U') {
    if (2 * cc >= a) return { erreur: 'Les deux bras (2 × C) doivent être plus petits que A.' }
    if (d >= b) return { erreur: 'D doit être plus petit que B.' }
    return {
      points: [[0, 0], [a, 0], [a, b], [a - cc, b], [a - cc, b - d], [cc, b - d], [cc, b], [0, b]],
      lettres: ['A', 'B', 'C', 'D', undefined, undefined, undefined, undefined],
    }
  }
  if (cc >= a) return { erreur: 'C doit être plus petit que A.' }
  const s = (a - cc) / 2
  return {
    points: [[s, 0], [s + cc, 0], [s + cc, b], [a, b], [a, b + d], [0, b + d], [0, b], [s, b]],
    lettres: ['C', 'B', undefined, 'D', 'A', undefined, undefined, undefined],
  }
}

/**
 * Mur par mur : chaque mur saisi avance puis tourne de 90°. Le dernier mur, calculé, revient au départ.
 * La forme se ferme si le départ est droit devant après le dernier virage.
 */
export function polygoneMurs(murs: Mur[]): { points: Point[]; ferme: boolean; dernier: number | null; ecart: number; croise: [number, number] | null } {
  let x = 0
  let y = 0
  let dx = 1
  let dy = 0
  const points: Point[] = [[0, 0]]
  for (const m of murs) {
    const l = pos(m.longueur)
    if (!l) return { points, ferme: false, dernier: null, ecart: 0, croise: croisement(points, false) }
    x += dx * l
    y += dy * l
    points.push([r2(x), r2(y)])
    ;[dx, dy] = m.virage === 'G' ? [-dy, dx] : [dy, -dx]
  }
  const devant = -x * dx - y * dy // distance jusqu'au départ, droit devant
  const cote = Math.abs(-x * dy + y * dx) // écart sur le côté
  const ferme = murs.length >= 3 && cote < 0.005 && devant > 0.005
  return { points, ferme, dernier: ferme ? r2(devant) : null, ecart: r2(Math.hypot(x, y)), croise: croisement(points, ferme) }
}

const EPS = 1e-6
const orient = (p: Point, q: Point, r: Point) => {
  const v = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
  return Math.abs(v) < EPS ? 0 : Math.sign(v)
}
const surSegment = (p: Point, q: Point, r: Point) =>
  Math.min(p[0], r[0]) - EPS <= q[0] && q[0] <= Math.max(p[0], r[0]) + EPS && Math.min(p[1], r[1]) - EPS <= q[1] && q[1] <= Math.max(p[1], r[1]) + EPS

/** Les segments [a b] et [c d] se coupent ou se touchent (extrémités comprises) */
export function segmentsSeCoupent(a: Point, b: Point, c: Point, d: Point): boolean {
  const [o1, o2, o3, o4] = [orient(a, b, c), orient(a, b, d), orient(c, d, a), orient(c, d, b)]
  if (o1 * o2 < 0 && o3 * o4 < 0) return true
  return (o1 === 0 && surSegment(a, c, b)) || (o2 === 0 && surSegment(a, d, b)) || (o3 === 0 && surSegment(c, a, d)) || (o4 === 0 && surSegment(c, b, d))
}

/**
 * Premiers murs (numérotés à partir de 0) qui se croisent, se touchent ou se superposent, sinon null.
 * `ferme` : le mur calculé qui revient au départ compte aussi (dernier numéro).
 */
export function croisement(points: Point[], ferme: boolean): [number, number] | null {
  const segs: [Point, Point][] = points.slice(0, -1).map((p, i) => [p, points[i + 1]])
  if (ferme && points.length > 2) segs.push([points[points.length - 1], points[0]])
  const n = segs.length
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const [a, b] = segs[i]
      const [c, d] = segs[j]
      const voisins = j === i + 1 || (ferme && i === 0 && j === n - 1)
      if (voisins) {
        // deux murs qui se suivent ne partagent qu'un coin, sauf s'ils repartent l'un sur l'autre
        const [u, v] = [[b[0] - a[0], b[1] - a[1]], [d[0] - c[0], d[1] - c[1]]]
        if (Math.abs(u[0] * v[1] - u[1] * v[0]) < EPS && u[0] * v[0] + u[1] * v[1] < 0) return [i, j]
        continue
      }
      if (segmentsSeCoupent(a, b, c, d)) return [i, j]
    }
  return null
}

/** Aire d'un polygone (formule de Gauss, « du lacet ») */
export function aireGauss(p: Point[]): number {
  let s = 0
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i]
    const [x2, y2] = p[(i + 1) % p.length]
    s += x1 * y2 - x2 * y1
  }
  return Math.abs(s) / 2
}

export function perimetrePolygone(p: Point[]): number {
  return p.reduce((t, [x, y], i) => {
    const [x2, y2] = p[(i + 1) % p.length]
    return t + Math.hypot(x2 - x, y2 - y)
  }, 0)
}

const cotesDe = (f: Forme | undefined, t: TypeForme) => (f?.cotes?.[t] ?? []).map((v) => pos(v) ?? 0)

/** Contour de la pièce quand il est connu (rectangle, forme prête valide, murs qui se ferment) */
export function contourPiece(d: Dimensions): Point[] | null {
  const mode = modeForme(d)
  if (mode === 'libre') return null
  if (mode === 'rectangle') {
    const L = pos(d.longueur)
    const l = pos(d.largeur)
    return L && l ? [[0, 0], [L, 0], [L, l], [0, l]] : null
  }
  if (mode === 'murs') {
    const r = polygoneMurs(d.forme?.murs ?? [])
    return r.ferme && !r.croise ? r.points : null
  }
  const r = polygoneForme(mode, cotesDe(d.forme, mode))
  return 'points' in r ? r.points : null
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
  const mode = modeForme(d)
  if (mode !== 'rectangle') {
    const contour = mode === 'libre' ? null : contourPiece(d)
    S = contour ? aireGauss(contour) : mode === 'libre' ? pos(d.surfaceSol) : null
    P = contour ? perimetrePolygone(contour) : mode === 'libre' ? pos(d.perimetre) : null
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
  'enduit-lissage': { longueur: 'longueur', largeur: 'largeur', hauteur: 'hauteur', ouvertures: 'ouvertures' },
  'toile-de-verre': { longueur: 'longueur', largeur: 'largeur', hauteur: 'hauteur', ouvertures: 'ouvertures' },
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

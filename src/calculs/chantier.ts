// Modèle de données (chantier > pièces > travaux) et calculs de totaux. Aucune dépendance à l'interface.
import { trouverFiche } from './index'
import { construireDevis, type Devis, type LigneDevis, type Prix } from './devis'
import { resultatVide, type Entrees, type Pertes, type Resultat } from './commun'
import { GROUPES_PAR_ID } from '../data/materiaux'
import { entreesEffectives } from './ajustements'
import { appliquerLiens, valeursPiece, type Dimensions } from './piece'
import type { Calcul } from './versions'
import { fmtEuro, fmtNombre } from './format'

/** Nouvelles dimensions : les champs encore liés de chaque travail suivent la pièce. */
export function changerDimensions(p: Piece, dims: Dimensions): Piece {
  return {
    ...p,
    dims,
    travaux: p.travaux.map((t) =>
      t.liens?.length ? { ...t, entrees: appliquerLiens(t.entrees, t.liens, valeursPiece(t.categorie, dims, p.nom)) } : t,
    ),
  }
}

export interface Travail {
  id: string
  categorie: string
  entrees: Entrees
  /** Champs remplis par les dimensions de la pièce (absent = aucun, travaux d'avant) */
  liens?: string[]
  /** Estimation enregistrée : date, versions et prix appliqués (absent = travail d'avant, calculé comme avant) */
  calcul?: Calcul
  /** Travail fini (mode chantier, « Travail terminé ») ; absent = en cours */
  termine?: boolean
}

export interface Piece {
  id: string
  nom: string
  travaux: Travail[]
  dims?: Dimensions
}

export interface Chantier {
  id: string
  nom: string
  creeLe: string
  pieces: Piece[]
  /** Liste de courses : clés des lignes du devis déjà achetées */
  coches?: string[]
  /** Format de pot imposé par groupe au litre {groupe: id du pot} */
  formats?: Record<string, string>
  /** Suivi réel : dépenses saisies à la main */
  depenses?: Depense[]
  /** Liste de courses : prix payé (TTC) d'une ligne cochée {clé de la ligne: montant} */
  payes?: Record<string, number>
  /** true : le devis garde les prix de l'estimation au lieu des prix mis à jour */
  garderPrix?: boolean
  /** Liste de courses : quantité déjà possédée par ligne {clé de la ligne: quantité}, déduite des achats */
  stock?: Record<string, number>
  /** Marge pour imprévus, en % du total matériaux (absent = 0). Réserve d'argent : ne change aucune quantité */
  margeImprevus?: number
  /** « Avant d'aller au magasin » : identifiants des vérifications cochées */
  verifsMagasin?: string[]
  /** Écran Courses, section Outils : noms des outils déjà possédés (« J'ai déjà ») */
  outilsPossedes?: string[]
}

/** Marge pour imprévus valide (0 à 100 %) ; une valeur absente ou abîmée vaut 0 */
export function margeDe(c: Pick<Chantier, 'margeImprevus'>): number {
  const m = c.margeImprevus
  return typeof m === 'number' && Number.isFinite(m) && m > 0 ? Math.min(m, 100) : 0
}

/** Montant de la marge pour imprévus et total qui l'inclut (arrondis au centime) */
export function avecMarge(total: number, pourcent: number): { marge: number; total: number } {
  const marge = cent((total * Math.max(0, pourcent)) / 100)
  return { marge, total: cent(total + marge) }
}

/** Quantité qui reste à acheter pour une ligne : achats moins le stock, jamais négatif */
export const resteAAcheter = (quantite: number, stock = 0) => Math.max(0, quantite - Math.max(0, stock))

/** Liste de courses : lignes encore à acheter (ni cochées, ni couvertes par le stock) et leur montant */
export function resumeCourses(lignes: LigneDevis[], c: Pick<Chantier, 'coches' | 'stock'>): { restants: number; total: number; montant: number } {
  const coches = new Set(c.coches ?? [])
  let restants = 0
  let montant = 0
  for (const l of lignes) {
    if (coches.has(l.cle)) continue
    const reste = resteAAcheter(l.quantite, c.stock?.[l.cle])
    if (reste <= 0) continue
    restants++
    montant += reste * l.prixUnitaire
  }
  return { restants, total: lignes.length, montant: cent(montant) }
}

/** Totaux d'un chantier : matériaux, marge pour imprévus (ligne à part, en % des matériaux) et total avec marge */
export interface Totaux {
  materiaux: number
  pourcent: number
  marge: number
  total: number
}

export function totauxChantier(c: Chantier, pertes: Pertes, prix: Prix, devis = devisGlobal(c, pertes, prix)): Totaux {
  const pourcent = margeDe(c)
  const m = avecMarge(devis.total, pourcent)
  return { materiaux: devis.total, pourcent, marge: m.marge, total: m.total }
}

/** Tableau de bord d'un chantier (accueil) : budget estimé (marge comprise), dépensé, articles restant à acheter */
export function resumeChantier(c: Chantier, pertes: Pertes, prix: Prix): { budget: number; depense: number; restants: number; totaux: Totaux } {
  const devis = devisGlobal(c, pertes, prix)
  const { total } = bilanDepenses(c, pertes, prix)
  const totaux = totauxChantier(c, pertes, prix, devis)
  return { budget: totaux.total, depense: total.depense, restants: resumeCourses(devis.familles.flatMap((f) => f.lignes), c).restants, totaux }
}

export interface Depense {
  id: string
  /** AAAA-MM-JJ */
  date: string
  libelle: string
  magasin: string
  /** TTC */
  montant: number
  /** Pièce concernée (facultatif) */
  pieceId?: string
}

export interface LigneBilan {
  id: string
  nom: string
  /** Prévu au devis (null : pas de prévision pour cette ligne) */
  prevu: number | null
  depense: number
}

const cent = (x: number) => Math.round(x * 100) / 100

/** Écart dépensé − prévu, en € et en % du prévu */
export function ecartBudget(prevu: number, depense: number): { euros: number; pourcent: number | null } {
  return { euros: cent(depense - prevu), pourcent: prevu > 0 ? Math.round(((depense - prevu) / prevu) * 1000) / 10 : null }
}

/** Écart lisible : « Reste X € · Z % du budget utilisé », ou au-delà « Dépassement de X € · Z % du budget » (Z = dépensé / prévu) */
export function texteEcart(prevu: number, depense: number): { texte: string; depasse: boolean } {
  const utilise = prevu > 0 ? ` · ${fmtNombre(Math.round((depense / prevu) * 1000) / 10, 1)} % du budget` : ''
  if (depense > prevu + 0.004) return { texte: `Dépassement de ${fmtEuro(cent(depense - prevu))}${utilise}`, depasse: true }
  return { texte: `Reste ${fmtEuro(cent(prevu - depense))}${utilise ? `${utilise} utilisé` : ''}`, depasse: false }
}

/** Article coché de la liste de courses : le prix payé noté, sinon le prix estimé de ce qui restait à acheter (affiché « ≈ ») */
export function achatCoche(l: LigneDevis, c: Pick<Chantier, 'payes' | 'stock'>): { montant: number; estime: boolean } {
  const paye = c.payes?.[l.cle]
  if (paye !== undefined) return { montant: paye, estime: false }
  return { montant: cent(resteAAcheter(l.quantite, c.stock?.[l.cle]) * l.prixUnitaire), estime: true }
}

/**
 * Prévu / dépensé, seule source de calcul des dépenses : une ligne par pièce (achats rattachés à la pièce), une ligne
 * « sans pièce » (autres achats non rattachés + articles cochés de la liste de courses), et le total (prévu = devis
 * global, marge comprise). Article coché : prix payé noté, sinon prix estimé ; décoché : rien n'est compté.
 */
export function bilanDepenses(c: Chantier, pertes: Pertes, prix: Prix): {
  pieces: LigneBilan[]
  horsPiece: LigneBilan
  total: { prevu: number; depense: number }
  totaux: Totaux
  /** articles cochés : montant compté au prix payé, au prix estimé, et nombre d'articles estimés */
  courses: { paye: number; estime: number; nbEstimes: number }
} {
  const depenses = c.depenses ?? []
  const ids = new Set(c.pieces.map((p) => p.id))
  const somme = (l: Depense[]) => cent(l.reduce((s, d) => s + d.montant, 0))
  const devis = devisGlobal(c, pertes, prix)
  const lignes = new Map(devis.familles.flatMap((f) => f.lignes).map((l) => [l.cle, l]))
  const courses = { paye: 0, estime: 0, nbEstimes: 0 }
  for (const cle of new Set(c.coches ?? [])) {
    const l = lignes.get(cle)
    // ligne disparue du devis : seul un prix payé noté compte encore
    const a = l ? achatCoche(l, c) : { montant: c.payes?.[cle] ?? 0, estime: false }
    if (a.estime) {
      courses.estime += a.montant
      courses.nbEstimes++
    } else courses.paye += a.montant
  }
  courses.paye = cent(courses.paye)
  courses.estime = cent(courses.estime)
  const coursesTotal = cent(courses.paye + courses.estime)
  const pieces = c.pieces.map((p) => ({ id: p.id, nom: p.nom, prevu: totalPiece(p, pertes, prix), depense: somme(depenses.filter((d) => d.pieceId === p.id)) }))
  const horsPiece = { id: '', nom: 'Sans pièce', prevu: null, depense: cent(somme(depenses.filter((d) => !d.pieceId || !ids.has(d.pieceId))) + coursesTotal) }
  // prévu du chantier = matériaux + marge pour imprévus (les pièces restent sans marge : c'est une réserve du chantier)
  const totaux = totauxChantier(c, pertes, prix, devis)
  return { pieces, horsPiece, total: { prevu: totaux.total, depense: cent(somme(depenses) + coursesTotal) }, totaux, courses }
}

/** Copie d'une pièce avec de nouveaux identifiants */
export function copierPiece(p: Piece, id: () => string, nom = `${p.nom} (copie)`): Piece {
  return { ...p, id: id(), nom, travaux: p.travaux.map((t) => ({ ...t, id: id(), entrees: structuredClone(t.entrees) })) }
}

/** Copie d'un chantier (sans la liste de courses cochée) */
export function copierChantier(c: Chantier, id: () => string): Chantier {
  return {
    ...c,
    id: id(),
    nom: `${c.nom} (copie)`,
    creeLe: new Date().toISOString(),
    pieces: c.pieces.map((p) => copierPiece(p, id, p.nom)),
    coches: [],
    verifsMagasin: [],
    formats: { ...c.formats },
    depenses: [],
    payes: {},
    stock: {},
  }
}

export function resultatTravail(t: Travail, pertes: Pertes): Resultat {
  const fiche = trouverFiche(t.categorie)
  if (!fiche) return resultatVide()
  // Les valeurs par défaut complètent les travaux enregistrés avant l'ajout de nouveaux champs
  return fiche.calculer(entreesEffectives(fiche, { ...fiche.defauts(), ...t.entrees }, pertes), pertes)
}

/** Devis d'un seul travail (chaque quantité arrondie) */
export function devisTravail(t: Travail, pertes: Pertes, prix: Prix): Devis {
  return construireDevis([resultatTravail(t, pertes)], prix)
}

/** Sous-total d'une pièce : somme des travaux, chacun arrondi (estimation) */
export function totalPiece(p: Piece, pertes: Pertes, prix: Prix): number {
  const somme = p.travaux.reduce((s, t) => s + devisTravail(t, pertes, prix).total, 0)
  return Math.round(somme * 100) / 100
}

export function tousLesResultats(c: Chantier, pertes: Pertes): Resultat[] {
  return c.pieces.flatMap((p) => p.travaux.map((t) => resultatTravail(t, pertes)))
}

/** Devis global : quantités additionnées PUIS arrondies */
export function devisGlobal(c: Chantier, pertes: Pertes, prix: Prix): Devis {
  return construireDevis(tousLesResultats(c, pertes), prix, c.formats)
}

export function nomTravail(t: Travail): string {
  return trouverFiche(t.categorie)?.nom ?? 'Travail'
}

/** Nombre de travaux (tous chantiers) qui utilisent chaque matériau ; un groupe au litre compte pour tous ses pots. */
export function usagesMateriaux(chantiers: Chantier[], pertes: Pertes): Record<string, number> {
  const n: Record<string, number> = {}
  for (const c of chantiers)
    for (const p of c.pieces)
      for (const t of p.travaux) {
        const ids = new Set<string>()
        for (const l of resultatTravail(t, pertes).lignes) {
          const g = GROUPES_PAR_ID[l.materiauId]
          if (g) g.pots.forEach((x) => ids.add(x.materiauId))
          else ids.add(l.materiauId)
        }
        ids.forEach((id) => (n[id] = (n[id] ?? 0) + 1))
      }
  return n
}

/** Devis de chaque pièce (pour le PDF) : quantités de la pièce additionnées puis arrondies */
export function devisParPiece(c: Chantier, pertes: Pertes, prix: Prix): { nom: string; devis: Devis }[] {
  return c.pieces
    .map((p) => ({ nom: p.nom, devis: construireDevis(p.travaux.map((t) => resultatTravail(t, pertes)), prix, c.formats) }))
    .filter((x) => x.devis.familles.length > 0)
}

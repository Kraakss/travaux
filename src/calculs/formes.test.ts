import { describe, it, expect } from 'vitest'
import {
  DIMENSIONS_VIDES, aireGauss, contourPiece, deriverPiece, modeForme, perimetrePolygone, polygoneForme, polygoneMurs,
  valeursPiece, type Dimensions, type Mur,
} from './piece'
import { FICHES_DECOUPE, entreesEffectives, pertesDifficulte } from './ajustements'
import { devisParPiece, resultatTravail, type Chantier } from './chantier'
import { trouverFiche } from './index'
import { PERTES_DEFAUT, type Entrees } from './commun'
import { normaliserEtat } from './donnees'
import { SOURCES_FORMULES } from '../data/sources-formules'

const forme = (t: 'L' | 'U' | 'T', c: number[]) => {
  const r = polygoneForme(t, c)
  if (!('points' in r)) throw new Error(r.erreur)
  return { S: aireGauss(r.points), P: perimetrePolygone(r.points), r }
}
const murs = (...m: [number, 'G' | 'D'][]): Mur[] => m.map(([longueur, virage]) => ({ longueur, virage }))

describe('Formes prêtes : aire (Gauss) et périmètre', () => {
  it('L 5 × 4, haut 2,5, bas 2 : 15 m², 18 m', () => {
    const { S, P } = forme('L', [5, 4, 2.5, 2])
    expect(S).toBeCloseTo(15, 9)
    expect(P).toBeCloseTo(18, 9)
  })
  it('U 6 × 4, bras 1,5, creux 2 : 18 m², 24 m', () => {
    const { S, P } = forme('U', [6, 4, 1.5, 2])
    expect(S).toBeCloseTo(18, 9)
    expect(P).toBeCloseTo(24, 9)
  })
  it('T haut 6 × 2, pied 2,5 × 2 : 17 m², 21 m', () => {
    const { S, P } = forme('T', [6, 2.5, 2, 2])
    expect(S).toBeCloseTo(6 * 2 + 2 * 2.5, 9)
    expect(P).toBeCloseTo(2 * 6 + 2 * 2.5 + 2 * 2, 9)
  })
  it('chaque lettre est portée par un côté de la bonne longueur', () => {
    const cas: ['L' | 'U' | 'T', number[]][] = [['L', [5, 4, 2.5, 2]], ['U', [6, 4, 1.5, 2]], ['T', [6, 2.5, 2, 2]]]
    for (const [t, c] of cas) {
      const { r } = forme(t, c)
      r.lettres.forEach((l, i) => {
        if (!l) return
        const [a, b] = [r.points[i], r.points[(i + 1) % r.points.length]]
        expect(Math.hypot(b[0] - a[0], b[1] - a[1]), `${t} ${l}`).toBeCloseTo(c['ABCD'.indexOf(l)], 9)
      })
    }
  })
  it('cotes impossibles : message clair', () => {
    expect(polygoneForme('L', [5, 4, 6, 2])).toEqual({ erreur: 'C doit être plus petit que A.' })
    expect(polygoneForme('U', [6, 4, 3, 2])).toHaveProperty('erreur')
    expect(polygoneForme('T', [6, 2, 0, 2])).toHaveProperty('erreur')
  })
})

describe('Mur par mur', () => {
  it('rectangle 4 × 3 : le 4e mur se calcule (3 m)', () => {
    const r = polygoneMurs(murs([4, 'G'], [3, 'G'], [4, 'G']))
    expect(r.ferme).toBe(true)
    expect(r.dernier).toBe(3)
    expect(aireGauss(r.points)).toBeCloseTo(12, 9)
    expect(perimetrePolygone(r.points)).toBeCloseTo(14, 9)
  })
  it('pièce en L faite mur par mur = même résultat que la forme L', () => {
    const r = polygoneMurs(murs([5, 'G'], [2, 'G'], [2.5, 'D'], [2, 'G'], [2.5, 'G']))
    expect(r.ferme).toBe(true)
    expect(r.dernier).toBe(4)
    expect(aireGauss(r.points)).toBeCloseTo(15, 9)
    expect(perimetrePolygone(r.points)).toBeCloseTo(18, 9)
  })
  it('tour dans l’autre sens (virages à droite) : même surface', () => {
    const r = polygoneMurs(murs([4, 'D'], [3, 'D'], [4, 'D']))
    expect(r.ferme).toBe(true)
    expect(aireGauss(r.points)).toBeCloseTo(12, 9)
  })
  it('forme qui ne se ferme pas', () => {
    const r = polygoneMurs(murs([4, 'G'], [3, 'G'], [5, 'G']))
    expect(r.ferme).toBe(false)
    expect(r.dernier).toBeNull()
    const d: Dimensions = { ...DIMENSIONS_VIDES, hauteur: 2.5, forme: { type: 'murs', murs: murs([4, 'G'], [3, 'G'], [5, 'G']) } }
    expect(deriverPiece(d).surfaceSol).toBeNull()
    expect(valeursPiece('peinture', d, 'Salon')).toEqual({ hauteur: 2.5 })
  })
  it('moins de 3 murs ou longueur manquante : pas fermé', () => {
    expect(polygoneMurs(murs([4, 'G'], [4, 'G'])).ferme).toBe(false)
    expect(polygoneMurs([{ longueur: 4, virage: 'G' }, { longueur: null, virage: 'G' }, { longueur: 4, virage: 'G' }]).ferme).toBe(false)
  })
})

describe('Forme de la pièce → champs « pièce »', () => {
  it('une pièce en L alimente surface, tour et rectangle équivalent', () => {
    const d: Dimensions = { ...DIMENSIONS_VIDES, hauteur: 2.5, forme: { type: 'L', cotes: { L: [5, 4, 2.5, 2] } } }
    const der = deriverPiece(d)
    expect([der.surfaceSol, der.perimetre, der.surfaceMurs]).toEqual([15, 18, 45])
    expect(der.longueur! * der.largeur!).toBeCloseTo(15, 2)
    expect(valeursPiece('electricite', d, 'Salon')).toMatchObject({ surface: 15 })
  })
  it('anciennes données : pas de forme = rectangle ; forme libre reste prioritaire', () => {
    const ancien = { ...DIMENSIONS_VIDES, longueur: 4, largeur: 3 }
    expect(modeForme(ancien)).toBe('rectangle')
    expect(deriverPiece(ancien).surfaceSol).toBe(12)
    const libre: Dimensions = { ...DIMENSIONS_VIDES, formeLibre: true, surfaceSol: 20, perimetre: 18, forme: { type: 'L', cotes: { L: [5, 4, 2.5, 2] } } }
    expect(modeForme(libre)).toBe('libre')
    expect(deriverPiece(libre).surfaceSol).toBe(20)
    expect(contourPiece(libre)).toBeNull()
  })
  it('une sauvegarde avec une forme se relit telle quelle', () => {
    const d = { ...DIMENSIONS_VIDES, forme: { type: 'murs', murs: murs([4, 'G'], [3, 'G'], [4, 'G']) } }
    const e = normaliserEtat({ chantiers: [{ id: 'c', nom: 'x', creeLe: '', pieces: [{ id: 'p', nom: 'S', travaux: [], dims: d }] }] }, 6)
    expect(deriverPiece(e.chantiers[0].pieces[0].dims!).surfaceSol).toBe(12)
  })
})

describe('Perte selon la difficulté', () => {
  const carrelage = trouverFiche('carrelage')!
  const base: Entrees = { ...carrelage.defauts(), longueur: 4, largeur: 3 }
  it('simple / normale / complexe : 5 points de moins ou de plus', () => {
    expect(pertesDifficulte(10)).toEqual({ simple: 5, normale: 10, complexe: 15 })
    expect(pertesDifficulte(15)).toEqual({ simple: 10, normale: 15, complexe: 20 })
    expect(pertesDifficulte(5)).toEqual({ simple: 3, normale: 5, complexe: 10 })
  })
  it('normale (ou absente) = calcul d’avant ; complexe augmente le carrelage', () => {
    const avant = carrelage.calculer(base, PERTES_DEFAUT)
    expect(carrelage.calculer(entreesEffectives(carrelage, base, PERTES_DEFAUT), PERTES_DEFAUT)).toEqual(avant)
    expect(entreesEffectives(carrelage, { ...base, difficulte: 'normale' }, PERTES_DEFAUT)).toEqual({ ...base, difficulte: 'normale' })
    expect(entreesEffectives(carrelage, { ...base, difficulte: 'complexe' }, PERTES_DEFAUT).perte).toBe(15)
    expect(entreesEffectives(carrelage, { ...base, pose: 'diagonale', difficulte: 'simple' }, PERTES_DEFAUT).perte).toBe(10)
  })
  it('une marge saisie à la main passe avant la difficulté', () => {
    expect(entreesEffectives(carrelage, { ...base, perte: 12, difficulte: 'complexe' }, PERTES_DEFAUT).perte).toBe(12)
  })
  it('matériaux non découpés (béton, peinture) : sans effet', () => {
    const dalle = trouverFiche('dalle-beton')!
    const e: Entrees = { ...dalle.defauts(), difficulte: 'complexe' }
    expect(entreesEffectives(dalle, e, PERTES_DEFAUT)).toBe(e)
    expect(FICHES_DECOUPE.has('peinture')).toBe(false)
  })
  it('le travail enregistré utilise la difficulté', () => {
    const t = (difficulte?: string) =>
      resultatTravail({ id: 't', categorie: 'carrelage', entrees: { longueur: 4, largeur: 3, ...(difficulte ? { difficulte } : {}) } }, PERTES_DEFAUT)
    const surface = (r: ReturnType<typeof t>) => r.lignes.find((l) => l.materiauId === 'carrelage-m2')!.quantite
    expect(surface(t('complexe'))).toBeGreaterThan(surface(t()))
    expect(surface(t('simple'))).toBeLessThan(surface(t()))
  })
})

describe('Rendement de la peinture selon l’état des murs', () => {
  const peinture = trouverFiche('peinture')!
  const base: Entrees = { ...peinture.defauts(), longueur: 4, largeur: 3, hauteur: 2.5, sousCouche: true }
  const litres = (e: Entrees) =>
    peinture.calculer(entreesEffectives(peinture, e, PERTES_DEFAUT), PERTES_DEFAUT).lignes.find((l) => l.materiauId === 'peinture-murs')!.quantite
  it('normal (ou absent) = comportement d’avant', () => {
    expect(entreesEffectives(peinture, base, PERTES_DEFAUT)).toBe(base)
    expect(entreesEffectives(peinture, { ...base, support: 'normal' }, PERTES_DEFAUT).rendement).toBe(10)
  })
  it('lisse : 11 m²/L ; rugueux ou neuf : 7 m²/L (sous-couche aussi)', () => {
    expect(entreesEffectives(peinture, { ...base, support: 'lisse' }, PERTES_DEFAUT).rendement).toBe(11)
    const r = entreesEffectives(peinture, { ...base, support: 'rugueux' }, PERTES_DEFAUT)
    expect([r.rendement, r.rendementSousCouche]).toEqual([7, 6.3])
    expect(litres({ ...base, support: 'rugueux' })).toBeCloseTo((litres(base) * 10) / 7, 6)
  })
  it('sources notées', () => {
    expect(SOURCES_FORMULES.map((s) => s.id)).toEqual(expect.arrayContaining(['pertes-difficulte', 'rendement-support']))
  })
})

describe('Devis par pièce (PDF)', () => {
  it('une section par pièce avec des travaux', () => {
    const c: Chantier = {
      id: 'c', nom: 'Maison', creeLe: '',
      pieces: [
        { id: 'a', nom: 'Salon', travaux: [{ id: 't', categorie: 'carrelage', entrees: { longueur: 4, largeur: 3 } }] },
        { id: 'b', nom: 'Vide', travaux: [] },
      ],
    }
    const d = devisParPiece(c, PERTES_DEFAUT, {})
    expect(d.map((x) => x.nom)).toEqual(['Salon'])
    expect(d[0].devis.total).toBeGreaterThan(0)
  })
})

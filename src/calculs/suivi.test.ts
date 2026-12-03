import { describe, it, expect } from 'vitest'
import { DIMENSIONS_VIDES, croisement, deriverPiece, polygoneMurs, segmentsSeCoupent, type Dimensions, type Mur } from './piece'
import { bilanDepenses, copierChantier, ecartBudget, totalPiece, devisGlobal, type Chantier } from './chantier'
import { exporterDonnees, lireSauvegarde, etatVide, FORMAT_SAUVEGARDE } from './donnees'
import { dimensionsReduites, lirePhotosSauvegarde, tailleBase64 } from './photos'
import { PERTES_DEFAUT } from './commun'

const murs = (...m: [number, 'G' | 'D'][]): Mur[] => m.map(([longueur, virage]) => ({ longueur, virage }))

describe('Murs qui se croisent', () => {
  it('segments : croisement, contact, parallèles', () => {
    expect(segmentsSeCoupent([0, 0], [4, 0], [2, -1], [2, 1])).toBe(true)
    expect(segmentsSeCoupent([0, 0], [4, 0], [2, 0], [2, 3])).toBe(true) // un mur qui touche
    expect(segmentsSeCoupent([0, 0], [4, 0], [0, 1], [4, 1])).toBe(false)
    expect(segmentsSeCoupent([0, 0], [4, 0], [5, -1], [5, 1])).toBe(false)
  })
  it('forme valide (rectangle, L) : fermée et sans croisement', () => {
    expect(polygoneMurs(murs([4, 'G'], [3, 'G'], [4, 'G']))).toMatchObject({ ferme: true, croise: null })
    expect(polygoneMurs(murs([5, 'G'], [2, 'G'], [2.5, 'D'], [2, 'G'], [2.5, 'G']))).toMatchObject({ ferme: true, croise: null })
  })
  it('forme fermée mais croisée : calcul bloqué', () => {
    const m = murs([2, 'G'], [2, 'G'], [1, 'G'], [3, 'D'], [1, 'D'])
    const r = polygoneMurs(m)
    expect(r.ferme).toBe(true)
    expect(r.croise).toEqual([0, 3])
    const d: Dimensions = { ...DIMENSIONS_VIDES, hauteur: 2.5, forme: { type: 'murs', murs: m } }
    expect(deriverPiece(d).surfaceSol).toBeNull()
  })
  it('forme non fermée et croisée', () => {
    const r = polygoneMurs(murs([4, 'G'], [2, 'G'], [2, 'G'], [3, 'G']))
    expect(r.ferme).toBe(false)
    expect(r.croise).toEqual([0, 3])
  })
  it('forme non fermée sans croisement', () => {
    expect(polygoneMurs(murs([4, 'G'], [3, 'G'], [5, 'G']))).toMatchObject({ ferme: false, croise: null })
  })
  it('mur qui revient sur le précédent (superposition)', () => {
    expect(croisement([[0, 0], [4, 0], [4, 2], [4, 1]], false)).toEqual([1, 2])
  })
})

describe('Suivi réel : prévu / dépensé', () => {
  const chantier: Chantier = {
    id: 'c', nom: 'Maison', creeLe: '',
    pieces: [
      { id: 's', nom: 'Salon', travaux: [{ id: 't', categorie: 'carrelage', entrees: { longueur: 4, largeur: 3 } }] },
      { id: 'b', nom: 'Bureau', travaux: [] },
    ],
    depenses: [
      { id: 'd1', date: '2026-11-20', libelle: 'Carrelage', magasin: 'Brico Dépôt', montant: 250, pieceId: 's' },
      { id: 'd2', date: '2026-11-21', libelle: 'Outils', magasin: 'Castorama', montant: 40 },
      { id: 'd3', date: '2026-11-22', libelle: 'Vis', magasin: 'X', montant: 5, pieceId: 'supprimee' },
    ],
    coches: ['a', 'b'],
    payes: { a: 10, b: 2.5, c: 99 }, // c n'est pas coché : non compté
  }
  it('écart en € et en %', () => {
    expect(ecartBudget(200, 180)).toEqual({ euros: -20, pourcent: -10 })
    expect(ecartBudget(200, 230)).toEqual({ euros: 30, pourcent: 15 })
    expect(ecartBudget(0, 10)).toEqual({ euros: 10, pourcent: null })
  })
  it('par pièce, sans pièce (y compris prix payés cochés) et total', () => {
    const b = bilanDepenses(chantier, PERTES_DEFAUT, {})
    expect(b.pieces.map((p) => [p.nom, p.depense])).toEqual([['Salon', 250], ['Bureau', 0]])
    expect(b.pieces[0].prevu).toBe(totalPiece(chantier.pieces[0], PERTES_DEFAUT, {}))
    expect(b.horsPiece).toMatchObject({ prevu: null, depense: 40 + 5 + 12.5 })
    expect(b.total).toEqual({ prevu: devisGlobal(chantier, PERTES_DEFAUT, {}).total, depense: 307.5 })
  })
  it('chantier sans suivi (anciennes données) : rien de dépensé', () => {
    const b = bilanDepenses({ ...chantier, depenses: undefined, payes: undefined, coches: undefined }, PERTES_DEFAUT, {})
    expect(b.total.depense).toBe(0)
  })
  it('dupliquer un chantier ne copie pas les dépenses', () => {
    let n = 0
    const c = copierChantier(chantier, () => `id${++n}`)
    expect([c.depenses, c.payes]).toEqual([[], {}])
  })
})

describe('Sauvegarde version 3', () => {
  const c: Chantier = {
    id: 'c', nom: 'M', creeLe: '', pieces: [],
    depenses: [{ id: 'd', date: '2026-11-20', libelle: 'x', magasin: 'y', montant: 12 }], payes: { k: 3 },
  }
  const etat = { ...etatVide(6), chantiers: [c] }
  it('format 6 (depuis le format 3), dépenses relues à l’identique', () => {
    expect(FORMAT_SAUVEGARDE).toBeGreaterThanOrEqual(6)
    const texte = exporterDonnees(etat)
    expect(JSON.parse(texte).format).toBe(FORMAT_SAUVEGARDE)
    const lu = lireSauvegarde(texte, 6)
    expect(lu.ok && lu.etat).toEqual(etat)
    expect(lu.ok && lu.photos).toEqual([])
  })
  it('anciens formats 1 et 2 acceptés, dépense abîmée refusée', () => {
    for (const format of [undefined, 1, 2]) expect(lireSauvegarde(JSON.stringify({ appli: 'travaux', format, chantiers: [] }), 6).ok).toBe(true)
    const abime = { appli: 'travaux', format: 3, chantiers: [{ ...c, depenses: [{ id: 'd', montant: 'beaucoup' }] }] }
    expect(lireSauvegarde(JSON.stringify(abime), 6).ok).toBe(false)
    expect(lireSauvegarde(JSON.stringify({ appli: 'travaux', format: 3, chantiers: [{ ...c, payes: { k: -1 } }] }), 6).ok).toBe(false)
  })
  it('photos incluses : relues, les entrées invalides sont écartées', () => {
    const photo = { id: 'p', cid: 'c', pid: 'x', date: '2026-11-20', data: 'QUJD' }
    const texte = exporterDonnees(etat, new Date(), [photo])
    const lu = lireSauvegarde(texte, 6)
    expect(lu.ok && lu.photos).toEqual([photo])
    expect(lirePhotosSauvegarde([photo, { ...photo, data: '<script>' }, { id: 'q' }, null])).toEqual([photo])
    expect(lirePhotosSauvegarde('pas une liste')).toEqual([])
  })
})

describe('Photos : taille', () => {
  it('réduit le plus grand côté à 1280 px, sans agrandir', () => {
    expect(dimensionsReduites(4000, 3000)).toEqual({ largeur: 1280, hauteur: 960 })
    expect(dimensionsReduites(3000, 4000)).toEqual({ largeur: 960, hauteur: 1280 })
    expect(dimensionsReduites(800, 600)).toEqual({ largeur: 800, hauteur: 600 })
  })
  it('taille en base64 (+33 %)', () => {
    expect(tailleBase64(300)).toBe(400)
  })
})

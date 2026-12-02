// Corrections du 01/12/2026 (soir) : cloison placo (bande, enduit, note sur les ouvertures, rail au droit des portes).
import { describe, it, expect } from 'vitest'
import { BANDE_1_PEAU, BANDE_2_PEAUX, calculerCloison, ENDUIT_POUDRE_KG, ficheCloison } from './cloison'
import { OUVERTURES_DEFAUT, PERTES_DEFAUT, type Resultat } from './commun'
import { VERSION_CALCULS } from './versions'
import { SOURCES_FORMULES } from '../data/sources-formules'
import { PRIX_DEFAUT } from '../data/materiaux'
import { bilanDepenses, devisGlobal, resumeChantier, totalPiece, totauxChantier, type Chantier } from './chantier'

const q = (r: Resultat, id: string) => r.lignes.find((l) => l.materiauId === id)?.quantite ?? 0
const cloison = (extra: Record<string, unknown> = {}) =>
  calculerCloison({ ...ficheCloison.defauts(), longueur: 4, hauteur: 2.5, perte: 10, ...extra } as never, PERTES_DEFAUT)

describe('Cloison placo : bande et enduit au m² de parement (SNIP fiche n° 18)', () => {
  it('bande : 3,47 ml par m² de cloison 2 faces en 1 plaque par face', () => {
    // 4 × 2,5 = 10 m² de cloison ; 2 faces × 1,735 = 34,7 m ; rouleau de 150 m
    const r = cloison()
    expect(BANDE_1_PEAU).toBeCloseTo(1.735, 9)
    expect(q(r, 'bande-joint') * 150).toBeCloseTo(34.7, 9)
  })

  it('bande : 3,33 ml par m² en 2 plaques par face (la plaque intérieure n’est pas bandée)', () => {
    // 10 m² × 2 faces × 1,665 = 33,3 m (avant : 1,4 × 40 m² de plaques = 56 m)
    const r = cloison({ peaux: '2' })
    expect(BANDE_2_PEAUX).toBeCloseTo(1.665, 9)
    expect(q(r, 'bande-joint') * 150).toBeCloseTo(33.3, 9)
  })

  it('enduit en poudre : 0,35 kg par m² de face, plaques intérieures non comptées', () => {
    // 10 m² × 2 faces × 0,35 = 7 kg (sac de 25 kg) ; 2 peaux : même valeur
    expect(ENDUIT_POUDRE_KG).toBe(0.35)
    expect(q(cloison(), 'enduit-poudre') * 25).toBeCloseTo(7, 9)
    expect(q(cloison({ peaux: '2' }), 'enduit-poudre') * 25).toBeCloseTo(7, 9)
    // une seule face : moitié
    expect(q(cloison({ faces: '1' }), 'enduit-poudre') * 25).toBeCloseTo(3.5, 9)
  })

  it('ouvertures retirées comme avant, et bande et enduit suivent la surface de parement', () => {
    // porte de 1,7 m² : (10 − 1,7) × 2 × 0,35 = 5,81 kg
    const r = cloison({ ouvertures: { ...OUVERTURES_DEFAUT, portes: 1 } })
    expect(q(r, 'enduit-poudre') * 25).toBeCloseTo(5.81, 9)
  })

  it('note courte sur les chutes autour des ouvertures, seulement s’il y en a', () => {
    // entraxe 0,40 : loin de la limite de hauteur (2,80 m), seule la note des ouvertures peut s'afficher
    expect(cloison({ entraxe: '0.4' }).notes ?? []).toEqual([])
    const n = cloison({ entraxe: '0.4', ouvertures: { ...OUVERTURES_DEFAUT, fenetres: 1 } }).notes ?? []
    expect(n).toHaveLength(1)
    expect(n[0]).toMatch(/20 cm/)
    expect(n[0]).toMatch(/chutes/)
  })

  it('au-delà de 3 m : note sur les joints horizontaux non comptés', () => {
    expect((cloison({ hauteur: 3.2, peaux: '2', doubler: true }).notes ?? []).some((x) => /3 m/.test(x))).toBe(true)
  })

  it('rail : aucun rail ajouté pour une porte (rail bas interrompu, rail en imposte)', () => {
    const sans = cloison()
    const avec = cloison({ ouvertures: { ...OUVERTURES_DEFAUT, portes: 2 } })
    expect(q(avec, 'rail-r48')).toBeCloseTo(q(sans, 'rail-r48'), 9)
  })

  it('les anciens travaux sont signalés : version des calculs 2 ou plus', () => {
    expect(VERSION_CALCULS).toBeGreaterThanOrEqual(2)
  })

  it('sources : lien, date, conditions et exclusions des nouvelles valeurs', () => {
    for (const id of ['bande-cloison', 'enduit-cloison', 'rail-huisserie', 'joints-huisserie']) {
      const s = SOURCES_FORMULES.find((x) => x.id === id)!
      expect(s, id).toBeTruthy()
      expect(s.lien, id).toMatch(/^https:\/\//)
      expect(s.date, id).toBe('2026-12-01')
      expect(s.exclusions, id).toBeTruthy()
    }
  })
})

describe('Marge pour imprévus incluse dans les totaux du chantier', () => {
  const chantier: Chantier = {
    id: 'c', nom: 'Maison', creeLe: '2026-12-01T10:00:00Z',
    pieces: [{ id: 'p', nom: 'Salon', travaux: [{ id: 't', categorie: 'carrelage', entrees: { longueur: 4, largeur: 3 } }] }],
  }
  const prix = PRIX_DEFAUT

  it('totaux : matériaux, marge à part et total avec marge', () => {
    const sans = totauxChantier(chantier, PERTES_DEFAUT, prix)
    expect(sans.pourcent).toBe(0)
    expect(sans.total).toBe(sans.materiaux)
    const t = totauxChantier({ ...chantier, margeImprevus: 10 }, PERTES_DEFAUT, prix)
    expect(t.materiaux).toBe(devisGlobal(chantier, PERTES_DEFAUT, prix).total)
    expect(t.marge).toBeCloseTo(t.materiaux * 0.1, 2)
    expect(t.total).toBeCloseTo(t.materiaux + t.marge, 2)
  })

  it('accueil et dépenses : le prévu du chantier comprend la marge ; les pièces non', () => {
    const c = { ...chantier, margeImprevus: 10 }
    const r = resumeChantier(c, PERTES_DEFAUT, prix)
    expect(r.budget).toBe(r.totaux.total)
    const b = bilanDepenses(c, PERTES_DEFAUT, prix)
    expect(b.total.prevu).toBe(b.totaux.total)
    expect(b.pieces[0].prevu).toBe(totalPiece(c.pieces[0], PERTES_DEFAUT, prix))
  })
})

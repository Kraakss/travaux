import { describe, it, expect } from 'vitest'
import { calculerPlafond, ENDUIT_PLAFOND_KG, fichePlafond } from './plafond'
import { BANDE_DOUBLAGE_OSSATURE, calculerDoublageOssature, ficheDoublageOssature } from './doublage'
import { PERTES_DEFAUT, type Resultat } from './commun'
import { VERSION_CALCULS } from './versions'
import { SOURCES_FORMULES } from '../data/sources-formules'

const q = (r: Resultat, id: string) => r.lignes.find((l) => l.materiauId === id)?.quantite ?? 0

describe('Doublage sur ossature : bande 1,73 ml/m² (SNIP fiche n° 18)', () => {
  it('mur 4 × 2,5 m : 10 m² × 1,73 = 17,3 m de bande, soit 17,3 / 150 rouleau', () => {
    const r = calculerDoublageOssature({ ...ficheDoublageOssature.defauts(), longueur: 4, hauteur: 2.5 }, PERTES_DEFAUT)
    expect(BANDE_DOUBLAGE_OSSATURE).toBe(1.73)
    expect(q(r, 'bande-joint') * 150).toBeCloseTo(17.3, 9)
  })
})

describe('Plafond placo : enduit 0,35 kg/m² en poudre, 0,45 en pâte (SNIP fiche n° 18)', () => {
  const plafond = (enduit: string) => calculerPlafond({ ...fichePlafond.defauts(), longueur: 5, largeur: 4, enduit }, PERTES_DEFAUT)
  it('plafond 5 × 4 m en poudre : 20 × 0,35 = 7 kg, soit 7 / 25 sac', () => {
    expect(ENDUIT_PLAFOND_KG.poudre).toBe(0.35)
    expect(q(plafond('poudre'), 'enduit-poudre') * 25).toBeCloseTo(7, 9)
  })
  it('plafond 5 × 4 m en pâte : 20 × 0,45 = 9 kg, soit 9 / 25 seau', () => {
    expect(q(plafond('pate'), 'enduit-pate') * 25).toBeCloseTo(9, 9)
  })
})

describe('Sources et version des calculs', () => {
  it('lien SNIP, date du 03/12/2026, version 4', () => {
    for (const id of ['bande-doublage-ossature', 'enduit']) {
      const s = SOURCES_FORMULES.find((x) => x.id === id)!
      expect(s.lien, id).toMatch(/SNIP-FICHE-CONSEIL-18/)
      expect(s.date, id).toBe('2026-12-03')
    }
    expect(VERSION_CALCULS).toBe(4)
  })
})

import { describe, it, expect } from 'vitest'
import { BANDE_PLAFOND, calculerPlafond, fichePlafond } from './plafond'
import { calculerCloison, ficheCloison } from './cloison'
import { calculerCarrelage, ficheCarrelage, RESERVE_CARRELAGE } from './carrelage'
import { calculerCarrelageMural, ficheCarrelageMural } from './carrelageMural'
import { PERTES_DEFAUT, type Resultat } from './commun'
import { VERSION_CALCULS } from './versions'
import { SOURCES_FORMULES } from '../data/sources-formules'

const q = (r: Resultat, id: string) => r.lignes.find((l) => l.materiauId === id)?.quantite ?? 0
const NOTE_HAUTEUR = 'Selon le système, la hauteur maximale peut être plus basse : vérifiez la notice du fabricant.'

describe('Plafond placo : bande 1,58 ml/m² (SNIP fiche n° 18)', () => {
  it('plafond 5 × 5 m : 25 × 1,58 = 39,5 m, soit 39,5 / 150 rouleau', () => {
    const r = calculerPlafond({ ...fichePlafond.defauts(), longueur: 5, largeur: 5 }, PERTES_DEFAUT)
    expect(BANDE_PLAFOND).toBe(1.58)
    expect(q(r, 'bande-joint')).toBeCloseTo(39.5 / 150, 9)
  })
  it('source liée et datée, version des calculs 3', () => {
    const s = SOURCES_FORMULES.find((x) => x.id === 'bande-14')!
    expect(s.valeur).toMatch(/1,58/)
    expect(s.lien).toMatch(/^https:\/\//)
    expect(s.date).toBe('2026-12-02')
    expect(VERSION_CALCULS).toBeGreaterThanOrEqual(3)
  })
})

describe('Cloison placo : note sur la hauteur maximale', () => {
  const cloison = (hauteur: number) => calculerCloison({ ...ficheCloison.defauts(), longueur: 4, hauteur }, PERTES_DEFAUT)
  it('affichée à moins de 10 cm de la limite (2,50 m en entraxe 0,60) et au-dessus', () => {
    expect(cloison(2.45).notes).toContain(NOTE_HAUTEUR)
    expect(cloison(2.7).notes).toContain(NOTE_HAUTEUR)
  })
  it('absente loin de la limite', () => {
    expect(cloison(2.3).notes).not.toContain(NOTE_HAUTEUR)
  })
})

describe('Carrelage : conseil de réserve du fabricant (quantités inchangées)', () => {
  it('affiché sur le carrelage sol et mural', () => {
    const sol = calculerCarrelage({ ...ficheCarrelage.defauts(), longueur: 4, largeur: 3 }, PERTES_DEFAUT)
    const mur = calculerCarrelageMural({ ...ficheCarrelageMural.defauts(), longueur: 3, hauteur: 2 }, PERTES_DEFAUT)
    expect(sol.notes).toContain(RESERVE_CARRELAGE)
    expect(mur.notes).toContain(RESERVE_CARRELAGE)
    expect(RESERVE_CARRELAGE).toMatch(/5 à 10 %.*Keope.*02\/12\/2026/)
  })
})

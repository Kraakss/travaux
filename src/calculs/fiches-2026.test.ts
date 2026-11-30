import { describe, it, expect } from 'vitest'
import { PERTES_DEFAUT, type Resultat } from './commun'
import { calculerLissage, calculerToile, ficheLissage, ficheToile } from './finitions'
import { calculerCloture, calculerPaves, calculerSaturateur, ficheCloture, fichePaves, ficheSaturateur } from './amenagements'
import { FICHES } from './index'
import { FIABILITE } from './fiabilite'
import { SOURCES_FORMULES } from '../data/sources-formules'
import { MATERIAUX_PAR_ID } from '../data/materiaux'

const q = (r: Resultat, id: string) => r.lignes.find((l) => l.materiauId === id)?.quantite ?? 0
const sans = { ...PERTES_DEFAUT, peinture: 0, maconnerie: 0 }

describe('Fiches du 30/11/2026', () => {
  it('enduit de lissage : 0,25 kg/m² par passe (Bostik), seaux de 5 kg', () => {
    // pièce 4 × 3 × 2,5 sans ouverture : murs 35 m² ; 2 passes : 35 × 2 × 0,25 = 17,5 kg = 3,5 seaux
    const r = calculerLissage({ ...ficheLissage.defauts(), longueur: 4, largeur: 3, passes: 2 }, sans)
    expect(q(r, 'enduit-lissage-5kg')).toBeCloseTo(3.5, 9)
    const plafond = calculerLissage({ ...ficheLissage.defauts(), longueur: 4, largeur: 3, plafond: true }, sans)
    expect(q(plafond, 'enduit-lissage-5kg')).toBeCloseTo(((35 + 12) * 0.25) / 5, 9)
  })

  it('toile de verre : rouleaux de 25 m², colle 0,2 kg/m² (Bostik)', () => {
    const r = calculerToile({ ...ficheToile.defauts(), longueur: 4, largeur: 3 }, sans) // 35 m²
    expect(q(r, 'toile-verre-25')).toBeCloseTo(35 / 25, 9)
    expect(q(r, 'colle-toile-verre-5kg')).toBeCloseTo((35 * 0.2) / 5, 9)
    expect(calculerToile({ ...ficheToile.defauts(), longueur: 4, largeur: 3, surfaceRouleau: 0 }, sans).avertissements).toHaveLength(1)
  })

  it('clôture : panneaux de 2,02 m, poteaux = panneaux + 1 + angles, colliers selon la hauteur', () => {
    const r = calculerCloture({ ...ficheCloture.defauts(), longueur: 20, angles: 1, hauteur: '1.93' })
    expect(q(r, 'panneau-rigide')).toBe(10) // 20 / 2,02 = 9,9 → 10
    expect(q(r, 'poteau-cloture')).toBe(12)
    expect(q(r, 'collier-cloture')).toBe(48)
    const beton = 12 * Math.PI * 0.15 * 0.15 * 0.4
    expect(r.infos.find((i) => i.cle === 'beton')?.valeur).toBeCloseTo(beton, 9)
    expect(q(r, 'ciment')).toBeCloseTo((beton * 350) / 35, 9)
    expect(q(calculerCloture({ ...ficheCloture.defauts(), longueur: 10, hauteur: '1.23' }), 'collier-cloture')).toBe(6 * 2)
  })

  it('pavés : lit de sable de 3 cm (CERIB), alerte hors 2 à 4 cm', () => {
    const r = calculerPaves({ ...fichePaves.defauts(), longueur: 5, largeur: 4 }, sans)
    expect(q(r, 'paves-beton')).toBeCloseTo(20, 9)
    expect(q(r, 'sable')).toBeCloseTo(0.6, 9)
    expect(r.avertissements).toEqual([])
    expect(calculerPaves({ ...fichePaves.defauts(), longueur: 5, largeur: 4, lit: 6 }, sans).avertissements).toHaveLength(1)
  })

  it('saturateur : 14 m²/L par couche, 2 couches (Tollens), pots de 0,75 L', () => {
    const r = calculerSaturateur({ ...ficheSaturateur.defauts(), longueur: 7, largeur: 3 }, sans) // 21 m² × 2 / 14 = 3 L
    expect(q(r, 'saturateur-075l')).toBeCloseTo(3 / 0.75, 9)
  })

  it('chaque nouvelle fiche : listée, niveau de fiabilité, source avec lien https et date, matériaux connus', () => {
    const ids = ['enduit-lissage', 'toile-de-verre', 'cloture-rigide', 'paves-sable', 'saturateur-bois']
    for (const id of ids) {
      const f = FICHES.find((x) => x.id === id)
      expect(f, id).toBeDefined()
      expect(FIABILITE[id], id).toBeDefined()
      for (const m of f!.materiaux) expect(MATERIAUX_PAR_ID[m], m).toBeDefined()
    }
    for (const sid of ['lissage', 'toile-colle', 'toile-rouleau', 'cloture', 'paves', 'saturateur']) {
      const s = SOURCES_FORMULES.find((x) => x.id === sid)!
      expect(s.lien, sid).toMatch(/^https:\/\//)
      expect(s.date, sid).toBe('2026-11-30')
    }
    // prix sans valeur trouvée en source : estimés et vides, jamais inventés
    for (const m of ['enduit-lissage-5kg', 'colle-toile-verre-5kg', 'panneau-rigide', 'poteau-cloture', 'collier-cloture', 'paves-beton']) {
      expect(MATERIAUX_PAR_ID[m].statut).toBe('estime')
      expect(MATERIAUX_PAR_ID[m].prix).toBe(0)
    }
  })
})

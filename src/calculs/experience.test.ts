import { describe, it, expect } from 'vitest'
import { devisGlobal, resteAAcheter, resumeChantier, resumeCourses, type Chantier } from './chantier'
import { decompte, datePrix, materiauDeLigne } from './decompte'
import { PERTES_DEFAUT } from './commun'
import { fichePlafond } from './plafond'
import { exporterDonnees, lireSauvegarde, etatVide } from './donnees'

const chantier: Chantier = {
  id: 'c', nom: 'Maison', creeLe: '2026-11-30',
  pieces: [{ id: 'p', nom: 'Salon', travaux: [{ id: 't', categorie: 'plafond-placo', entrees: { longueur: 4, largeur: 3 } }] }],
}

describe('Phase 4 : liste de courses et tableau de bord', () => {
  it('stock déduit des achats, jamais négatif', () => {
    expect(resteAAcheter(5, 2)).toBe(3)
    expect(resteAAcheter(5, 8)).toBe(0)
    expect(resteAAcheter(5, -1)).toBe(5)
    expect(resteAAcheter(5)).toBe(5)
  })

  it('reste à acheter : ni cochées, ni couvertes par le stock', () => {
    const lignes = devisGlobal(chantier, PERTES_DEFAUT, {}).familles.flatMap((f) => f.lignes)
    const [a, b] = lignes
    const tout = resumeCourses(lignes, {})
    expect(tout.restants).toBe(lignes.length)
    const r = resumeCourses(lignes, { coches: [a.cle], stock: { [b.cle]: b.quantite } })
    expect(r.restants).toBe(lignes.length - 2)
    expect(r.montant).toBeCloseTo(tout.montant - a.total - b.total, 2)
    const partiel = resumeCourses(lignes, { stock: { [a.cle]: 1 } })
    expect(partiel.montant).toBeCloseTo(tout.montant - a.prixUnitaire, 2)
  })

  it('accueil : budget estimé, dépensé, articles restants', () => {
    const r = resumeChantier({ ...chantier, depenses: [{ id: 'd', date: '2026-11-30', libelle: 'Plaques', magasin: 'BD', montant: 40 }] }, PERTES_DEFAUT, {})
    expect(r.budget).toBe(devisGlobal(chantier, PERTES_DEFAUT, {}).total)
    expect(r.depense).toBe(40)
    expect(r.restants).toBeGreaterThan(0)
  })

  it('sauvegarde : le stock est relu ; un stock négatif est refusé', () => {
    const etat = { ...etatVide(7), chantiers: [{ ...chantier, stock: { 'vis-25|1': 1 } }] }
    const lu = lireSauvegarde(exporterDonnees(etat), 7)
    expect(lu.ok && lu.etat.chantiers[0].stock).toEqual({ 'vis-25|1': 1 })
    const abime = { ...etatVide(7), chantiers: [{ ...chantier, stock: { x: -2 } }] }
    expect(lireSauvegarde(exporterDonnees(abime), 7).ok).toBe(false)
  })
})

describe('Phase 4 : résultat décomposé', () => {
  it('besoin calculé ≤ avec marge ≤ à acheter ; surplus = à acheter − avec marge', () => {
    const d = decompte(fichePlafond, { ...fichePlafond.defauts(), longueur: 4, largeur: 3 }, PERTES_DEFAUT, {})
    expect(d.marge).toBe(PERTES_DEFAUT.placo)
    const lignes = d.devis.familles.flatMap((f) => f.lignes)
    expect(Object.keys(d.lignes).length).toBeGreaterThan(0)
    for (const l of lignes) {
      const x = d.lignes[l.cle]
      if (!x) continue
      expect(x.besoin, l.cle).toBeLessThanOrEqual(x.avecMarge + 1e-9)
      expect(x.avecMarge, l.cle).toBeLessThanOrEqual(l.quantite + 1e-9)
      expect(x.surplus, l.cle).toBeCloseTo(l.quantite - x.avecMarge, 9)
    }
    const plaque = lignes.find((l) => l.cle.startsWith('plaque-'))!
    expect(d.lignes[plaque.cle].besoin).toBeLessThan(d.lignes[plaque.cle].avecMarge)
  })

  it('date du prix : votre prix, sinon le relevé ; rien pour un estimé', () => {
    expect(materiauDeLigne('vis-25|1')).toBe('vis-25')
    expect(materiauDeLigne('peinture-murs:peinture-murs-10l')).toBe('peinture-murs-10l')
    expect(datePrix('ciment', { ciment: { valeur: 8, modifieLe: '2026-12-02T10:00:00Z', source: 'utilisateur' } })).toBe('2026-12-02')
    expect(datePrix('ciment', {})).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(datePrix('eclisse-f530', {})).toBeNull()
  })
})

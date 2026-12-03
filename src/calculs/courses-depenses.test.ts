import { describe, it, expect } from 'vitest'
import { achatCoche, bilanDepenses, devisGlobal, ecartBudget, type Chantier } from './chantier'
import { PERTES_DEFAUT } from './commun'

// Courses et dépenses réunies : bilanDepenses est la seule source du « dépensé »
const base: Chantier = {
  id: 'c', nom: 'Maison', creeLe: '', margeImprevus: 10,
  pieces: [{ id: 's', nom: 'Salon', travaux: [{ id: 't', categorie: 'carrelage', entrees: { longueur: 4, largeur: 3 } }] }],
}
const lignes = devisGlobal(base, PERTES_DEFAUT, {}).familles.flatMap((f) => f.lignes)
const l = lignes[0]
const estime = Math.round(l.quantite * l.prixUnitaire * 100) / 100
const bilan = (c: Partial<Chantier>) => bilanDepenses({ ...base, ...c }, PERTES_DEFAUT, {})

describe('Dépensé : liste de courses et autres achats', () => {
  it('coché sans prix : compte au prix estimé de la ligne (« ≈ »)', () => {
    const b = bilan({ coches: [l.cle] })
    expect(achatCoche(l, {})).toEqual({ montant: estime, estime: true })
    expect(b.courses).toEqual({ paye: 0, estime, nbEstimes: 1 })
    expect(b.total.depense).toBe(estime)
  })
  it('coché sans prix, stock déduit : seul ce qui restait à acheter compte', () => {
    expect(achatCoche(l, { stock: { [l.cle]: 1 } }).montant).toBeCloseTo((l.quantite - 1) * l.prixUnitaire, 2)
  })
  it('coché avec prix : le prix saisi remplace l’estimation', () => {
    const b = bilan({ coches: [l.cle], payes: { [l.cle]: 12.5 } })
    expect(b.courses).toEqual({ paye: 12.5, estime: 0, nbEstimes: 0 })
    expect(b.total.depense).toBe(12.5)
  })
  it('décoché : rien n’est compté, même avec un prix noté (gardé si on recoche)', () => {
    const b = bilan({ coches: [], payes: { [l.cle]: 12.5 } })
    expect(b.total.depense).toBe(0)
  })
  it('autre achat : ajouté au dépensé, à sa pièce ou « sans pièce »', () => {
    const b = bilan({
      coches: [l.cle], payes: { [l.cle]: 10 },
      depenses: [
        { id: 'd1', date: '2026-12-03', libelle: 'Outils', magasin: 'BD', montant: 30 },
        { id: 'd2', date: '2026-12-03', libelle: 'Colle', magasin: 'BD', montant: 20, pieceId: 's' },
      ],
    })
    expect(b.pieces[0].depense).toBe(20)
    expect(b.horsPiece.depense).toBe(40)
    expect(b.total.depense).toBe(60)
  })
  it('dépassement : prévu = total marge comprise, écart positif au-delà', () => {
    const b = bilan({ depenses: [{ id: 'd', date: '2026-12-03', libelle: 'Tout', magasin: 'BD', montant: 10000 }] })
    expect(b.total.prevu).toBe(b.totaux.total)
    expect(b.totaux.total).toBeGreaterThan(b.totaux.materiaux)
    const e = ecartBudget(b.total.prevu, b.total.depense)
    expect(e.euros).toBeGreaterThan(0)
    expect(e.pourcent).toBeGreaterThan(0)
  })
})

describe('Écart lisible (jauges et PDF)', () => {
  it('sous le budget : reste et part du budget utilisée', async () => {
    const { texteEcart } = await import('./chantier')
    expect(texteEcart(200, 50)).toEqual({ texte: 'Reste 150,00 € · 25 % du budget utilisé', depasse: false })
  })
  it('au-delà : dépassement et part du budget', async () => {
    const { texteEcart } = await import('./chantier')
    expect(texteEcart(200, 230)).toEqual({ texte: 'Dépassement de 30,00 € · 115 % du budget', depasse: true })
  })
  it('prévu nul : pas de pourcentage', async () => {
    const { texteEcart } = await import('./chantier')
    expect(texteEcart(0, 0).texte).toBe('Reste 0,00 €')
  })
})

import { describe, it, expect } from 'vitest'
import { ajouterHistorique, controlerOffre, extraireOffre, extrairePrix, mediane, memeDiagnostic, variationSuspecte } from './maj-prix.mjs'

describe('Script de mise à jour des prix', () => {
  it('variation de plus de 25 % : à vérifier, pas appliquée', () => {
    expect(variationSuspecte(10, 12.5)).toBe(false)
    expect(variationSuspecte(10, 12.6)).toBe(true)
    expect(variationSuspecte(10, 7.4)).toBe(true)
    expect(variationSuspecte(0, 5)).toBe(false)
  })
  it('historique : ajoute seulement si le prix change, garde les 12 derniers', () => {
    let h = {}
    h = ajouterHistorique(h, 'ciment', '2026-11-01', 9.5)
    h = ajouterHistorique(h, 'ciment', '2026-11-08', 9.5)
    expect(h.ciment).toEqual([{ date: '2026-11-01', prix: 9.5 }])
    h = ajouterHistorique(h, 'ciment', '2026-11-15', 9.9)
    expect(h.ciment.map((x) => x.prix)).toEqual([9.5, 9.9])
    for (let i = 0; i < 20; i++) h = ajouterHistorique(h, 'sable', `2026-01-${String(i + 1).padStart(2, '0')}`, i + 1)
    expect(h.sable).toHaveLength(12)
    expect(h.sable[11].prix).toBe(20)
  })
  it('lit le prix JSON-LD d’une fiche produit, refuse plusieurs prix différents', () => {
    const page = (offres) => `<script type="application/ld+json">${JSON.stringify({ '@type': 'Product', offers: offres })}</script>`
    expect(extrairePrix(page({ price: '51.90' }))).toBe(51.9)
    expect(extrairePrix(page([{ price: 10 }, { price: 12 }]))).toBeNull()
  })
  it('diagnostic : seules les dates changent → identique (pas de publication) ; un échec en plus → différent', () => {
    const echec = (date, lu) => ({ id: 'ciment', produit: 'Ciment', url: 'https://x', raison: 'accès refusé (HTTP 403)', date, lu })
    const a = { version: 7, verifieLe: '2026-12-07T05:20:00Z', lus: 0, echecs: [echec('2026-12-07', '2026-12-07T05:20:00Z')], aVerifier: [] }
    const b = { ...a, verifieLe: '2026-12-14T05:21:00Z', echecs: [echec('2026-12-14', '2026-12-14T05:21:00Z')] }
    expect(memeDiagnostic(a, b)).toBe(true)
    expect(memeDiagnostic(a, { ...b, echecs: [...b.echecs, { ...echec('2026-12-14'), id: 'sable' }] })).toBe(false)
    expect(memeDiagnostic(a, { ...b, lus: 3 })).toBe(false)
    expect(memeDiagnostic(null, b)).toBe(false)
  })
  it('médiane des produits comparables, jamais la moyenne', () => {
    expect(mediane([10, 50, 12])).toBe(12)
    expect(mediane([10, 12])).toBe(11)
    expect(mediane([7.95])).toBe(7.95)
    expect(mediane([])).toBeNull()
  })
  it('contrôles : devise EUR, prix normal ou promotion, unité de vente', () => {
    const page = (offre, unite = 'La pièce') =>
      `<p>7€95 TTC/${unite}</p><script type="application/ld+json">${JSON.stringify({ '@type': 'Product', offers: offre })}</script>`
    const normal = extraireOffre(page({ price: 7.95, priceCurrency: 'EUR' }))
    expect(normal).toEqual({ prix: 7.95, devise: 'EUR', promo: false, unite: 'La pièce' })
    expect(controlerOffre(normal, {})).toEqual({})
    expect(controlerOffre(extraireOffre(page({ price: 7.95, priceCurrency: 'CHF' })), {}).echec).toMatch(/devise CHF/)
    const promo = extraireOffre(page({ price: 6, priceCurrency: 'EUR', priceSpecification: { priceType: 'https://schema.org/StrikethroughPrice', price: 7.95 } }))
    expect(controlerOffre(promo, {}).aVerifier).toMatch(/promotion/)
    expect(controlerOffre(extraireOffre(page({ price: 7.95 }, 'Le M2')), { unite: 'La pièce' }).aVerifier).toMatch(/unité/)
  })
})

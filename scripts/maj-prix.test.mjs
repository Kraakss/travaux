import { describe, it, expect } from 'vitest'
import { ajouterHistorique, extrairePrix, variationSuspecte } from './maj-prix.mjs'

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
})

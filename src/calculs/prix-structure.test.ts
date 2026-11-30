import { describe, it, expect } from 'vitest'
import { lireDiagnostic } from './prix'
import { MATERIAUX_PAR_ID } from '../data/materiaux'
import { normaliserEtat } from './donnees'

const signalement = (id: string, url = 'https://www.bricodepot.fr/p/1') => ({
  id, produit: 'Ciment', url, ancien: 9.3, nouveau: 12.9, variation: '39 %', raison: 'variation de plus de 25 %', date: '2026-12-07',
})

describe('Phase 3 : structure des prix', () => {
  it('liste « à vérifier » du script lue par l’appli ; prix de l’utilisateur et entrées invalides écartés', () => {
    const connus = new Set(['ciment', 'sable'])
    const d = lireDiagnostic(
      {
        verifieLe: '2026-12-07T05:20:00Z',
        echecs: [{ id: 'sable', produit: 'Sable', url: 'https://x', raison: 'accès refusé (HTTP 403)', date: '2026-12-07' }],
        aVerifier: [signalement('ciment'), signalement('sable'), signalement('inconnu'), signalement('ciment', 'javascript:alert(1)'), { id: 'ciment' }],
      },
      { sable: { valeur: 70, modifieLe: '2026-12-01', source: 'utilisateur' } },
      connus,
    )
    expect(d?.aVerifier.map((s) => s.id)).toEqual(['ciment'])
    expect(d?.echecs).toHaveLength(1)
  })

  it('ancien prix.json (misAJour, aVerifier) accepté ; contenu illisible refusé', () => {
    expect(lireDiagnostic({ misAJour: '2026-11-29T23:39:45Z', prix: {}, aVerifier: [] }, {}, new Set())?.verifieLe).toBe('2026-11-29T23:39:45Z')
    expect(lireDiagnostic('oups', {}, new Set())).toBeNull()
    expect(lireDiagnostic({}, {}, new Set())).toBeNull()
  })

  it('prix de référence : médiane de 3 produits ou un seul produit affiché comme tel', () => {
    expect(MATERIAUX_PAR_ID['carrelage-m2'].comparables).toBeGreaterThanOrEqual(3)
    expect(MATERIAUX_PAR_ID['ciment'].comparables).toBe(1)
  })

  it('prix magasin : le magasin saisi est gardé à la relecture', () => {
    const e = normaliserEtat({ chantiers: [], prix: { ciment: { valeur: 8.2, modifieLe: '2026-11-30', source: 'utilisateur', magasin: 'Brico Dépôt Artigues' } } }, 7)
    expect(e.prix.ciment.magasin).toBe('Brico Dépôt Artigues')
  })
})

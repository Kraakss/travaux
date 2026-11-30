import { describe, it, expect } from 'vitest'
import { chargerEtat, enregistrerEtat, etatVide, CLE_ETAT, CLE_PRECEDENT, CLE_SECOURS } from './donnees'
import { brouillonAProposer, cleBrouillon, lireBrouillon, saisieEnCours } from './brouillon'

/** Faux stockage du navigateur ; `plein` : setItem refuse comme un localStorage saturé */
function faux(depart: Record<string, string> = {}, plein = false) {
  const m = new Map(Object.entries(depart))
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (plein) throw new DOMException('quota', 'QuotaExceededError')
      m.set(k, v)
    },
  }
}
const etatAvec = (nom: string) => JSON.stringify({ ...etatVide(7), chantiers: [{ id: 'c1', nom, creeLe: '2026-11-30', pieces: [] }] })

describe('Phase 1 : sécurité des données', () => {
  it('enregistrement refusé (stockage plein) : renvoie false au lieu de l’ignorer', () => {
    expect(enregistrerEtat(faux(), etatVide(7))).toBe(true)
    expect(enregistrerEtat(faux({}, true), etatVide(7))).toBe(false)
  })

  it('état lisible : chargé, et copié comme « dernière copie valide »', () => {
    const s = faux({ [CLE_ETAT]: etatAvec('Maison') })
    const r = chargerEtat(s, 7)
    expect(r.incident).toBeNull()
    expect(r.etat.chantiers[0].nom).toBe('Maison')
    expect(s.m.get(CLE_PRECEDENT)).toBe(etatAvec('Maison'))
  })

  it('JSON illisible : copie brute gardée, dernière copie valide reprise', () => {
    const s = faux({ [CLE_ETAT]: '{"chantiers":[{"id":', [CLE_PRECEDENT]: etatAvec('Hier') })
    const r = chargerEtat(s, 7)
    expect(r.incident).toBe('restaure')
    expect(r.etat.chantiers[0].nom).toBe('Hier')
    expect(s.m.get(CLE_SECOURS)).toBe('{"chantiers":[{"id":')
  })

  it('JSON illisible sans copie valide : état vide signalé, données brutes conservées', () => {
    const s = faux({ [CLE_ETAT]: 'n’importe quoi' })
    const r = chargerEtat(s, 7)
    expect(r.incident).toBe('illisible')
    expect(r.etat.chantiers).toEqual([])
    expect(s.m.get(CLE_SECOURS)).toBe('n’importe quoi')
  })

  it('JSON valide mais sans liste de chantiers : traité comme abîmé (pas de remise à zéro silencieuse)', () => {
    const s = faux({ [CLE_ETAT]: '{"chantiers":"oups"}' })
    expect(chargerEtat(s, 7).incident).toBe('illisible')
    expect(s.m.get(CLE_SECOURS)).toBe('{"chantiers":"oups"}')
  })

  it('premier lancement : aucun incident', () => {
    expect(chargerEtat(faux(), 7)).toEqual({ etat: etatVide(7), incident: null })
  })

  it('brouillon : proposé seulement pour le même travail et s’il diffère de l’affichage', () => {
    const cle = cleBrouillon('c', 'p', undefined, 'peinture')
    expect(cle).not.toBe(cleBrouillon('c', 'p', 't1', 'peinture'))
    const b = lireBrouillon(JSON.stringify({ cle, entrees: { longueur: 4 }, liens: [], le: '2026-11-30T10:00:00Z' }))
    expect(brouillonAProposer(b, cle, { longueur: 3 })).toEqual(b)
    expect(brouillonAProposer(b, cle, { longueur: 4 })).toBeNull()
    expect(brouillonAProposer(b, cleBrouillon('c', 'p', undefined, 'carrelage'), { longueur: 3 })).toBeNull()
    expect(lireBrouillon('{abîmé')).toBeNull()
    expect(lireBrouillon(JSON.stringify({ cle, entrees: null }))).toBeNull()
  })

  it('mise à jour de l’appli : jamais pendant la saisie d’un travail', () => {
    expect(saisieEnCours('/chantier/c/piece/p/nouveau/peinture')).toBe(true)
    expect(saisieEnCours('/chantier/c/piece/p/travail/t')).toBe(true)
    expect(saisieEnCours('/chantier/c/devis')).toBe(false)
    expect(saisieEnCours('/')).toBe(false)
  })
})

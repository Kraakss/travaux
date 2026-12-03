import { describe, it, expect } from 'vitest'
import { chargerEtat, etatVide, exporterDonnees, FORMAT_SAUVEGARDE, lireSauvegarde, type Stockage } from './donnees'

const chantier = (extra: object = {}) => ({
  id: 'c', nom: 'Maison', creeLe: '2026-01-01',
  pieces: [{ id: 'p', nom: 'Salon', travaux: [{ id: 't', categorie: 'peinture', entrees: { couches: 2 } }] }],
  ...extra,
})
const fichier = (format: number, c: object) => JSON.stringify({ appli: 'travaux', format, ...etatVide(7), chantiers: [c] })

describe('Sauvegardes : anciens fichiers lisibles, outils cochés ignorés', () => {
  it('le format reste 7', () => expect(FORMAT_SAUVEGARDE).toBe(7))

  it('fichiers des formats 3 à 7 lisibles', () => {
    for (const format of [3, 4, 5, 6, 7]) {
      const lu = lireSauvegarde(fichier(format, chantier()), 7)
      expect(lu.ok, `format ${format}`).toBe(true)
      expect(lu.ok && lu.etat.chantiers[0].pieces[0].travaux[0].entrees).toEqual({ couches: 2 })
    }
  })

  it('format 7 : outils cochés ignorés sans erreur (même abîmés), travail terminé gardé', () => {
    const termine = chantier({ pieces: [{ id: 'p', nom: 'Salon', travaux: [{ id: 't', categorie: 'peinture', entrees: {}, termine: true }] }] })
    for (const outilsPossedes of [['Niveau à bulle'], [3], 'oui']) {
      const lu = lireSauvegarde(fichier(7, { ...termine, outilsPossedes }), 7)
      expect(lu.ok).toBe(true)
      expect(lu.ok && lu.etat.chantiers[0]).toEqual(termine)
      // la donnée ne revient pas dans un nouvel export
      expect(lu.ok && exporterDonnees(lu.etat)).not.toContain('outilsPossedes')
    }
    expect(lireSauvegarde(fichier(7, { ...termine, pieces: [{ id: 'p', nom: 'P', travaux: [{ id: 't', categorie: 'peinture', entrees: {}, termine: 'oui' }] }] }), 7).ok).toBe(false)
  })

  it('données du navigateur : outils cochés ignorés aussi', () => {
    const s: Stockage = { getItem: () => JSON.stringify({ ...etatVide(7), chantiers: [chantier({ outilsPossedes: ['Truelle'] })] }), setItem: () => {} }
    const { etat, incident } = chargerEtat(s, 7)
    expect(incident).toBeNull()
    expect(etat.chantiers[0]).toEqual(chantier())
  })
})

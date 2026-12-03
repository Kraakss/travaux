import { describe, it, expect } from 'vitest'
import { outilsChantier, outilsDeFiche } from './outils'
import { FICHES } from './index'
import { OUTILS } from '../data/outils'
import type { Chantier } from './chantier'
import { exporterDonnees, lireSauvegarde, etatVide, FORMAT_SAUVEGARDE } from './donnees'

const travail = (id: string, categorie: string) => ({ id, categorie, entrees: {} })

describe('Outils de pose', () => {
  it('chaque fiche a sa liste ; une liste sourcée a un lien et une date', () => {
    for (const f of FICHES) {
      const o = OUTILS[f.id]
      expect(o, f.id).toBeTruthy()
      expect(o.outils.length, f.id).toBeGreaterThan(0)
      expect(new Set(o.outils).size, `${f.id} : doublon`).toBe(o.outils.length)
      if (o.source) {
        expect(o.source.lien, f.id).toMatch(/^https:\/\//)
        expect(o.source.date, f.id).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      }
    }
    expect(Object.keys(OUTILS).sort()).toEqual(FICHES.map((f) => f.id).sort())
  })

  it('chantier : fusion sans doublon, ordre d’apparition, travaux qui en ont besoin', () => {
    const c: Pick<Chantier, 'pieces'> = {
      pieces: [
        { id: 'a', nom: 'Salon', travaux: [travail('1', 'cloison-placo'), travail('2', 'peinture')] },
        { id: 'b', nom: 'Chambre', travaux: [travail('3', 'doublage-ossature'), travail('4', 'cloison-placo')] },
      ],
    }
    const l = outilsChantier(c)
    const noms = l.map((o) => o.nom)
    expect(new Set(noms).size).toBe(noms.length)
    // cloison et doublage sur ossature ont la même liste : chaque outil n'apparaît qu'une fois
    expect(noms).toEqual([...outilsDeFiche('cloison-placo').outils, ...outilsDeFiche('peinture').outils])
    expect(l.find((o) => o.nom === 'Cisaille à profilés')!.fiches).toEqual(['Cloison placo', 'Doublage sur ossature'])
  })

  it('chantier vide ou travail inconnu : aucune liste', () => {
    expect(outilsChantier({ pieces: [] })).toEqual([])
    expect(outilsChantier({ pieces: [{ id: 'a', nom: 'A', travaux: [travail('1', 'inconnu')] }] })).toEqual([])
  })
})

describe('Sauvegarde format 7 : outils possédés et travail terminé', () => {
  const chantier = {
    id: 'c', nom: 'M', creeLe: '', outilsPossedes: ['Niveau à bulle'],
    pieces: [{ id: 'p', nom: 'P', travaux: [{ id: 't', categorie: 'peinture', entrees: {}, termine: true }] }],
  }
  it('relue à l’identique ; un fichier format 6 (sans ces champs) reste lisible', () => {
    expect(FORMAT_SAUVEGARDE).toBe(7)
    const etat = { ...etatVide(7), chantiers: [chantier] }
    const lu = lireSauvegarde(exporterDonnees(etat), 7)
    expect(lu.ok && lu.etat.chantiers[0]).toEqual(chantier)
    const ancien = JSON.stringify({ appli: 'travaux', format: 6, ...etatVide(7), chantiers: [{ ...chantier, outilsPossedes: undefined, pieces: [{ id: 'p', nom: 'P', travaux: [] }] }] })
    expect(lireSauvegarde(ancien, 7).ok).toBe(true)
  })
  it('valeurs abîmées refusées', () => {
    const abime = (c: object) => lireSauvegarde(JSON.stringify({ appli: 'travaux', format: 7, ...etatVide(7), chantiers: [c] }), 7).ok
    expect(abime({ ...chantier, outilsPossedes: [3] })).toBe(false)
    expect(abime({ ...chantier, pieces: [{ id: 'p', nom: 'P', travaux: [{ id: 't', categorie: 'peinture', entrees: {}, termine: 'oui' }] }] })).toBe(false)
  })
})

import { describe, it, expect } from 'vitest'
import { FICHES } from './index'
import { FIABILITE } from './fiabilite'
import { PERTES_DEFAUT } from './commun'
import { dateEstimation, instantane, prixChanges, prixDuChantier, recalculer, VERSION_CALCULS } from './versions'
import { devisGlobal, type Chantier } from './chantier'
import { exporterDonnees, lireSauvegarde, etatVide, FORMAT_SAUVEGARDE } from './donnees'
import { prochaineVerification, SOURCES_FORMULES } from '../data/sources-formules'
import { PRIX_DEFAUT } from '../data/materiaux'

describe('Phase 2 : niveaux de fiabilité', () => {
  it('chaque fiche a un niveau ; électricité, plomberie et toiture demandent un professionnel', () => {
    for (const f of FICHES) expect(FIABILITE[f.id], f.id).toBeDefined()
    for (const id of ['electricite', 'plomberie', 'toiture-tuiles']) {
      expect(FIABILITE[id].niveau).toBe('pro')
      expect(FIABILITE[id].precision).toBeTruthy()
    }
  })
})

describe('Phase 2 : sources des calculs', () => {
  it('prochaine vérification : 1 an (vérifié) ou 6 mois (à confirmer)', () => {
    expect(prochaineVerification({ statut: 'verifie', date: '2026-11-30' })).toBe('2027-11-30')
    expect(prochaineVerification({ statut: 'a_confirmer', date: '2026-11-30' })).toBe('2027-05-30')
  })
  it('liens en https, seuil des 12 cm limité au terre-plein', () => {
    for (const s of SOURCES_FORMULES) if (s.lien) expect(s.lien, s.id).toMatch(/^https:\/\//)
    expect(SOURCES_FORMULES.find((s) => s.id === 'epaisseur-dalle')?.conditions).toMatch(/terre-plein/)
  })
})

const travail = (id: string, calcul?: ReturnType<typeof instantane>) => ({
  id,
  categorie: 'peinture',
  entrees: { longueur: 4, largeur: 3, hauteur: 2.5 },
  calcul,
})
const chantier = (travaux: ReturnType<typeof travail>[]): Chantier => ({
  id: 'c', nom: 'Maison', creeLe: '2026-11-30', pieces: [{ id: 'p', nom: 'Salon', travaux }],
})

describe('Phase 2 : versionnement des travaux', () => {
  const t0 = instantane(travail('t'), PERTES_DEFAUT, {}, 7, '2026-11-30T10:00:00Z')

  it('l’estimation garde la date, les versions et les prix des matériaux du travail', () => {
    expect(t0.versionCalculs).toBe(VERSION_CALCULS)
    expect(t0.versionPrix).toBe(7)
    expect(Object.keys(t0.prix).length).toBeGreaterThan(0)
    for (const [id, v] of Object.entries(t0.prix)) expect(v, id).toBe(PRIX_DEFAUT[id])
  })

  it('prix changé depuis l’estimation : détecté ; « Garder » conserve l’ancien prix, « Recalculer » prend le nouveau', () => {
    const id = Object.keys(t0.prix)[0]
    const nouveaux = { [id]: t0.prix[id] + 10 }
    const c = chantier([travail('t', t0)])
    expect(prixChanges(c, {})).toEqual([])
    expect(prixChanges(c, nouveaux)).toEqual([id])
    expect(prixDuChantier({ ...c, garderPrix: true }, nouveaux)[id]).toBe(t0.prix[id])
    const r = recalculer({ ...c, garderPrix: true }, PERTES_DEFAUT, nouveaux, 7, '2026-12-01T10:00:00Z')
    expect(r.garderPrix).toBeUndefined()
    expect(prixChanges(r, nouveaux)).toEqual([])
    expect(dateEstimation(r)).toBe('2026-12-01T10:00:00Z')
  })

  it('anciennes données sans estimation : calculées comme avant, sans bandeau', () => {
    const ancien = chantier([travail('t')])
    expect(prixChanges(ancien, { 'peinture-murs-10l': 1 })).toEqual([])
    expect(dateEstimation(ancien)).toBeNull()
    expect(prixDuChantier(ancien, { a: 1 })).toEqual({ a: 1 })
    expect(devisGlobal(ancien, PERTES_DEFAUT, {}).total).toBe(devisGlobal(chantier([travail('t', t0)]), PERTES_DEFAUT, {}).total)
  })

  it('sauvegarde version 6 : l’estimation est relue ; les fichiers version 3 et 4 restent acceptés', () => {
    expect(FORMAT_SAUVEGARDE).toBeGreaterThanOrEqual(6)
    const etat = { ...etatVide(7), chantiers: [chantier([travail('t', t0)])] }
    const lu = lireSauvegarde(exporterDonnees(etat), 7)
    expect(lu.ok && lu.etat.chantiers[0].pieces[0].travaux[0].calcul).toEqual(t0)
    const v3 = JSON.stringify({ appli: 'travaux', format: 3, ...etatVide(7), chantiers: [chantier([travail('t')])] })
    expect(lireSauvegarde(v3, 7).ok).toBe(true)
    const abime = JSON.stringify({ appli: 'travaux', format: 4, ...etatVide(7), chantiers: [chantier([{ ...travail('t'), calcul: 'oups' as never }])] })
    expect(lireSauvegarde(abime, 7).ok).toBe(false)
  })
})

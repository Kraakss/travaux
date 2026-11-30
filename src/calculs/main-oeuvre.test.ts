import { describe, it, expect } from 'vitest'
import { CADENCES, MAIN_OEUVRE_DEFAUT, lireReglagesMainOeuvre, mainOeuvreChantier, mainOeuvreTravail } from './mainOeuvre'
import { devisGlobal, type Chantier } from './chantier'
import { PERTES_DEFAUT } from './commun'
import { etatVide, exporterDonnees, lireSauvegarde, normaliserEtat, FORMAT_SAUVEGARDE } from './donnees'
import { SOURCES_FORMULES } from '../data/sources-formules'

const r = MAIN_OEUVRE_DEFAUT

describe('Phase 4 : main-d’œuvre indicative', () => {
  it('fourchette : cadence haute → coût bas, cadence basse → coût haut', () => {
    // carrelage 4 × 3 = 12 m² ; 7 à 8 m²/jour ; 7 h/jour ; 40 € HT/h ; TVA 10 % → 420 à 480 € HT = 462 à 528 € TTC
    const e = mainOeuvreTravail('carrelage', { longueur: 4, largeur: 3 }, r)
    expect(e.etat).toBe('estimee')
    if (e.etat !== 'estimee') return
    expect(e.heuresMin).toBeCloseTo((12 / 8) * 7, 9)
    expect(e.heuresMax).toBeCloseTo((12 / 7) * 7, 9)
    expect(e.min).toBeCloseTo(462, 2)
    expect(e.max).toBeCloseTo(528, 2)
    expect(e.cadenceEstimee).toBe(false) // lue telle quelle (Saint-Gobain)
    // cadence et taux modifiés par l'utilisateur, TVA à 20 %
    const perso = mainOeuvreTravail('carrelage', { longueur: 4, largeur: 3 }, { ...r, taux: 50, tva: 20, cadences: { carrelage: { min: 4, max: 6 } } })
    expect(perso.etat === 'estimee' && [perso.min, perso.max]).toEqual([840, 1260])
  })

  it('peinture : 0,5 à 1 pièce par jour ; plafond placo selon la surface', () => {
    const p = mainOeuvreTravail('peinture', { longueur: 4, largeur: 3 }, r)
    expect(p.etat === 'estimee' && [p.heuresMin, p.heuresMax]).toEqual([7, 14])
    expect(p.etat === 'estimee' && p.cadenceEstimee).toBe(true) // déduite du chiffre Saint-Gobain
    const perso = mainOeuvreTravail('peinture', {}, { ...r, cadences: { peinture: { min: 1, max: 1 } } })
    expect(perso.etat === 'estimee' && perso.cadenceEstimee).toBe(false) // cadence de l'utilisateur
    const pl = mainOeuvreTravail('plafond-placo', { longueur: 5, largeur: 7 }, r) // 35 m²
    expect(pl.etat === 'estimee' && Math.round(pl.heuresMax)).toBe(28) // 4 jours
  })

  it('aucun poste sur les fiches « validation professionnelle » ; autres fiches : non estimée', () => {
    for (const id of ['electricite', 'plomberie', 'toiture-tuiles']) expect(mainOeuvreTravail(id, {}, r).etat).toBe('pro')
    expect(mainOeuvreTravail('cloison-placo', { longueur: 4 }, r).etat).toBe('non-estimee')
    expect(mainOeuvreTravail('carrelage', {}, r).etat).toBe('non-estimee') // pas de surface
    expect(Object.keys(CADENCES).length).toBeGreaterThanOrEqual(6)
    for (const id of ['main-oeuvre-taux', 'main-oeuvre-heures', 'main-oeuvre-saint-gobain', 'main-oeuvre-placo'])
      expect(SOURCES_FORMULES.find((s) => s.id === id)?.lien, id).toMatch(/^https:\/\//)
  })

  it('chantier : somme séparée, jamais ajoutée au total des matériaux', () => {
    const c: Chantier = {
      id: 'c', nom: 'Maison', creeLe: '2026-11-30',
      pieces: [{ id: 'p', nom: 'Salon', travaux: [
        { id: 'a', categorie: 'carrelage', entrees: { longueur: 4, largeur: 3 } },
        { id: 'b', categorie: 'electricite', entrees: {} },
        { id: 'd', categorie: 'cloison-placo', entrees: { longueur: 4 } },
      ] }],
    }
    const mo = mainOeuvreChantier(c, r)
    expect(mo).toEqual({ min: 462, max: 528, estimes: 1, nonEstimes: 1, pro: 1 })
    const total = devisGlobal(c, PERTES_DEFAUT, {}).total
    expect(devisGlobal(c, PERTES_DEFAUT, {}).total).toBe(total) // le devis ne connaît pas la main-d'œuvre
  })

  it('sauvegardes : format 5 relu ; formats 3 et 4 (sans réglages) → valeurs par défaut ; valeurs abîmées ignorées', () => {
    expect(FORMAT_SAUVEGARDE).toBe(5)
    const etat = { ...etatVide(7), mainOeuvre: { taux: 45, heuresJour: 8, tva: 20, cadences: { peinture: { min: 1, max: 2 } } } }
    const lu = lireSauvegarde(exporterDonnees(etat), 7)
    expect(lu.ok && lu.etat.mainOeuvre).toEqual(etat.mainOeuvre)
    for (const format of [3, 4]) {
      const ancien = JSON.stringify({ appli: 'travaux', format, chantiers: [], prix: {}, versionPrix: 7 })
      const l = lireSauvegarde(ancien, 7)
      expect(l.ok && l.etat.mainOeuvre).toEqual(MAIN_OEUVRE_DEFAUT)
    }
    expect(normaliserEtat({ chantiers: [], mainOeuvre: { taux: -3, heuresJour: 'x', cadences: { inconnue: { min: 1, max: 2 }, peinture: { min: 3, max: 1 } } } }, 7).mainOeuvre).toEqual(MAIN_OEUVRE_DEFAUT)
    expect(lireReglagesMainOeuvre(undefined)).toEqual(MAIN_OEUVRE_DEFAUT)
    // fichier format 5 d'avant la TVA : taux et cadences gardés, TVA par défaut
    expect(lireReglagesMainOeuvre({ taux: 45, heuresJour: 8, cadences: {} })).toEqual({ taux: 45, heuresJour: 8, tva: 10, cadences: {} })
    expect(lireReglagesMainOeuvre({ tva: 150 }).tva).toBe(10)
  })
})

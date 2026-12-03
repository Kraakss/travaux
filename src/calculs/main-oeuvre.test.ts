import { describe, it, expect } from 'vitest'
import { MAIN_OEUVRE_DEFAUT, TEMPS, lireReglagesMainOeuvre, mainOeuvreChantier, mainOeuvreTravail } from './mainOeuvre'
import { FICHES } from './index'
import { devisGlobal, type Chantier } from './chantier'
import { PERTES_DEFAUT, type Entrees } from './commun'
import { etatVide, exporterDonnees, lireSauvegarde, normaliserEtat, FORMAT_SAUVEGARDE } from './donnees'
import { SOURCES_FORMULES } from '../data/sources-formules'

const r = MAIN_OEUVRE_DEFAUT
const STATUTS = ['sourcee', 'estimee', 'deduite', 'indicative']

/** Mesures obligatoires (et dimensions) d'une fiche égales à `v` */
function mesures(ficheId: string, v: number): Entrees {
  const f = FICHES.find((x) => x.id === ficheId)!
  const e: Entrees = { ...f.defauts() }
  for (const c of f.champs)
    if (c.type === 'nombre' && ((e[c.id] === null && !c.facultatif) || ['longueur', 'largeur', 'hauteur', 'rampant', 'surface', 'volume'].includes(c.id))) e[c.id] = v
  for (const id of ['lavabos', 'wc', 'douches']) if (ficheId === 'plomberie') e[id] = Math.round(v)
  return e
}

describe('Main-d’œuvre : toutes les fiches estimées', () => {
  it('aucune fiche sans temps ; statuts valides ; min < max (sauf valeur unique déclarée) ; source liée', () => {
    for (const f of FICHES) expect(TEMPS[f.id], f.id).toBeDefined()
    for (const [id, t] of Object.entries(TEMPS)) {
      expect(STATUTS, id).toContain(t.statut)
      expect(t.defaut.min, id).toBeGreaterThan(0)
      if (t.unique) expect(t.defaut.min, id).toBe(t.defaut.max)
      else expect(t.defaut.min, id).toBeLessThan(t.defaut.max)
      expect(SOURCES_FORMULES.find((s) => s.id === t.source)?.lien, `${id} → ${t.source}`).toMatch(/^https:\/\//)
    }
  })

  it('une valeur déduite ou indicative n’est jamais présentée comme sourcée', () => {
    for (const [id, t] of Object.entries(TEMPS)) {
      if (t.statut === 'deduite') expect(t.source, id).toBe('mo-analogies')
      if (t.statut === 'indicative') expect(t.source, id).toBe('mo-indicatives')
      if (t.source === 'mo-analogies' || t.source === 'mo-indicatives') expect(t.statut, id).not.toBe('sourcee')
    }
    expect(Object.values(TEMPS).filter((t) => t.statut === 'indicative').length).toBeLessThanOrEqual(4)
  })

  it('plus de surface ne réduit jamais le temps', () => {
    for (const f of FICHES) {
      let avant = 0
      for (const v of [1, 2.5, 4, 7]) {
        const e = mainOeuvreTravail(f.id, mesures(f.id, v), r)
        expect(e.etat, `${f.id} à ${v}`).toBe('estimee')
        if (e.etat !== 'estimee') continue
        expect(e.heuresMin, `${f.id} à ${v}`).toBeGreaterThanOrEqual(avant - 1e-9)
        expect(e.heuresMin).toBeLessThanOrEqual(e.heuresMax)
        avant = e.heuresMin
      }
    }
  })

  it('carrelage 12 m² : temps professionnel, coût artisan TTC', () => {
    // 0,875 à 1 h/m² × 12 m² = 10,5 à 12 h ; 40 € HT × 1,1 = 44 €/h TTC → 462 à 528 €
    const e = mainOeuvreTravail('carrelage', { longueur: 4, largeur: 3 }, r)
    expect(e.etat === 'estimee' && [e.heuresMin, e.heuresMax, e.min, e.max]).toEqual([10.5, 12, 462, 528])
  })

  it('unités : plomberie par appareil, béton par m³, ragréage par m², dalles sur plots en valeur unique', () => {
    const plomb = mainOeuvreTravail('plomberie', { wc: 1, lavabos: 1 }, r) // 2 appareils × 1 à 4 h
    expect(plomb.etat === 'estimee' && [plomb.heuresMin, plomb.heuresMax, plomb.pro, plomb.statut]).toEqual([2, 8, true, 'deduite'])
    const beton = mainOeuvreTravail('melange-beton', { volume: 0.5 }, r) // 0,5 m³ × 3 à 5 h
    expect(beton.etat === 'estimee' && [beton.heuresMin, beton.heuresMax, beton.statut]).toEqual([1.5, 2.5, 'indicative'])
    const surf = mainOeuvreTravail('melange-beton', { surface: 10, epaisseur: 10 }, r) // 1 m³
    expect(surf.etat === 'estimee' && surf.heuresMin).toBe(3)
    const rag = mainOeuvreTravail('ragreage', { longueur: 10, largeur: 10 }, r)
    expect(rag.etat === 'estimee' && rag.heuresMin).toBeCloseTo(7, 9)
    const dalles = mainOeuvreTravail('terrasse-dalles', { longueur: 5, largeur: 4 }, r)
    expect(dalles.etat === 'estimee' && [dalles.heuresMin, dalles.heuresMax, dalles.unique]).toEqual([20, 20, true])
    expect(mainOeuvreTravail('cloison-placo', { longueur: 4, hauteur: 2.5 }, r)).toMatchObject({ etat: 'estimee', statut: 'estimee' })
  })

  it('corrections du 01/12/2026 : toile de verre au m² de mur, cloison complète, doublage, béton cellulaire', () => {
    // toile de verre 4 × 3 × 2,5 m, sans plafond : murs 2 × (4 + 3) × 2,5 = 35 m² × 0,15 à 0,18 h = 5,25 à 6,3 h
    const toile = mainOeuvreTravail('toile-de-verre', { longueur: 4, largeur: 3, hauteur: 2.5, plafond: false }, r)
    expect(toile.etat === 'estimee' && [toile.heuresMin, toile.heuresMax, toile.statut]).toEqual([5.25, expect.closeTo(6.3, 9), 'deduite'])
    expect(TEMPS['toile-de-verre'].unite).toMatch(/m² de mur/)
    // avec le plafond : + 12 m²
    const toileP = mainOeuvreTravail('toile-de-verre', { longueur: 4, largeur: 3, hauteur: 2.5, plafond: true }, r)
    expect(toileP.etat === 'estimee' && toileP.heuresMin).toBeCloseTo(47 * 0.15, 9)
    // cloison 4 × 2,5 = 10 m² × 1 à 1,6 h ; doublage 10 m² × 0,6 à 1,2 h ; béton cellulaire 10 m² × 0,6 à 0,9 h
    const cloison = mainOeuvreTravail('cloison-placo', { longueur: 4, hauteur: 2.5 }, r)
    expect(cloison.etat === 'estimee' && [cloison.heuresMin, cloison.heuresMax]).toEqual([10, 16])
    const doublage = mainOeuvreTravail('doublage-ossature', { longueur: 4, hauteur: 2.5 }, r)
    expect(doublage.etat === 'estimee' && [doublage.heuresMin, doublage.heuresMax, doublage.statut]).toEqual([6, 12, 'deduite'])
    const cellulaire = mainOeuvreTravail('mur-beton-cellulaire', { longueur: 4, hauteur: 2.5 }, r)
    expect(cellulaire.etat === 'estimee' && [cellulaire.heuresMin, cellulaire.heuresMax, cellulaire.statut]).toEqual([6, 9, 'deduite'])
    // le béton cellulaire (joint mince) reste plus rapide que les parpaings
    expect(TEMPS['mur-beton-cellulaire'].defaut.max).toBeLessThan(TEMPS['mur-parpaings'].defaut.min)
  })

  it('un temps modifié par l’utilisateur reste prioritaire après les corrections', () => {
    const perso = lireReglagesMainOeuvre({ temps: { 'cloison-placo': { min: 0.5, max: 0.7 } } })
    const e = mainOeuvreTravail('cloison-placo', { longueur: 4, hauteur: 2.5 }, perso)
    expect(e.etat === 'estimee' && [e.heuresMin, e.heuresMax, e.statut]).toEqual([5, 7, 'modifiee'])
  })

  it('électricité, plomberie, toiture : mention professionnelle', () => {
    expect(mainOeuvreTravail('electricite', { surface: 12 }, r)).toMatchObject({ pro: true })
    expect(mainOeuvreTravail('toiture-tuiles', { pans: 2, rampant: 5, largeur: 8 }, r)).toMatchObject({ pro: true })
    expect(mainOeuvreTravail('plomberie', { wc: 1 }, r)).toMatchObject({ pro: true })
    expect(mainOeuvreTravail('carrelage', {}, r)).toEqual({ etat: 'non-estimee', raison: 'mesures à remplir' })
  })

  it('temps modifié par l’utilisateur : utilisé et marqué « modifiée »', () => {
    const e = mainOeuvreTravail('peinture', {}, { ...r, temps: { peinture: { min: 5, max: 6 } } })
    expect(e.etat === 'estimee' && [e.heuresMin, e.heuresMax, e.statut]).toEqual([5, 6, 'modifiee'])
  })

  it('chantier : somme séparée, jamais ajoutée au total des matériaux', () => {
    const c: Chantier = {
      id: 'c', nom: 'Maison', creeLe: '2026-11-30',
      pieces: [{ id: 'p', nom: 'Salon', travaux: [
        { id: 'a', categorie: 'carrelage', entrees: { longueur: 4, largeur: 3 } },
        { id: 'b', categorie: 'electricite', entrees: { surface: 10 } },
        { id: 'd', categorie: 'plomberie', entrees: {} },
      ] }],
    }
    const mo = mainOeuvreChantier(c, r)
    expect([mo.estimes, mo.nonEstimes, mo.pro]).toEqual([2, 1, 1]) // plomberie sans appareil : mesures à remplir
    const total = devisGlobal(c, PERTES_DEFAUT, {}).total
    expect(devisGlobal(c, PERTES_DEFAUT, {}).total).toBe(total)
  })
})

describe('Main-d’œuvre : anciennes sauvegardes', () => {
  it('niveau de l’exécutant supprimé : une sauvegarde format 6 qui le contient reste lisible, le niveau est ignoré', () => {
    expect(FORMAT_SAUVEGARDE).toBeGreaterThanOrEqual(6)
    const ancien = { taux: 45, heuresJour: 7, tva: 10, niveau: 'debutant', coefs: { pro: 1, averti: 1.5, debutant: 2 }, temps: { peinture: { min: 5, max: 6 } } }
    const l = lireSauvegarde(JSON.stringify({ appli: 'travaux', format: 6, chantiers: [], prix: {}, versionPrix: 7, mainOeuvre: ancien }), 7)
    expect(l.ok && l.etat.mainOeuvre).toEqual({ taux: 45, heuresJour: 7, tva: 10, temps: { peinture: { min: 5, max: 6 } } })
    const e = l.ok ? mainOeuvreTravail('peinture', {}, l.etat.mainOeuvre) : null
    expect(e?.etat === 'estimee' && [e.heuresMin, e.heuresMax]).toEqual([5, 6]) // temps professionnel, sans coefficient
  })

  it('formats 3 et 4 → valeurs par défaut ; format 5 : cadences de l’utilisateur converties, jamais écrasées ; format 6 relu', () => {
    for (const format of [3, 4]) {
      const l = lireSauvegarde(JSON.stringify({ appli: 'travaux', format, chantiers: [], prix: {}, versionPrix: 7 }), 7)
      expect(l.ok && l.etat.mainOeuvre).toEqual(MAIN_OEUVRE_DEFAUT)
    }
    const v5 = JSON.stringify({ appli: 'travaux', format: 5, chantiers: [], prix: {}, versionPrix: 7, mainOeuvre: { taux: 45, heuresJour: 7, tva: 20, cadences: { carrelage: { min: 4, max: 6 } } } })
    const l5 = lireSauvegarde(v5, 7)
    expect(l5.ok && l5.etat.mainOeuvre.temps.carrelage.min).toBeCloseTo(7 / 6, 9)
    expect(l5.ok && l5.etat.mainOeuvre.temps.carrelage.max).toBeCloseTo(7 / 4, 9)
    const reglages = { ...MAIN_OEUVRE_DEFAUT, temps: { chape: { min: 0.6, max: 1 } } }
    const lu = lireSauvegarde(exporterDonnees({ ...etatVide(7), mainOeuvre: reglages }), 7)
    expect(lu.ok && lu.etat.mainOeuvre).toEqual(reglages)
  })

  it('valeurs abîmées ignorées', () => {
    const e = normaliserEtat({ chantiers: [], mainOeuvre: { taux: -3, heuresJour: 'x', temps: { inconnue: { min: 1, max: 2 }, peinture: { min: 3, max: 1 } } } }, 7)
    expect(e.mainOeuvre).toEqual(MAIN_OEUVRE_DEFAUT)
    expect(lireReglagesMainOeuvre(undefined)).toEqual(MAIN_OEUVRE_DEFAUT)
  })
})

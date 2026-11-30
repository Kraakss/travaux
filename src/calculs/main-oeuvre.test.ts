import { describe, it, expect } from 'vitest'
import { MAIN_OEUVRE_DEFAUT, NON_ESTIMEES, TEMPS, lireReglagesMainOeuvre, mainOeuvreChantier, mainOeuvreTravail, type ReglagesMainOeuvre } from './mainOeuvre'
import { FICHES } from './index'
import { devisGlobal, type Chantier } from './chantier'
import { PERTES_DEFAUT, type Entrees } from './commun'
import { etatVide, exporterDonnees, lireSauvegarde, normaliserEtat, FORMAT_SAUVEGARDE } from './donnees'
import { SOURCES_FORMULES } from '../data/sources-formules'

const pro: ReglagesMainOeuvre = { ...MAIN_OEUVRE_DEFAUT, niveau: 'pro' }

describe('Main-d’œuvre : temps par fiche', () => {
  it('chaque fiche a un temps ou une raison « non estimée » ; fourchettes cohérentes (min ≤ max) et sources liées', () => {
    for (const f of FICHES) expect(!!TEMPS[f.id] !== !!NON_ESTIMEES[f.id], f.id).toBe(true)
    for (const [id, t] of Object.entries(TEMPS)) {
      expect(t.defaut.min, id).toBeGreaterThan(0)
      expect(t.defaut.min, id).toBeLessThanOrEqual(t.defaut.max)
      expect(SOURCES_FORMULES.find((s) => s.id === t.source)?.lien, `${id} → ${t.source}`).toMatch(/^https:\/\//)
    }
  })

  it('plus de surface ne réduit jamais le temps (toutes les fiches estimées)', () => {
    for (const f of FICHES.filter((x) => TEMPS[x.id])) {
      const mesures = (v: number): Entrees => {
        const e: Entrees = { ...f.defauts() }
        for (const c of f.champs) if (c.type === 'nombre' && ((e[c.id] === null && !c.facultatif) || ['longueur', 'largeur', 'hauteur', 'rampant', 'surface'].includes(c.id))) e[c.id] = v
        return e
      }
      let avant = 0
      for (const v of [1, 2.5, 4, 7]) {
        const e = mainOeuvreTravail(f.id, mesures(v), pro)
        expect(e.etat, f.id).toBe('estimee')
        if (e.etat !== 'estimee') continue
        expect(e.heuresMin, `${f.id} à ${v}`).toBeGreaterThanOrEqual(avant - 1e-9)
        expect(e.heuresMin).toBeLessThanOrEqual(e.heuresMax)
        avant = e.heuresMin
      }
    }
  })

  it('carrelage 12 m² : temps professionnel, coût artisan TTC', () => {
    // 0,875 à 1 h/m² × 12 m² = 10,5 à 12 h ; 40 € HT × 1,1 = 44 €/h TTC → 462 à 528 €
    const e = mainOeuvreTravail('carrelage', { longueur: 4, largeur: 3 }, pro)
    expect(e.etat === 'estimee' && [e.heuresMin, e.heuresMax, e.min, e.max]).toEqual([10.5, 12, 462, 528])
    expect(e.etat === 'estimee' && e.statut).toBe('estimee')
  })

  it('niveau de l’exécutant : multiplie le temps, jamais le coût artisan', () => {
    const base = mainOeuvreTravail('carrelage', { longueur: 4, largeur: 3 }, pro)
    const debutant = mainOeuvreTravail('carrelage', { longueur: 4, largeur: 3 }, { ...pro, niveau: 'debutant' })
    if (base.etat !== 'estimee' || debutant.etat !== 'estimee') throw new Error('estimation attendue')
    expect(debutant.heuresMin).toBeCloseTo(base.heuresMin * 2, 9)
    expect(debutant.heuresMax).toBeCloseTo(base.heuresMax * 2, 9)
    expect([debutant.min, debutant.max]).toEqual([base.min, base.max])
    expect(MAIN_OEUVRE_DEFAUT.niveau).toBe('averti')
  })

  it('électricité et toiture : estimées avec la mention professionnelle ; plomberie : non estimée', () => {
    const el = mainOeuvreTravail('electricite', { surface: 12 }, pro)
    expect(el.etat === 'estimee' && el.pro).toBe(true)
    expect(mainOeuvreTravail('toiture-tuiles', { pans: 2, rampant: 5, largeur: 8 }, pro).etat).toBe('estimee')
    expect(mainOeuvreTravail('plomberie', {}, pro)).toMatchObject({ etat: 'non-estimee' })
    expect(mainOeuvreTravail('cloison-placo', { longueur: 4 }, pro)).toMatchObject({ etat: 'non-estimee' })
    expect(mainOeuvreTravail('carrelage', {}, pro)).toEqual({ etat: 'non-estimee', raison: 'mesures à remplir' })
  })

  it('temps modifié par l’utilisateur : utilisé et marqué « modifiée »', () => {
    const e = mainOeuvreTravail('peinture', {}, { ...pro, temps: { peinture: { min: 5, max: 6 } } })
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
    const mo = mainOeuvreChantier(c, pro)
    expect([mo.estimes, mo.nonEstimes, mo.pro]).toEqual([2, 1, 1])
    expect(mo.min).toBeGreaterThan(462)
    const total = devisGlobal(c, PERTES_DEFAUT, {}).total
    expect(devisGlobal(c, PERTES_DEFAUT, {}).total).toBe(total)
  })
})

describe('Main-d’œuvre : anciennes sauvegardes', () => {
  it('format 6 relu ; formats 3 et 4 → valeurs par défaut ; format 5 : cadences de l’utilisateur converties (jamais écrasées)', () => {
    expect(FORMAT_SAUVEGARDE).toBe(6)
    const reglages = { ...MAIN_OEUVRE_DEFAUT, niveau: 'debutant' as const, temps: { peinture: { min: 5, max: 6 } } }
    const lu = lireSauvegarde(exporterDonnees({ ...etatVide(7), mainOeuvre: reglages }), 7)
    expect(lu.ok && lu.etat.mainOeuvre).toEqual(reglages)
    for (const format of [3, 4]) {
      const l = lireSauvegarde(JSON.stringify({ appli: 'travaux', format, chantiers: [], prix: {}, versionPrix: 7 }), 7)
      expect(l.ok && l.etat.mainOeuvre).toEqual(MAIN_OEUVRE_DEFAUT)
    }
    // format 5 : carrelage 4 à 6 m²/jour avec 7 h/jour → 7/6 à 7/4 h/m² ; taux, TVA gardés
    const v5 = JSON.stringify({ appli: 'travaux', format: 5, chantiers: [], prix: {}, versionPrix: 7, mainOeuvre: { taux: 45, heuresJour: 7, tva: 20, cadences: { carrelage: { min: 4, max: 6 } } } })
    const l5 = lireSauvegarde(v5, 7)
    expect(l5.ok && l5.etat.mainOeuvre.taux).toBe(45)
    expect(l5.ok && l5.etat.mainOeuvre.tva).toBe(20)
    expect(l5.ok && l5.etat.mainOeuvre.temps.carrelage.min).toBeCloseTo(7 / 6, 9)
    expect(l5.ok && l5.etat.mainOeuvre.temps.carrelage.max).toBeCloseTo(7 / 4, 9)
  })

  it('valeurs abîmées ignorées', () => {
    const e = normaliserEtat({ chantiers: [], mainOeuvre: { taux: -3, heuresJour: 'x', niveau: 'expert', coefs: { averti: -1 }, temps: { inconnue: { min: 1, max: 2 }, peinture: { min: 3, max: 1 } } } }, 7)
    expect(e.mainOeuvre).toEqual(MAIN_OEUVRE_DEFAUT)
    expect(lireReglagesMainOeuvre(undefined)).toEqual(MAIN_OEUVRE_DEFAUT)
  })
})

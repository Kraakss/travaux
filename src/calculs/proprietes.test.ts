// Tests de propriétés, sur toutes les fiches : vrais quelles que soient les mesures.
import { describe, it, expect } from 'vitest'
import { FICHES } from './index'
import { PERTES_DEFAUT, type Entrees, type Fiche } from './commun'
import { MATERIAUX_PAR_ID, GROUPES_PAR_ID } from '../data/materiaux'

/** Mesures obligatoires (sans valeur par défaut) toutes égales à `v` */
function avecMesures(f: Fiche, v: number): Entrees {
  const e: Entrees = { ...f.defauts() }
  for (const c of f.champs) if (c.type === 'nombre' && e[c.id] === null && c.id !== 'perte') e[c.id] = v
  return e
}
const quantites = (f: Fiche, e: Entrees) => {
  const q = new Map<string, number>()
  for (const l of f.calculer(e, PERTES_DEFAUT).lignes) q.set(l.materiauId, (q.get(l.materiauId) ?? 0) + l.quantite)
  return q
}
const MESURES = [1, 2.5, 3, 4.2, 6, 9.5]

describe('Propriétés de toutes les fiches', () => {
  for (const f of FICHES) {
    it(`${f.nom} : plus de surface ne réduit aucun besoin`, () => {
      for (let i = 0; i < MESURES.length - 1; i++) {
        const petit = quantites(f, avecMesures(f, MESURES[i]))
        const grand = quantites(f, avecMesures(f, MESURES[i + 1]))
        for (const [id, q] of petit) expect(grand.get(id) ?? 0, `${id} : ${MESURES[i]} → ${MESURES[i + 1]}`).toBeGreaterThanOrEqual(q - 1e-9)
      }
    })

    if (f.perteDefaut)
      it(`${f.nom} : plus de perte ne réduit aucune quantité`, () => {
        const base = avecMesures(f, 4)
        let avant = quantites(f, { ...base, perte: 0 })
        for (const perte of [5, 10, 15, 25]) {
          const apres = quantites(f, { ...base, perte })
          for (const [id, q] of avant) expect(apres.get(id) ?? 0, `${id} à ${perte} %`).toBeGreaterThanOrEqual(q - 1e-9)
          avant = apres
        }
      })

    it(`${f.nom} : unités cohérentes (matériau connu, déclaré par la fiche, quantité finie et positive)`, () => {
      for (const v of MESURES)
        for (const l of f.calculer(avecMesures(f, v), PERTES_DEFAUT).lignes) {
          expect(MATERIAUX_PAR_ID[l.materiauId] ?? GROUPES_PAR_ID[l.materiauId], l.materiauId).toBeDefined()
          expect(f.materiaux, `${f.id} déclare ${l.materiauId}`).toContain(l.materiauId)
          expect(Number.isFinite(l.quantite) && l.quantite >= 0, `${l.materiauId} = ${l.quantite}`).toBe(true)
          if (l.facteur !== undefined) expect(l.facteur, l.materiauId).toBeGreaterThan(0)
        }
    })
  }
})

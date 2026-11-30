import { describe, it, expect } from 'vitest'
import prixSources from '../data/prix-sources.json'
import { GROUPES_LITRES, MATERIAUX, MATERIAUX_PAR_ID, VERSION_PRIX } from '../data/materiaux'
import { calculerPlafond, fichePlafond } from './plafond'
import { calculerDoublageOssature, ficheDoublageOssature } from './doublage'
import { calculerCarrelage, ficheCarrelage } from './carrelage'
import { PERTES_DEFAUT, type Resultat } from './commun'
import { FICHES } from './index'

type Source = { prix: number; lot?: number; manuel?: boolean; url: string }
type Fichier = { version: number; materiaux: Record<string, { prix: number; statut: string; gamme?: string; sources: Source[] }> }
const fichier = prixSources as unknown as Fichier
const q = (r: Resultat, id: string) => r.lignes.find((l) => l.materiauId === id)?.quantite ?? 0

describe('Prix : version 7, gamme et cohérence des unités', () => {
  it('version 7', () => {
    expect(VERSION_PRIX).toBe(7)
  })
  it('chaque matériau a une gamme connue', () => {
    for (const m of MATERIAUX) expect(['entree', 'milieu', 'premium'], m.id).toContain(m.gamme)
  })
  it('prix relevé = médiane des prix unitaires de ses sources (même unité de vente, à 1 % près)', () => {
    for (const [id, m] of Object.entries(fichier.materiaux)) {
      if (m.statut !== 'releve' || m.sources.length === 0) continue
      const u = m.sources.map((x) => x.prix / (x.lot ?? 1)).sort((a, b) => a - b)
      const k = Math.floor(u.length / 2)
      const med = u.length % 2 ? u[k] : (u[k - 1] + u[k]) / 2
      expect(Math.abs(med - m.prix) / m.prix, id).toBeLessThan(0.01)
    }
  })
  it('chaque matériau d’une fiche a un prix', () => {
    for (const f of FICHES)
      for (const id of f.materiaux)
        if (MATERIAUX_PAR_ID[id] && MATERIAUX_PAR_ID[id].statut !== 'estime') expect(MATERIAUX_PAR_ID[id].prix, `${f.id} → ${id}`).toBeGreaterThan(0)
  })
  it('peinture : les formats ajoutés restent dans la gamme des pots (aucun premier prix)', () => {
    for (const g of GROUPES_LITRES) {
      const gamme = MATERIAUX_PAR_ID[g.pots[0].materiauId].gamme
      for (const p of g.pots.filter((x) => x.prix !== undefined)) expect(p.nom, g.id).not.toMatch(/premier prix|Noname|Evalux 10 L/i)
      for (const p of g.pots.filter((x) => x.prix === undefined)) expect(MATERIAUX_PAR_ID[p.materiauId].gamme, p.materiauId).toBe(gamme)
    }
  })
})

describe('Formules corrigées (audit du 30/11/2026)', () => {
  it('plafond : suspentes tous les 1,20 m au plus, éclisses seulement au-delà de 3 m', () => {
    const base = { ...fichePlafond.defauts(), entraxe: '0.6' }
    const r = calculerPlafond({ ...base, longueur: 4, largeur: 3 }, PERTES_DEFAUT)
    expect(q(r, 'suspente')).toBeCloseTo(12 / (0.6 * 1.2), 6)
    expect(q(r, 'eclisse-f530')).toBe(5 * 1) // 5 lignes de 4 m : 1 aboutage chacune
    expect(q(calculerPlafond({ ...base, longueur: 3, largeur: 3 }, PERTES_DEFAUT), 'eclisse-f530')).toBe(0)
  })
  it('doublage sur ossature : éclisses quand la hauteur dépasse 3 m', () => {
    const base = { ...ficheDoublageOssature.defauts(), longueur: 3 }
    expect(q(calculerDoublageOssature({ ...base, hauteur: 2.5 }), 'eclisse-f530')).toBe(0)
    expect(q(calculerDoublageOssature({ ...base, hauteur: 3.5 }), 'eclisse-f530')).toBe(6) // 6 colonnes
  })
  it('carrelage : colle sur la surface posée, primaire ajouté avec le ragréage', () => {
    const base = { ...ficheCarrelage.defauts(), longueur: 4, largeur: 3, carreau: { a: 60, b: 60 }, perte: 15 }
    const r = calculerCarrelage(base, PERTES_DEFAUT)
    expect(r.infos.find((i) => i.cle === 'colleKg')?.valeur).toBeCloseTo(12 * 7, 6)
    expect(q(r, 'primaire-accroche')).toBe(0)
    expect(q(calculerCarrelage({ ...base, ragreage: true }, PERTES_DEFAUT), 'primaire-accroche')).toBeCloseTo((12 * 0.15) / 5, 6)
  })
})

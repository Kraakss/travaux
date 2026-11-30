import { describe, it, expect } from 'vitest'
import { travauxPourPieces, champsDeLaPiece } from './plusieurs'
import { fichePeinture } from './peinture'
import { ficheCarrelage } from './carrelage'
import { PERTES_DEFAUT } from './commun'
import { DIMENSIONS_VIDES } from './piece'
import { devisGlobal, resultatTravail, type Chantier, type Piece } from './chantier'
import { construireDevis } from './devis'

const piece = (id: string, longueur: number | null, largeur: number | null, hauteur: number | null): Piece => ({
  id, nom: id, travaux: [], dims: { ...DIMENSIONS_VIDES, longueur, largeur, hauteur },
})
const trois = [piece('Salon', 5, 4, 2.5), piece('Chambre', 3.5, 3, 2.5), piece('Bureau', 2.8, 2.6, 2.4)]

describe('Phase 2 : un travail sur plusieurs pièces', () => {
  it('3 pièces, mesures différentes : chaque travail prend les mesures de sa pièce et les réglages communs', () => {
    const { prets, incomplets } = travauxPourPieces(fichePeinture, { couches: 3, longueur: 99, sousCouche: true }, trois)
    expect(incomplets).toEqual([])
    expect(prets.map((p) => [p.entrees.longueur, p.entrees.largeur, p.entrees.hauteur])).toEqual([[5, 4, 2.5], [3.5, 3, 2.5], [2.8, 2.6, 2.4]])
    for (const p of prets) {
      expect(p.entrees.couches).toBe(3) // réglage commun
      expect(p.entrees.sousCouche).toBe(true)
    }
    expect(champsDeLaPiece('peinture')).toContain('longueur') // la mesure saisie (99) ne vaut pas pour les pièces
  })

  it('quantités correctes : identiques à un travail saisi pièce par pièce, et regroupées au devis', () => {
    const { prets } = travauxPourPieces(ficheCarrelage, {}, trois)
    const travaux = prets.map((p, i) => ({ id: `t${i}`, categorie: 'carrelage', entrees: p.entrees }))
    // chaque travail = calcul direct de sa pièce
    for (const [i, t] of travaux.entries()) {
      const direct = ficheCarrelage.calculer({ ...ficheCarrelage.defauts(), longueur: trois[i].dims!.longueur, largeur: trois[i].dims!.largeur }, PERTES_DEFAUT)
      expect(resultatTravail(t, PERTES_DEFAUT).lignes).toEqual(direct.lignes)
    }
    // devis : un seul carrelage, quantités additionnées puis arrondies (doublons regroupés)
    const c: Chantier = { id: 'c', nom: 'Maison', creeLe: '2026-11-30', pieces: trois.map((p, i) => ({ ...p, travaux: [travaux[i]] })) }
    const lignes = devisGlobal(c, PERTES_DEFAUT, {}).familles.flatMap((f) => f.lignes)
    const carrelage = lignes.filter((l) => l.cle.startsWith('carrelage-m2'))
    expect(carrelage).toHaveLength(1)
    const somme = travaux.map((t) => construireDevis([resultatTravail(t, PERTES_DEFAUT)], {}).familles.flatMap((f) => f.lignes).find((l) => l.cle.startsWith('carrelage-m2'))!.quantiteExacte)
    expect(carrelage[0].quantiteExacte).toBeCloseTo(somme.reduce((a, b) => a + b, 0), 9)
  })

  it('pièce sans la mesure requise : signalée, les autres sont créées', () => {
    const { prets, incomplets } = travauxPourPieces(fichePeinture, {}, [...trois, piece('Cellier', null, null, 2.5)])
    expect(prets).toHaveLength(3)
    expect(incomplets).toHaveLength(1)
    expect(incomplets[0].piece.nom).toBe('Cellier')
    expect(incomplets[0].manquants.length).toBeGreaterThan(0)
  })
})

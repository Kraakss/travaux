import { describe, it, expect } from 'vitest'
import { DIMENSIONS_VIDES, LIENS_FICHES, appliquerLiens, deriverPiece, majLiens, typeDePiece, valeursPiece, type Dimensions } from './piece'
import { changerDimensions, resultatTravail, copierPiece, type Piece } from './chantier'
import { lireSauvegarde, normaliserEtat } from './donnees'
import { FICHES, trouverFiche } from './index'
import { PERTES_DEFAUT } from './commun'

const salon: Dimensions = { ...DIMENSIONS_VIDES, longueur: 4, largeur: 3, hauteur: 2.5, portes: 1, fenetres: 1 }

describe('Dimensions de la pièce : valeurs dérivées', () => {
  it('pièce rectangulaire 4 × 3 × 2,5 avec une porte et une fenêtre', () => {
    const d = deriverPiece(salon)
    expect(d.surfaceSol).toBe(12)
    expect(d.perimetre).toBe(14)
    expect(d.surfacePlafond).toBe(12)
    expect(d.surfaceMurs).toBeCloseTo(14 * 2.5 - 1.7 - 1.4, 6)
  })
  it('forme libre (pièce en L) : rectangle de même surface et même périmètre', () => {
    const d = deriverPiece({ ...DIMENSIONS_VIDES, formeLibre: true, surfaceSol: 12, perimetre: 16, hauteur: 2.5, longueur: 99 })
    expect([d.surfaceSol, d.perimetre, d.longueur, d.largeur]).toEqual([12, 16, 6, 2])
    expect(d.surfaceMurs).toBe(40)
  })
  it('forme libre avec un périmètre impossible : on garde la surface', () => {
    const d = deriverPiece({ ...DIMENSIONS_VIDES, formeLibre: true, surfaceSol: 16, perimetre: 10 })
    expect([d.longueur, d.largeur]).toEqual([4, 4])
  })
  it('rien de saisi : rien de dérivé', () => {
    const d = deriverPiece(DIMENSIONS_VIDES)
    expect([d.surfaceSol, d.perimetre, d.surfaceMurs, d.hauteur]).toEqual([null, null, null, null])
  })
})

describe('Pré-remplissage des fiches', () => {
  it('chaque lien vise un vrai champ de la fiche', () => {
    for (const [id, liens] of Object.entries(LIENS_FICHES)) {
      const f = trouverFiche(id)
      expect(f, id).toBeDefined()
      for (const champ of Object.keys(liens)) expect(Object.keys(f!.defauts()), `${id}.${champ}`).toContain(champ)
    }
  })
  it('peinture, carrelage, murs, électricité', () => {
    expect(valeursPiece('peinture', salon, 'Salon')).toMatchObject({ longueur: 4, largeur: 3, hauteur: 2.5, ouvertures: { portes: 1, fenetres: 1 } })
    expect(valeursPiece('carrelage', salon, 'Salon')).toMatchObject({ longueur: 4, largeur: 3 })
    expect(valeursPiece('doublage-colle', salon, 'Salon')).toMatchObject({ longueur: 14, hauteur: 2.5 })
    expect(valeursPiece('carrelage-mural', salon, 'Salon')).toMatchObject({ longueur: 14 })
    expect(valeursPiece('papier-peint', salon, 'Salon')).toMatchObject({ portes: 1 })
    expect(valeursPiece('cloison-placo', salon, 'Salon')).toEqual({ hauteur: 2.5 })
    expect(valeursPiece('electricite', salon, 'Cuisine du bas')).toEqual({ piece: 'cuisine', surface: 12 })
    expect(valeursPiece('electricite', salon, 'Pièce 3')).toEqual({ surface: 12 })
  })
  it('fiches sans rapport avec une pièce : rien', () => {
    for (const id of ['toiture-tuiles', 'enduit-facade', 'terrasse-lambourdes', 'terrasse-dalles', 'plomberie', 'melange-beton'])
      expect(valeursPiece(id, salon, 'Salon')).toEqual({})
  })
  it('valeurs inconnues ou pièce sans ouverture : champ laissé tel quel', () => {
    const sansH = { ...salon, hauteur: null, portes: 0, fenetres: 0 }
    expect(valeursPiece('peinture', sansH, 'Salon')).toEqual({ longueur: 4, largeur: 3 })
    expect(valeursPiece('peinture', undefined, 'Salon')).toEqual({})
  })
  it('le calcul pré-rempli donne le même résultat qu’une saisie à la main', () => {
    const f = trouverFiche('peinture')!
    const mains = f.calculer({ ...f.defauts(), longueur: 4, largeur: 3, hauteur: 2.5, ouvertures: { ...f.defauts().ouvertures, portes: 1, fenetres: 1 } }, PERTES_DEFAUT)
    const lie = f.calculer({ ...f.defauts(), ...valeursPiece('peinture', salon, 'Salon') }, PERTES_DEFAUT)
    expect(lie).toEqual(mains)
  })
  it('type de pièce deviné d’après le nom', () => {
    expect(['Salle de bain', 'WC', 'Chambre 2', 'Séjour', 'Garage'].map(typeDePiece)).toEqual(['sdb', 'wc', 'chambre', 'sejour', null])
  })
})

describe('Champ lié / libre', () => {
  const travail = { id: 't', categorie: 'peinture', entrees: { longueur: 4, largeur: 3, hauteur: 2.5 }, liens: ['longueur', 'largeur', 'hauteur'] }
  const piece: Piece = { id: 'p', nom: 'Salon', dims: salon, travaux: [travail, { id: 'v', categorie: 'peinture', entrees: { longueur: 1 } }] }

  it('un champ lié modifié à la main devient libre', () => {
    expect(majLiens(travail.liens, travail.entrees, { ...travail.entrees, hauteur: 2.7 })).toEqual(['longueur', 'largeur'])
  })
  it('modifier la pièce met à jour les seuls champs encore liés', () => {
    const t = { ...travail, entrees: { ...travail.entrees, hauteur: 2.7 }, liens: ['longueur', 'largeur'] }
    const p = changerDimensions({ ...piece, travaux: [t, piece.travaux[1]] }, { ...salon, longueur: 5, hauteur: 3 })
    expect(p.travaux[0].entrees).toEqual({ longueur: 5, largeur: 3, hauteur: 2.7 })
    expect(p.travaux[1].entrees).toEqual({ longueur: 1 }) // travail non lié : inchangé
  })
  it('revenir à la valeur de la pièce', () => {
    expect(appliquerLiens({ hauteur: 2.7 }, ['hauteur'], valeursPiece('peinture', salon, 'Salon'))).toEqual({ hauteur: 2.5 })
  })
  it('la duplication garde dimensions et liens', () => {
    let n = 0
    const c = copierPiece(piece, () => `id${++n}`)
    expect(c.dims).toEqual(salon)
    expect(c.travaux[0].liens).toEqual(travail.liens)
  })
})

describe('Anciennes données', () => {
  const ancienChantier = {
    id: 'c', nom: 'Maison', creeLe: '2026-01-01',
    pieces: [{ id: 'p', nom: 'Salon', travaux: [{ id: 't', categorie: 'peinture', entrees: { longueur: 4, largeur: 3, hauteur: 2.5 } }] }],
  }
  it('migration : une pièce sans dimensions et un travail sans liens fonctionnent', () => {
    const e = normaliserEtat({ chantiers: [ancienChantier], versionPrix: 6 }, 6)
    const p = e.chantiers[0].pieces[0]
    expect(resultatTravail(p.travaux[0], PERTES_DEFAUT).lignes.length).toBeGreaterThan(0)
    expect(valeursPiece('peinture', p.dims, p.nom)).toEqual({})
    // saisir les dimensions ne touche pas aux travaux d'avant
    expect(changerDimensions(p, { ...salon, longueur: 9 }).travaux[0].entrees).toEqual(p.travaux[0].entrees)
  })
  it('import d’une ancienne sauvegarde (format 1, sans numéro) ; format futur refusé', () => {
    const ancien = JSON.stringify({ appli: 'travaux', chantiers: [ancienChantier], prix: {}, versionPrix: 6 })
    const lu = lireSauvegarde(ancien, 6)
    expect(lu.ok && lu.etat.chantiers[0].pieces[0].travaux[0].categorie).toBe('peinture')
    expect(lireSauvegarde(JSON.stringify({ appli: 'travaux', format: 99, chantiers: [] }), 6).ok).toBe(false)
    const abime = { appli: 'travaux', format: 2, chantiers: [{ ...ancienChantier, pieces: [{ ...ancienChantier.pieces[0], dims: 3 }] }] }
    expect(lireSauvegarde(JSON.stringify(abime), 6).ok).toBe(false)
  })
  it('toutes les fiches restent listées', () => {
    expect(FICHES).toHaveLength(31)
  })
})

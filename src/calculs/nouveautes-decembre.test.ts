// Fonctions du 01/12/2026 : marge pour imprévus, partage de la liste de courses, vérifications avant le magasin,
// détail des calculs (PDF) et estimation rapide.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { avecMarge, changerDimensions, devisGlobal, margeDe, resultatTravail, type Chantier } from './chantier'
import { exporterDonnees, lireSauvegarde, etatVide } from './donnees'
import { PERTES_DEFAUT } from './commun'
import { texteCourses, texteDevis } from './texte'
import { fmtEuro, fmtNombre } from './format'
import { partagerTexte } from '../ui/partage'
import { SOURCES_FORMULES } from '../data/sources-formules'
import { PRIX_DEFAUT } from '../data/materiaux'
import { verificationsMagasin, verifsFaites } from './magasin'
import { materiauDeLigne } from './decompte'
import type { PrixModifie } from './prix'
import { dateSource, detailTravail, mesuresDe, ratiosDe } from './detail'
import { FICHES, trouverFiche } from './index'
import { lireReglagesMainOeuvre } from './mainOeuvre'
import { VERSION_CALCULS } from './versions'
import { besoinHauteur, estimationExpress, FICHES_EXPRESS } from './express'
import { fiabiliteDe } from './fiabilite'
import { valeursPiece } from './piece'

const pertes = PERTES_DEFAUT
const prix = PRIX_DEFAUT

/** Chantier simple : une pièce 4 × 3 × 2,5 m, peinture et carrelage */
const chantierTest = (extra: Partial<Chantier> = {}): Chantier => ({
  id: 'c',
  nom: 'Maison test',
  creeLe: '2026-12-01T10:00:00Z',
  pieces: [
    {
      id: 'p',
      nom: 'Salon',
      dims: { longueur: 4, largeur: 3, hauteur: 2.5, portes: 1, surfPorte: 1.7, fenetres: 1, surfFenetre: 1.4, formeLibre: false, surfaceSol: null, perimetre: null },
      travaux: [
        { id: 't1', categorie: 'peinture', entrees: { longueur: 4, largeur: 3, hauteur: 2.5 } },
        { id: 't2', categorie: 'carrelage', entrees: { longueur: 4, largeur: 3 } },
      ],
    },
  ],
  ...extra,
})

describe('Phase 1 : marge pour imprévus', () => {
  it('absente, abîmée ou négative : 0 ; plafonnée à 100 %', () => {
    expect(margeDe({})).toBe(0)
    expect(margeDe({ margeImprevus: 10 })).toBe(10)
    expect(margeDe({ margeImprevus: -5 })).toBe(0)
    expect(margeDe({ margeImprevus: Number.NaN })).toBe(0)
    expect(margeDe({ margeImprevus: '10' as unknown as number })).toBe(0)
    expect(margeDe({ margeImprevus: 150 })).toBe(100)
  })

  it('montant de la marge et total, au centime', () => {
    expect(avecMarge(200, 10)).toEqual({ marge: 20, total: 220 })
    expect(avecMarge(99.99, 15)).toEqual({ marge: 15, total: 114.99 })
    expect(avecMarge(200, 0)).toEqual({ marge: 0, total: 200 })
  })

  it('ne change aucune quantité ni le total matériaux du devis', () => {
    const sans = devisGlobal(chantierTest(), pertes, prix)
    const avec = devisGlobal(chantierTest({ margeImprevus: 15 }), pertes, prix)
    expect(avec).toEqual(sans)
  })

  it('texte du devis : ligne à part seulement si une marge est choisie', () => {
    const d = devisGlobal(chantierTest(), pertes, prix)
    expect(texteDevis('Maison', d, [])).not.toMatch(/imprévus/)
    const t = texteDevis('Maison', { ...d, total: 200 }, [], 10)
    expect(t).toMatch(/TOTAL MATÉRIAUX TTC : 200,00/)
    expect(t).toMatch(/Marge pour imprévus \(10 %\) : 20,00/)
    expect(t).toMatch(/TOTAL AVEC MARGE TTC : 220,00/)
  })

  it('sauvegardes : ancien chantier sans marge = 0 ; la marge est relue', () => {
    const etat = { ...etatVide(7), chantiers: [chantierTest(), { ...chantierTest({ margeImprevus: 12.5 }), id: 'c2' }] }
    const lu = lireSauvegarde(exporterDonnees(etat), 7)
    expect(lu.ok).toBe(true)
    if (!lu.ok) return
    expect(margeDe(lu.etat.chantiers[0])).toBe(0)
    expect(margeDe(lu.etat.chantiers[1])).toBe(12.5)
  })

  it('les choix rapides 10 et 15 % ont leur source (lien, date)', () => {
    const s = SOURCES_FORMULES.find((x) => x.id === 'marge-imprevus')!
    expect(s.lien).toMatch(/^https:\/\//)
    expect(s.date).toBe('2026-12-01')
    expect(s.valeur).toMatch(/10 % et 15 %/)
  })
})

describe('Phase 2 : partage de la liste de courses', () => {
  const lignes = (c: Chantier) => devisGlobal(c, pertes, prix).familles.flatMap((f) => f.lignes)

  it('reste à acheter seulement : lignes cochées retirées, stock déduit', () => {
    const c = chantierTest()
    const l = lignes(c)
    const [a, b] = l
    const t = texteCourses('Maison', l, { coches: [a.cle], stock: { [b.cle]: 1 } }, false)
    expect(t.split('\n')[0]).toBe('Liste de courses – Maison')
    expect(t).not.toContain(`× ${a.nom} (`)
    expect(t).toContain(`${fmtNombre(b.quantite - 1, 1)} × ${b.nom} (${b.unite}), besoin ${fmtNombre(b.quantite, 1)} dont 1 déjà en stock`)
    expect(t).not.toMatch(/€/)
  })

  it('option « Inclure les prix » : montant par ligne et reste à acheter', () => {
    const l = lignes(chantierTest())
    const t = texteCourses('Maison', l, {}, true)
    const total = l.reduce((s, x) => s + x.quantite * x.prixUnitaire, 0)
    expect(t).toContain(`Reste à acheter : ${fmtEuro(Math.round(total * 100) / 100)} TTC`)
    expect(t).toMatch(/Prix indicatifs/)
  })

  it('ligne sans prix : « prix à compléter », jamais 0 €', () => {
    const l = lignes(chantierTest()).map((x, i) => (i === 0 ? { ...x, prixUnitaire: 0 } : x))
    const t = texteCourses('Maison', l, {}, true)
    expect(t).toContain(`× ${l[0].nom} (${l[0].unite}) : prix à compléter`)
    expect(t).toMatch(/\(1 prix à compléter\)/)
  })

  it('tout acheté : le texte le dit', () => {
    const l = lignes(chantierTest())
    expect(texteCourses('Maison', l, { coches: l.map((x) => x.cle) }, true)).toMatch(/Tout est acheté/)
  })

  describe('partagerTexte', () => {
    afterEach(() => vi.unstubAllGlobals())

    it('feuille de partage du téléphone quand elle existe', async () => {
      const share = vi.fn().mockResolvedValue(undefined)
      vi.stubGlobal('navigator', { share })
      expect(await partagerTexte('Titre', 'texte')).toBe('partage')
      expect(share).toHaveBeenCalledWith({ title: 'Titre', text: 'texte' })
    })

    it('partage fermé par l’utilisateur : rien d’autre', async () => {
      vi.stubGlobal('navigator', { share: vi.fn().mockRejectedValue(new DOMException('fermé', 'AbortError')) })
      expect(await partagerTexte('T', 'x')).toBe('annule')
    })

    it('sans partage (ou refusé) : copie du texte', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined)
      vi.stubGlobal('navigator', { clipboard: { writeText } })
      expect(await partagerTexte('T', 'x')).toBe('copie')
      vi.stubGlobal('navigator', { share: vi.fn().mockRejectedValue(new DOMException('non', 'NotAllowedError')), clipboard: { writeText } })
      expect(await partagerTexte('T', 'x')).toBe('copie')
      expect(writeText).toHaveBeenCalledTimes(2)
    })
  })
})

describe('Phase 3 : avant d’aller au magasin', () => {
  const liste = (c: Chantier, p = prix, etatPrix: Record<string, PrixModifie> = {}) => verificationsMagasin(c, devisGlobal(c, pertes, p), etatPrix)
  const ids = (l: ReturnType<typeof liste>) => l.map((x) => x.id)

  it('tirée de l’état du chantier, puis 4 rappels pratiques', () => {
    const l = liste(chantierTest())
    expect(ids(l)).toEqual(expect.arrayContaining(['conditionnements', 'stock', 'mesures', 'references', 'liste', 'transport', 'tickets']))
    expect(l.filter((x) => x.origine === 'rappel').map((x) => x.id)).toEqual(['references', 'liste', 'transport', 'tickets'])
    // aucun prix manquant avec les prix par défaut de ces deux fiches
    expect(ids(l)).not.toContain('prix-a-completer')
  })

  it('prix manquants : vérification avec le lien vers « Prix à vérifier »', () => {
    const c = chantierTest()
    const d = devisGlobal(c, pertes, prix)
    const sans = { ...d, familles: d.familles.map((f, i) => (i === 0 ? { ...f, lignes: f.lignes.map((l) => ({ ...l, prixUnitaire: 0 })) } : f)) }
    const v = verificationsMagasin(c, sans, {}).find((x) => x.id === 'prix-a-completer')!
    expect(v.titre).toMatch(/^Compléter \d+ prix manquants?$/)
    expect(v.lien?.vers).toBe('/prix/verifier')
  })

  it('stock noté : « Recompter » ; sinon « Noter ce que vous avez déjà »', () => {
    const c = chantierTest()
    const cle = devisGlobal(c, pertes, prix).familles[0].lignes[0].cle
    expect(liste(c).find((x) => x.id === 'stock')!.titre).toBe('Noter ce que vous avez déjà')
    expect(liste({ ...c, stock: { [cle]: 2 } }).find((x) => x.id === 'stock')!.titre).toBe('Recompter 1 article noté en stock')
  })

  it('pièce sans dimensions : nommée dans « Revérifier les mesures saisies »', () => {
    const c = chantierTest()
    const sans = { ...c, pieces: [{ ...c.pieces[0], nom: 'Garage', dims: undefined }] }
    const m = liste(sans).find((x) => x.id === 'mesures')!
    expect(m.titre).toBe('Revérifier les mesures saisies')
    expect(m.detail).toMatch(/^Garage :/)
  })

  it('prix saisi par l’utilisateur : n’est plus « estimé »', () => {
    const c = chantierTest()
    const lignes = devisGlobal(c, pertes, prix).familles.flatMap((f) => f.lignes)
    const estimes = (e: Record<string, PrixModifie>) => liste(c, prix, e).find((x) => x.id === 'prix-estimes')
    const avant = estimes({})
    const tous = Object.fromEntries(lignes.map((l) => [materiauDeLigne(l.cle), { valeur: 1, modifieLe: '2026-12-01T10:00:00Z', source: 'utilisateur' as const }]))
    expect(estimes(tous)).toBeUndefined()
    if (avant) expect(avant.titre).toMatch(/^Comparer \d+ prix estimés? avec l’étiquette$/)
  })

  it('cases cochées : mémorisées dans le chantier, relues depuis une sauvegarde', () => {
    const l = liste(chantierTest())
    expect(verifsFaites(l, ['transport', 'inconnue'])).toBe(1)
    const etat = { ...etatVide(7), chantiers: [chantierTest({ verifsMagasin: ['transport'] })] }
    const lu = lireSauvegarde(exporterDonnees(etat), 7)
    expect(lu.ok && lu.etat.chantiers[0].verifsMagasin).toEqual(['transport'])
    const abime = { ...etatVide(7), chantiers: [chantierTest({ verifsMagasin: 'transport' as unknown as string[] })] }
    expect(lireSauvegarde(exporterDonnees(abime), 7).ok).toBe(false)
  })

  it('aucune affirmation technique : pas de chiffre de norme ni de DTU dans les textes', () => {
    for (const x of liste(chantierTest())) expect(`${x.titre} ${x.detail}`).not.toMatch(/DTU|norme|NF /)
  })
})

describe('Phase 4 : détail des calculs (annexe du PDF)', () => {
  const reglages = lireReglagesMainOeuvre(undefined)
  const c = chantierTest()

  it('mesures lisibles, perte, valeurs calculées, fiabilité et main-d’œuvre avec statut', () => {
    const d = detailTravail(c.pieces[0].travaux[1], c.pieces[0], pertes, prix, reglages)!
    expect(d.piece).toBe('Salon')
    expect(d.nom).toBe('Carrelage sol')
    expect(d.mesures).toEqual(expect.arrayContaining([expect.objectContaining({ valeur: '4 m' }), expect.objectContaining({ valeur: '3 m' })]))
    expect(d.mesures.find((m) => /carreau/i.test(m.label))?.valeur).toMatch(/^\d+(,\d+)? × \d+(,\d+)? cm$/)
    expect(d.perte).toBe(10)
    expect(d.infos.length).toBeGreaterThan(0)
    expect(d.fiabilite.titre).toBeTruthy()
    expect(d.mo.etat).toBe('estimee')
    if (d.mo.etat === 'estimee') expect(['sourcee', 'estimee', 'deduite', 'indicative']).toContain(d.mo.statut)
    expect(d.sourceMO?.id).toBe('mo-saint-gobain')
    expect(d.calcul).toBeNull() // travail sans estimation enregistrée
  })

  it('ratios : ceux de la fiche, avec leur source et une date ; jamais ceux de la main-d’œuvre', () => {
    const ids = ratiosDe(trouverFiche('carrelage')!).map((s) => s.id)
    expect(ids).toEqual(expect.arrayContaining(['colle-carrelage', 'joint', 'pertes']))
    expect(ids.some((x) => x.startsWith('mo-') || x.startsWith('main-oeuvre'))).toBe(false)
    expect(ratiosDe(trouverFiche('carrelage-mural')!).map((s) => s.id)).not.toContain('colle-carrelage')
    for (const s of ratiosDe(trouverFiche('peinture')!)) expect(dateSource(s)).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('chaque fiche a au moins un ratio sourcé dans son détail', () => {
    for (const f of FICHES) expect(ratiosDe(f).length, f.id).toBeGreaterThan(0)
  })

  it('travail estimé : date et version des calculs ; fiche inconnue : ignorée', () => {
    const t = { ...c.pieces[0].travaux[0], calcul: { le: '2026-12-01T09:00:00Z', versionCalculs: VERSION_CALCULS, versionPrix: 7, prix: {} } }
    expect(detailTravail(t, c.pieces[0], pertes, prix, reglages)!.calcul).toEqual({ le: '2026-12-01T09:00:00Z', versionCalculs: VERSION_CALCULS })
    expect(detailTravail({ ...t, categorie: 'inconnue' }, c.pieces[0], pertes, prix, reglages)).toBeNull()
  })

  it('champs masqués ou vides absents ; ouvertures et choix écrits en clair', () => {
    const peinture = trouverFiche('peinture')!
    const m = mesuresDe(peinture, { longueur: 4, largeur: 3, hauteur: 2.5, ouvertures: { portes: 1, fenetres: 0, persoNb: 0, persoSurface: 1, surfPorte: 1.7, surfFenetre: 1.4 } })
    expect(m.find((x) => x.valeur.includes('porte'))?.valeur).toBe('1 porte de 1,7 m²')
    expect(m.every((x) => x.valeur !== '' && !x.valeur.includes('undefined') && !x.valeur.includes('null'))).toBe(true)
  })
})

describe('Phase 5 : estimation rapide', () => {
  const piece = { longueur: 4, largeur: 3, hauteur: 2.5 }

  it('les fiches proposées se calculent seules : des matériaux, aucun champ vide, aucun avertissement, jamais « pro »', () => {
    expect(FICHES_EXPRESS.length).toBe(11)
    for (const id of FICHES_EXPRESS) {
      const est = estimationExpress(id, piece)!
      expect(est, id).not.toBeNull()
      expect(fiabiliteDe(id).niveau, id).not.toBe('pro')
      const res = resultatTravail({ id: 't', categorie: id, entrees: est.entrees }, pertes)
      expect(res.lignes.length, id).toBeGreaterThan(0)
      expect(res.avertissements, id).toEqual([])
      expect(est.liens.length, id).toBeGreaterThan(0)
    }
  })

  it('mesures minimales : longueur et largeur, plus la hauteur seulement si la fiche s’en sert', () => {
    expect(estimationExpress('carrelage', { longueur: 4, largeur: 3, hauteur: null })).not.toBeNull()
    expect(estimationExpress('peinture', { longueur: 4, largeur: 3, hauteur: null })).toBeNull()
    expect(besoinHauteur('peinture')).toBe(true)
    expect(besoinHauteur('carrelage')).toBe(false)
    expect(estimationExpress('peinture', { longueur: 0, largeur: 3, hauteur: 2.5 })).toBeNull()
    expect(estimationExpress('cloison-placo', piece)).toBeNull() // fiche non proposée
    expect(estimationExpress('electricite', piece)).toBeNull()
  })

  it('même résultat que la fiche complète d’une pièce de mêmes dimensions (aucune logique dupliquée)', () => {
    for (const id of FICHES_EXPRESS) {
      const est = estimationExpress(id, piece)!
      const fiche = trouverFiche(id)!
      const commeSaisie = { ...fiche.defauts(), ...valeursPiece(id, est.dims, 'Pièce') }
      expect(est.entrees, id).toEqual(commeSaisie)
      // enregistré dans une pièce : les champs liés suivent ensuite les dimensions, comme un travail ordinaire
      const p = changerDimensions({ id: 'p', nom: 'Pièce', dims: est.dims, travaux: [{ id: 't', categorie: id, entrees: est.entrees, liens: est.liens }] }, { ...est.dims, longueur: 5 })
      expect(p.travaux[0].entrees, id).toEqual({ ...est.entrees, ...valeursPiece(id, { ...est.dims, longueur: 5 }, 'Pièce') })
    }
  })
})

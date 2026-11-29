import { describe, it, expect } from 'vitest'
import { exporterDonnees, lireSauvegarde, nomFichierSauvegarde, etatVide, type Etat } from './donnees'
import { construireDevis, texteCombinaison } from './devis'
import { prixAVerifier, type APrix } from './prix'
import { copierChantier, type Chantier } from './chantier'
import { GROUPES_PAR_ID, MATERIAUX_PAR_ID } from '../data/materiaux'
import type { Resultat } from './commun'

const chantier: Chantier = {
  id: 'c1',
  nom: 'Maison',
  creeLe: '2026-11-01T00:00:00.000Z',
  pieces: [{ id: 'p1', nom: 'Salon', travaux: [{ id: 't1', categorie: 'peinture', entrees: { longueur: 4 } }] }],
  coches: ['x'],
  formats: { 'peinture-murs': 'peinture-murs-5l' },
}
const etat: Etat = {
  ...etatVide(6),
  chantiers: [chantier],
  prix: { ciment: { valeur: 12, modifieLe: '2026-11-02', source: 'utilisateur' } },
}

describe('Sauvegarde : export et import', () => {
  it('nom du fichier travaux-AAAA-MM-JJ.json', () => {
    expect(nomFichierSauvegarde(new Date(2026, 0, 5))).toBe('travaux-2026-01-05.json')
  })
  it('un export se réimporte à l’identique', () => {
    const lu = lireSauvegarde(exporterDonnees(etat), 6)
    expect(lu.ok && lu.etat).toEqual(etat)
  })
  it('prix de l’utilisateur gardés, prix « auto » d’une ancienne version retirés', () => {
    const avecAuto = { ...etat, versionPrix: 5, prix: { ...etat.prix, sable: { valeur: 50, modifieLe: 'x', source: 'auto' as const } } }
    const lu = lireSauvegarde(exporterDonnees(avecAuto), 6)
    expect(lu.ok && Object.keys(lu.etat.prix)).toEqual(['ciment'])
  })
  it('refuse les fichiers invalides', () => {
    expect(lireSauvegarde('pas du json', 6).ok).toBe(false)
    expect(lireSauvegarde(JSON.stringify({ chantiers: [] }), 6).ok).toBe(false)
    const abime = { appli: 'travaux', chantiers: [{ id: 'c', nom: 'x', pieces: [{ id: 'p', nom: 'y', travaux: [{ id: 't' }] }] }] }
    expect(lireSauvegarde(JSON.stringify(abime), 6).ok).toBe(false)
    expect(lireSauvegarde(JSON.stringify({ appli: 'travaux', chantiers: [], prix: [] }), 6).ok).toBe(false)
  })
})

describe('Formats de pots', () => {
  const res = (id: string, quantite: number): Resultat => ({ lignes: [{ materiauId: id, quantite }], infos: [], avertissements: [] })
  const pots = (d: ReturnType<typeof construireDevis>) => d.familles.flatMap((f) => f.lignes)

  it('texte de la combinaison', () => {
    expect(texteCombinaison([{ nombre: 1, litres: 10 }, { nombre: 1, litres: 2.5 }])).toBe('1 pot de 10 L + 1 de 2,5 L')
    expect(texteCombinaison([{ nombre: 2, litres: 5 }])).toBe('2 pots de 5 L')
  })
  it('seuls les formats de même gamme et d’un volume nouveau s’ajoutent (le 10 L premier prix reste en comparaison)', () => {
    const g = GROUPES_PAR_ID['peinture-murs']
    const dix = g.pots.filter((p) => p.litres === 10)
    expect(dix.map((p) => p.prix ?? MATERIAUX_PAR_ID[p.materiauId].prix)).toEqual([51.9])
    expect(g.pots.every((p) => !p.prix || p.prix !== 10.9)).toBe(true)
    expect(GROUPES_PAR_ID['sous-couche'].pots.some((p) => p.litres === 0.75)).toBe(true)
    expect(GROUPES_PAR_ID['sous-couche'].pots.some((p) => /ne convient pas/.test(p.nom ?? ''))).toBe(false)
  })
  it('la combinaison la moins chère couvre le besoin', () => {
    const d = construireDevis([res('peinture-murs', 7)], {})
    const lignes = pots(d)
    const litres = lignes.reduce((s, l) => s + GROUPES_PAR_ID['peinture-murs'].pots.find((p) => l.cle.endsWith(`:${p.materiauId}`))!.litres * l.quantite, 0)
    expect(litres).toBeGreaterThanOrEqual(7)
    expect(d.total).toBeCloseTo(51.9, 2) // un pot de 10 L milieu de gamme (Ripolin)
    expect(d.formats[0].combinaison).toBe('1 pot de 10 L')
  })
  it('un format sans prix est ignoré', () => {
    const prixNuls = Object.fromEntries(GROUPES_PAR_ID['peinture-murs'].pots.filter((p) => !p.prix).map((p) => [p.materiauId, 0]))
    const d = construireDevis([res('peinture-murs', 3)], prixNuls)
    expect(pots(d).every((l) => l.prixUnitaire > 0)).toBe(true)
  })
  it('format choisi à la main', () => {
    const d = construireDevis([res('peinture-murs', 7)], {}, { 'peinture-murs': 'peinture-murs-2_5l' })
    expect(pots(d)).toHaveLength(1)
    expect(pots(d)[0].quantite).toBe(3)
    expect(d.formats[0].choix).toBe('peinture-murs-2_5l')
  })
})

describe('Prix à vérifier', () => {
  const m = (id: string, statut: APrix['statut'], date?: string): APrix => ({ id, nom: id, statut, sources: date ? [{ date }] : [] })
  const auj = new Date('2026-11-29')
  it('estimés d’abord, puis relevés de plus de 60 jours, triés par usages ; prix de l’utilisateur exclus', () => {
    const liste = prixAVerifier(
      [m('a', 'releve', '2026-01-01'), m('b', 'estime'), m('c', 'estime'), m('d', 'releve', '2026-11-16'), m('e', 'releve', '2026-02-01'), m('f', 'estime')],
      { f: { valeur: 1, modifieLe: '2026-11-01', source: 'utilisateur' } },
      { c: 3, e: 2 },
      auj,
    )
    expect(liste.map((x) => x.m.id)).toEqual(['c', 'b', 'e', 'a'])
    expect(liste.map((x) => x.raison)).toEqual(['estime', 'estime', 'ancien', 'ancien'])
  })
  it('un prix mis à jour automatiquement récemment n’est plus ancien', () => {
    const liste = prixAVerifier([m('a', 'releve', '2026-01-01')], { a: { valeur: 2, modifieLe: '2026-11-20', source: 'auto' } }, {}, auj)
    expect(liste).toEqual([])
  })
})

describe('Dupliquer', () => {
  it('copie un chantier avec de nouveaux identifiants, sans les cases cochées', () => {
    let n = 0
    const copie = copierChantier(chantier, () => `id${++n}`)
    expect(copie.nom).toBe('Maison (copie)')
    expect([copie.id, copie.pieces[0].id, copie.pieces[0].travaux[0].id]).toEqual(['id1', 'id2', 'id3'])
    expect(copie.pieces[0].nom).toBe('Salon')
    expect(copie.coches).toEqual([])
    expect(copie.formats).toEqual(chantier.formats)
    expect(copie.pieces[0].travaux[0].entrees).not.toBe(chantier.pieces[0].travaux[0].entrees)
  })
})

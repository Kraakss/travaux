// Rien ne déborde en largeur sur les écrans principaux (360, 390, 430 px ; clair et sombre).
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// un chantier rempli, avec des noms longs pour chercher les débordements
// shortcut: état écrit à la main (le code de l'appli importe du JSON, non chargeable ici) ; versionPrix absente = migration normale
const ETAT = {
  prix: {},
  majPrix: { misAJour: null, verifieLe: null },
  chantiers: [
    {
      id: 'c',
      nom: 'Maison de campagne des grands-parents à Saint-Rémy-de-Provence',
      creeLe: '2026-11-30T10:00:00Z',
      depenses: [{ id: 'd', date: '2026-11-30', libelle: 'Peinture et rouleaux pour toute la maison', magasin: 'Brico Dépôt Artigues', montant: 123.45 }],
      stock: {},
      margeImprevus: 10,
      verifsMagasin: ['transport'],
      pieces: [
        {
          id: 'p',
          nom: 'Chambre parentale avec dressing',
          dims: { longueur: 4.2, largeur: 3.1, hauteur: 2.5, portes: 1, fenetres: 1 },
          liens: [],
          travaux: [
            { id: 't', categorie: 'peinture', entrees: { longueur: 4.2, largeur: 3.1, hauteur: 2.5 } },
            { id: 't2', categorie: 'carrelage', entrees: { longueur: 4.2, largeur: 3.1 } },
            { id: 't3', categorie: 'plafond-placo', entrees: { longueur: 4.2, largeur: 3.1 } },
          ],
        },
      ],
    },
  ],
}

const ECRANS = [
  '#/',
  '#/chantier/c',
  '#/chantier/c/piece/p',
  '#/chantier/c/piece/p/travail/t',
  '#/chantier/c/piece/p/travail/t/chantier',
  '#/chantier/c/piece/p/travail/t3',
  '#/chantier/c/devis',
  '#/chantier/c/courses',
  '#/chantier/c/magasin',
  '#/estimation/carrelage',
  '#/chantier/c/depenses',
  '#/prix',
  '#/prix/verifier',
  '#/reglages',
  '#/reglages/sources',
  '#/reglages/donnees',
  '#/reglages/main-oeuvre',
  '#/chantier/c/plusieurs',
  '#/chantier/c/plusieurs/peinture',
]

test.beforeEach(async ({ page }) => {
  await page.addInitScript((etat) => {
    localStorage.setItem('travaux:intro-vue', '1')
    if (!localStorage.getItem('travaux:v1')) localStorage.setItem('travaux:v1', etat)
  }, JSON.stringify(ETAT))
})

for (const largeur of [360, 390, 430])
  for (const theme of ['light', 'dark'] as const)
    test(`aucun débordement à ${largeur} px, thème ${theme === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
      await page.setViewportSize({ width: largeur, height: 800 })
      await page.emulateMedia({ colorScheme: theme })
      const debordements: string[] = []
      for (const ecran of ECRANS) {
        await page.goto(ecran)
        await page.locator('main').waitFor()
        // détails repliés ouverts : leur contenu doit tenir aussi
        await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)))
        const trop = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        if (trop > 1) debordements.push(`${ecran} (+${trop} px)`)
      }
      expect(debordements).toEqual([])
    })

// Accessibilité (axe-core, WCAG 2.2 AA) sur les mêmes écrans, clair et sombre (les contrastes changent).
// Bloquant : gravité « serious » ou « critical ». Le reste est seulement noté dans le rapport du test.
// Exceptions connues (règle axe → raison) : voir docs/outillage-developpement.md.
const EXCEPTIONS_AXE: Record<string, string> = {}

for (const theme of ['light', 'dark'] as const)
  test(`accessibilité WCAG 2.2 AA, thème ${theme === 'light' ? 'clair' : 'sombre'}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme })
    const bloquants: string[] = []
    const mineurs: string[] = []
    for (const ecran of ECRANS) {
      await page.goto(ecran)
      await page.locator('main').waitFor()
      await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)))
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .disableRules(Object.keys(EXCEPTIONS_AXE))
        .analyze()
      for (const v of violations) {
        const ligne = `${ecran} : ${v.id} (${v.impact}, ${v.nodes.length}×) ${v.nodes[0]?.target.join(' ')}`
        if (v.impact === 'serious' || v.impact === 'critical') bloquants.push(ligne)
        else mineurs.push(ligne)
      }
    }
    if (mineurs.length) info.annotations.push({ type: 'axe non bloquant', description: mineurs.join('\n') })
    expect(bloquants).toEqual([])
  })

// Estimation rapide remplie (l'état de la carte n'est pas enregistré : on la remplit) : débordement à 360 px et axe, clair et sombre
for (const theme of ['light', 'dark'] as const)
  test(`estimation rapide remplie : 360 px et accessibilité, thème ${theme === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.emulateMedia({ colorScheme: theme })
    await page.goto('#/')
    await page.getByText('Estimation rapide').click()
    await page.getByRole('textbox', { name: /^Longueur/ }).fill('4,2')
    await page.getByRole('textbox', { name: /^Largeur/ }).fill('3,1')
    await page.getByRole('textbox', { name: /^Hauteur/ }).fill('2,5')
    await expect(page.locator('.express .achat').first()).toBeVisible()
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)))
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
    const graves = async () =>
      (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${v.id} ${v.nodes[0]?.target.join(' ')}`)
    expect(await graves()).toEqual([])
    // Affiner : fiche complète pré-remplie, non enregistrée
    await page.getByRole('button', { name: /Affiner/ }).click()
    await expect(page.getByText(/Estimation non enregistrée/)).toBeVisible()
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)))
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
    expect(await graves()).toEqual([])
  })

// Captures de contrôle (CAPTURES=1 npm run e2e) : accueil, fiche, devis, icône
test('captures de contrôle', async ({ page }) => {
  test.skip(!process.env.CAPTURES, 'seulement avec CAPTURES=1')
  const dossier = 'test-results/captures'
  await page.goto('#/')
  await page.screenshot({ path: `${dossier}/1-accueil.png` })
  await page.goto('#/chantier/c/piece/p/travail/t3')
  await page.screenshot({ path: `${dossier}/2-fiche.png`, fullPage: true })
  await page.goto('#/chantier/c/devis')
  await page.screenshot({ path: `${dossier}/3-devis.png` })
  await page.setViewportSize({ width: 300, height: 300 })
  await page.goto('pwa-512.png')
  await page.screenshot({ path: `${dossier}/4-icone.png` })
})

// Bulle du total de la pièce : à 360 px, un total long reste entier dans sa bulle après l'ouverture de la pièce
// (la zone qui défile écrasait la bulle, qui masque son débordement, dès que la pièce avait plusieurs travaux)
test('total long entièrement visible dans sa bulle à 360 px', async ({ page }) => {
  const peinture = (i: number) => ({ id: `p${i}`, categorie: 'peinture', entrees: { longueur: 4.2, largeur: 3.1, hauteur: 2.5 } })
  const etat = {
    ...ETAT,
    chantiers: [{ ...ETAT.chantiers[0], pieces: [{
      id: 'h', nom: 'Hangar', dims: { longueur: 90, largeur: 90, hauteur: 2.5, portes: 0, fenetres: 0 }, liens: [],
      travaux: [{ id: 'c1', categorie: 'carrelage', entrees: { longueur: 90, largeur: 90 } }, peinture(1), peinture(2), peinture(3)],
    }] }],
  }
  await page.addInitScript((e) => localStorage.setItem('travaux:v1', e), JSON.stringify(etat))
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('#/chantier/c')
  await page.locator('a[href="#/chantier/c/piece/h"]').click()
  const montant = page.locator('.bande-total strong')
  await expect(montant).toHaveText(/^\d{3}\s\d{3},\d{2}\s€$/)
  await page.waitForTimeout(600) // fin des animations d'ouverture
  const mesure = await page.evaluate(() => {
    const b = document.querySelector('.bande-total')!
    const rb = b.getBoundingClientRect()
    const rs = b.querySelector('strong')!.getBoundingClientRect()
    return { coupe: b.scrollHeight - b.clientHeight, dedans: rs.left >= rb.left && rs.right <= rb.right && rs.top >= rb.top && rs.bottom <= rb.bottom }
  })
  expect(mesure.coupe).toBeLessThanOrEqual(1)
  expect(mesure.dedans).toBe(true)
})

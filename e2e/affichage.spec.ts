// Rien ne déborde en largeur sur les écrans principaux (360, 390, 430 px ; clair et sombre).
import { test, expect } from '@playwright/test'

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
  '#/chantier/c/piece/p/travail/t3',
  '#/chantier/c/devis',
  '#/chantier/c/courses',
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

// Parcours complet d'un utilisateur, en ligne puis hors ligne.
import { test, expect, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    // pas d'introduction ; pas de feuille de partage du système (la sauvegarde part en téléchargement)
    localStorage.setItem('travaux:intro-vue', '1')
    Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true })
  })
  page.on('dialog', (d) => d.accept())
})

const champ = (page: Page, nom: RegExp) => page.getByRole('textbox', { name: nom })

async function parcours(page: Page, nom: string) {
  // 1. chantier et pièce
  await page.getByLabel('Nom du chantier').fill(nom)
  await page.getByRole('button', { name: 'Créer' }).click()
  await page.getByLabel('Nom de la nouvelle pièce').fill('Salon')
  await page.getByRole('button', { name: 'Ajouter' }).click()
  await page.getByRole('link', { name: /Salon/ }).click()

  // 2. dimensions de la pièce
  await champ(page, /^Longueur/).fill('4')
  await champ(page, /^Largeur/).fill('3')
  await champ(page, /^Hauteur/).fill('2,5')

  // 3. un travail : peinture, ses quantités
  await page.getByRole('button', { name: 'Ajouter un travail' }).click()
  await page.getByPlaceholder('Chercher : peinture, carrelage…').fill('peinture')
  await page.getByRole('link', { name: 'Peinture' }).click()
  await expect(page.getByRole('heading', { name: 'À acheter' })).toBeVisible()
  await expect(page.locator('.achat').first()).toBeVisible()
  await expect(page.getByText('Calcul courant')).toBeVisible()
  await page.getByRole('button', { name: 'Ajouter à la pièce' }).click()
  const totalPiece = page.getByLabel('Cette pièce, TTC')
  const avant = await totalPiece.innerText()

  // 4. dimensions modifiées : le travail lié suit
  await page.locator('.dims > summary').click()
  await champ(page, /^Longueur/).fill('6')
  await expect(totalPiece).not.toHaveText(avant)

  // 5. devis
  await totalPiece.getByRole('link', { name: 'Devis' }).click()
  await expect(page.locator('.ecran-devis').getByText(/Estimé le/)).toBeVisible()
  await expect(page.locator('.bande-total').getByText('Total TTC')).toBeVisible()

  // 6. liste de courses : cocher un achat
  await page.getByRole('link', { name: 'Liste de courses' }).click()
  const reste = page.locator('.bande-total .ligne').first()
  const texteAvant = await reste.innerText()
  await page.locator('.course input[type="checkbox"]').first().check()
  await expect(reste).not.toHaveText(texteAvant)

  // 7. dépenses
  await page.goto(page.url().replace(/\/courses$/, ''))
  await page.getByRole('link', { name: 'Dépenses' }).click()
  await page.getByRole('button', { name: 'Ajouter une dépense' }).click()
  const feuille = page.getByRole('dialog')
  await feuille.getByRole('textbox').first().fill('50')
  await feuille.getByPlaceholder('ex. Carrelage, colle, outils…').fill('Peinture')
  await feuille.getByRole('button', { name: 'Enregistrer la dépense' }).click()
  await expect(page.getByText('Peinture', { exact: true }).first()).toBeVisible()

  // 8. sauvegarde exportée, chantier supprimé, sauvegarde restaurée
  await page.goto('#/reglages/donnees')
  await expect(page.getByText(/Enregistré sur ce téléphone/)).toBeVisible()
  const [fichier] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Sauvegarder dans un fichier' }).click()])
  const chemin = await fichier.path()
  await page.goto('#/')
  await page.getByRole('button', { name: `Supprimer ${nom}` }).click()
  await expect(page.getByText(nom)).toHaveCount(0)
  await page.goto('#/reglages/donnees')
  await page.locator('input[type="file"]').setInputFiles(chemin)
  await expect(page.getByText(/Sauvegarde restaurée : 1 chantier/)).toBeVisible()
  await page.goto('#/')
  await expect(page.getByText(nom)).toBeVisible()
  await expect(page.getByText(/dépensés sur/)).toBeVisible()
}

test('parcours complet en ligne', async ({ page }) => {
  await page.goto('./')
  await parcours(page, 'Maison en ligne')
})

test('même parcours hors ligne (après une première visite)', async ({ page, context }) => {
  await page.goto('./')
  // première visite : le service worker s'installe et met l'appli en cache
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await page.reload()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Mes chantiers' })).toBeVisible()
  await parcours(page, 'Maison hors ligne')
  await context.setOffline(false)
})

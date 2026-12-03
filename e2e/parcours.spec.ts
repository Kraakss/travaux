// Parcours complet d'un utilisateur, en ligne puis hors ligne.
import { test, expect, type Page } from '@playwright/test'

test.beforeEach(async ({ page, context }) => {
  await page.addInitScript(() => {
    // pas d'introduction ; pas de feuille de partage du système (la sauvegarde part en téléchargement, les textes sont copiés)
    localStorage.setItem('travaux:intro-vue', '1')
    Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true })
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
  })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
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

  // 5 bis. marge pour imprévus (ligne à part) et détail des calculs dans le PDF
  await page.getByRole('button', { name: '10 %' }).click()
  await expect(page.locator('.bande-total').getByText('Marge pour imprévus (10 %)')).toBeVisible()
  await expect(page.locator('.bande-total').getByText('Total avec marge TTC')).toBeVisible()
  await expect(page.locator('.imp-detail')).toHaveCount(0)
  await page.getByRole('checkbox', { name: /Inclure le détail des calculs/ }).check()
  await expect(page.locator('.imp-detail .imp-travail')).toHaveCount(1)
  await expect(page.locator('.imp-marge')).toHaveCount(1)
  // le total avec main-d'œuvre comprend la marge (ligne libellée)
  await page.getByRole('checkbox', { name: 'Inclure la main-d’œuvre' }).check()
  await expect(page.locator('.main-oeuvre').getByText(/matériaux TTC \+ marge pour imprévus \+ main-d’œuvre TTC/)).toBeVisible()

  // 6. liste de courses : cocher un achat
  await page.getByRole('link', { name: 'Liste de courses' }).click()
  const reste = page.locator('.bande-total .ligne').first()
  const texteAvant = await reste.innerText()
  await page.locator('.course input[type="checkbox"]').first().check()
  await expect(reste).not.toHaveText(texteAvant)

  // 6 bis. partager la liste (ici : copiée), avec les prix
  await page.getByRole('checkbox', { name: 'Inclure les prix' }).check()
  await page.getByRole('button', { name: 'Partager la liste' }).click()
  await expect(page.getByText('Liste copiée')).toBeVisible()
  const copie = await page.evaluate(() => navigator.clipboard.readText())
  expect(copie).toContain(`Liste de courses – ${nom}`)
  expect(copie).toContain('Reste à acheter')

  // 6 ter. avant d'aller au magasin : une case cochée reste cochée
  await page.getByRole('link', { name: 'Avant d’aller au magasin' }).click()
  await expect(page.getByRole('heading', { name: 'Avant d’aller au magasin' })).toBeVisible()
  await page.getByRole('checkbox', { name: /Prévoir le transport/ }).check()
  await page.reload()
  await expect(page.getByRole('checkbox', { name: /Prévoir le transport/ })).toBeChecked()
  await expect(page.getByText('1 sur')).toBeVisible()

  // 7. dépenses, réunies avec la liste de courses : onglet « Courses » du chantier, puis « Ajouter un autre achat »
  await page.goto(page.url().replace(/\/magasin$/, ''))
  await page.locator('.onglets-chantier').getByRole('link', { name: 'Courses' }).click()
  await page.getByRole('button', { name: 'Ajouter un autre achat' }).click()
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
  // accueil : le budget comprend la marge, sur une ligne à part
  await expect(page.getByText(/marge pour imprévus \(10 %\)/)).toBeVisible()
}

test('estimation rapide sur l’accueil, puis enregistrée ou affinée', async ({ page }) => {
  await page.goto('./')
  await page.getByText('Estimation rapide').click()
  await page.getByLabel('Travail').selectOption({ label: 'Peinture' })
  await champ(page, /^Longueur/).fill('4')
  await champ(page, /^Largeur/).fill('3')
  await expect(page.getByText('Saisissez les mesures')).toBeVisible() // la peinture a besoin de la hauteur
  await champ(page, /^Hauteur/).fill('2,5')
  await expect(page.getByText(/Soit 12 m² au sol et 35 m² de murs/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'À acheter' })).toBeVisible()
  await expect(page.locator('.achat').first()).toBeVisible()
  await expect(page.getByText('Calcul courant')).toBeVisible()
  // rien n'est créé tant qu'on n'enregistre pas
  await expect(page.locator('.liste .carte')).toHaveCount(0)
  await page.getByRole('button', { name: 'Enregistrer comme chantier' }).click()
  await expect(page.getByRole('heading', { name: 'Estimation : Peinture' })).toBeVisible()
  await expect(page.locator('.carte-lien')).toContainText('12 m²')

  // Affiner : la fiche complète pré-remplie, rien n'est créé tant qu'on n'enregistre pas (carrelage : pas de hauteur)
  const affiner = async () => {
    await page.getByText('Estimation rapide').click()
    await page.getByLabel('Travail').selectOption({ label: 'Carrelage sol' })
    await champ(page, /^Longueur/).fill('4')
    await champ(page, /^Largeur/).fill('3')
    await page.getByRole('button', { name: /Affiner/ }).click()
    await expect(page.getByRole('heading', { name: 'Carrelage sol' })).toBeVisible()
    await expect(page.getByText(/Estimation non enregistrée/)).toBeVisible()
  }
  await page.goto('./')
  await affiner()
  await expect(champ(page, /^Longueur/)).toHaveValue('4')
  await page.goBack()
  await expect(page.locator('.liste .carte')).toHaveCount(1)
  await affiner()
  await page.getByRole('button', { name: 'Enregistrer comme chantier' }).click()
  await expect(page.getByRole('heading', { name: 'Estimation : Carrelage sol' })).toBeVisible()
  await page.goto('./')
  await expect(page.locator('.liste .carte')).toHaveCount(2)
  // page d'affinage rechargée : rien n'était enregistré, on le dit
  await page.goto('#/estimation/carrelage')
  await expect(page.getByText('Estimation à refaire')).toBeVisible()
})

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

test('« Appliquer à plusieurs pièces » garde les réglages de la fiche (navigateur avec transitions de page)', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('travaux:v1')) return
    localStorage.setItem('travaux:v1', JSON.stringify({ chantiers: [{ id: 'c', nom: 'Maison', creeLe: '2026-12-03', pieces: [
      { id: 'p1', nom: 'Salon', travaux: [{ id: 't', categorie: 'peinture', entrees: { couches: 3 } }] },
      { id: 'p2', nom: 'Chambre', travaux: [] },
    ] }], prix: {} }))
  })
  await page.goto('./#/chantier/c/piece/p1/travail/t')
  // le bug ne se voit qu'avec les View Transitions (Chrome) : on s'assure qu'elles sont là
  expect(await page.evaluate(() => 'startViewTransition' in document)).toBe(true)
  await page.getByRole('link', { name: 'Appliquer à plusieurs pièces' }).click()
  await expect(page).toHaveURL(/plusieurs\/peinture/)
  // la pièce d'origine a déjà ce travail : décochée ; les réglages (3 couches) sont repris
  await expect(page.getByRole('checkbox', { name: /Salon/ })).not.toBeChecked()
  await expect(page.getByRole('checkbox', { name: /Chambre/ })).toBeChecked()
  await expect(page.getByRole('textbox', { name: /Nombre de couches/ })).toHaveValue('3')
})

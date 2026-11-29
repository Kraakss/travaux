# Travaux — mémo pour Claude

## L'appli
PWA React + TypeScript (Vite) qui calcule les matériaux des travaux de maison et un devis global TTC.
Organisation : chantier → pièces → travaux (un travail = une fiche de calcul remplie).
Déployée sur GitHub Pages (dépôt Kraakss/travaux, base `/travaux/`). Données gardées dans le navigateur (localStorage, clé `travaux:v1`).

## Où est quoi
- `src/calculs/` : une fiche de calcul par fichier (plafond.ts, cloison.ts, sols.ts…), liste dans `index.ts` (`FICHES`, `GROUPES_FICHES`).
  Outils communs (`arrondiSup`, `nb`, `div`) dans `commun.ts` ; devis et regroupement des quantités dans `devis.ts` ; prix dans `prix.ts`.
  Sauvegarde / restauration (fichier JSON) dans `donnees.ts` ; duplication et usages dans `chantier.ts` ; tri « prix à vérifier » dans `prix.ts`.
  Tests : `src/calculs/*.test.ts` (calculs, nouvelles-fiches, fonctions, piece, formes, suivi).
- Écrans : Données, Liste de courses (`chantier.coches`, prix payés `chantier.payes`), Prix à vérifier, formats de pots (`chantier.formats`).
- Suivi réel : onglet Dépenses (`DepensesPage`, `chantier.depenses`) ; `bilanDepenses` / `ecartBudget` (chantier.ts) ; jauge `Jauge`.
- Photos : IndexedDB `travaux-photos` (`src/ui/photosStockage.ts`, JAMAIS localStorage), compressées 1280 px JPEG 0,7 ;
  galerie `src/ui/Photos.tsx` ; règles pures `src/calculs/photos.ts`. Effacées avec leur chantier, pièce ou travail.
- Dimensions de pièce (`piece.dims`) : `src/calculs/piece.ts` (valeurs dérivées, `LIENS_FICHES` = champs de chaque fiche remplis
  par la pièce). Un travail garde `liens` (champs encore liés) ; `changerDimensions` les met à jour. Champ absent = non lié.
  Forme (`dims.forme`, absente = rectangle) : L/U/T à 4 cotes, mur par mur (dernier calculé, `croisement` bloque), Gauss ; `formeLibre`
  reste prioritaire. Écran : `src/ui/DessinPiece.tsx` (plan coté SVG).
- `src/calculs/ajustements.ts` : `entreesEffectives` règle les entrées AVANT les calculateurs (inchangés) : difficulté de pose
  (`difficulte`, ±5 points de perte, fiches de `FICHES_DECOUPE`) et état des murs (`support`, rendement peinture ×1,1 / ×0,7).
  Absent = comportement d'avant. Devis PDF : `.impression` dans DevisPage + `@media print` A4 (`devisParPiece`).
- `src/data/materiaux.ts` : catalogue, familles, `VERSION_PRIX` ; `src/data/prix-sources.json` : prix par défaut et leurs sources.
- `src/data/sources-formules.ts` : écran « Sources des calculs » (`/reglages/sources`).
- `scripts/maj-prix.mjs` : lit les pages produits (JSON-LD), écrit `public/prix.json`. `--sources` met aussi à jour prix-sources.json (à la main, après vérification).
- `src/store.tsx` : état de l'appli ; `src/pages/` : écrans ; `src/ui/` : composants.
- `.github/workflows/` : `deploy.yml` (push sur main → tests, build, Pages) ; `maj-prix.yml` (lundi, redéploie si un prix change).

## Commandes
- `npm test` (Vitest) ; `npm run build` (TypeScript + `dist/`) ; `npm run dev` ; `npm run prix` (depuis le PC de Kevin)
- Déploiement : `git push` sur main (automatique) ; vérifier ensuite HTTP 200. Playwright : vider le service worker
  (`navigator.serviceWorker` + `caches`) avant de tester un nouveau build, sinon l'ancienne version s'affiche.

## Règles du projet
- Chaque calculateur est une fonction pure (`calculer`) avec un test ; fractions puis `arrondiSup` (tolérance 1e-9).
- Sable, gravillons, béton prêt et hérisson : arrondis aux 0,5 m³ supérieurs (voir devis.ts).
- Un prix modifié par l'utilisateur n'est JAMAIS écrasé (`migrerPrix`). Prix par défaut mis à jour : incrémenter `version`.
- Pots de peinture : combinaison la moins chère, « comparaison » avec volume et prix = formats en plus (`formatsComparaison`).
- Prix TTC, statut « releve » (avec lien) ou « estime ». Brico Dépôt bloque les serveurs GitHub : les prix se mettent à jour depuis le PC, jamais de contournement d'un blocage (403, captcha…).
- 6 familles de fiches (Cloisons et doublage, Isolation, Maçonnerie, Sols et murs, Extérieur, Réseaux). Ajouter une fiche = un fichier dans src/calculs + l'ajouter dans `FICHES` avec son `groupe` + un test (+ ses liens dans `LIENS_FICHES`).
- Sauvegardes : `FORMAT_SAUVEGARDE` (donnees.ts, 3) à incrémenter si le format change ; anciens fichiers acceptés ; photos en option.

## Design (voir docs/design.md)
- Couleurs, rayons, espacements : variables CSS en tête de `src/styles.css` (`light-dark()`, thème forcé par `html[data-theme]`).
  Jamais de couleur en dur dans un composant ; une seule action principale jaune (`.bouton.principal`) par écran.
- Composants : `src/ui/Composants.tsx` (Vide, Pastille, FeuilleBasse, BandeTotal, Recherche, OngletsChantier, Jauge), `.carte`, `.bouton`.
  Aides des champs techniques : `src/ui/aides.ts` ; thème et introduction : `src/ui/affichage.ts`.
- Icônes Lucide (`lucide-react`), fiches dans `src/components/icones` (même trait) ; aucun emoji. Police Atkinson Hyperlegible
  (woff2 précachés pour le hors-ligne). Cibles ≥ 48 px, contraste AA, rien de coupé à 390 px.

## Préférences de Kevin
- Débutant complet en code : réponses simples, en français, sans jargon.
- Préfère un seul gros prompt autonome à plusieurs petits : travailler seul jusqu'au bout.
- Vérification minimale : tests, build, HTTP 200. Pas de captures d'écran.
- Toujours indiquer le modèle et le niveau d'effort conseillés pour la tâche suivante.

## Outils
- Context7 : l'utiliser d'office pour la documentation de React, Vite, vite-plugin-pwa et Vitest.
- Travail d'interface : skill frontend-design, avec ces contraintes : appli de chantier sur téléphone, lisible, gros boutons, peu d'informations par écran, rapide.
- Playwright : seulement si Kevin le demande explicitement (consomme ses limites d'usage).

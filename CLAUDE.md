# Travaux — mémo pour Claude

## L'appli
PWA React + TypeScript (Vite) qui calcule les matériaux des travaux de maison et un devis global TTC.
Organisation : chantier → pièces → travaux (un travail = une fiche de calcul remplie).
Déployée sur GitHub Pages (dépôt Kraakss/travaux, base `/travaux/`). Données gardées dans le navigateur (localStorage, clé `travaux:v1`).

## Où est quoi
- `src/calculs/` : une fiche de calcul par fichier (plafond.ts, cloison.ts, sols.ts…), liste dans `index.ts` (`FICHES`, `GROUPES_FICHES`).
  Outils communs (`arrondiSup`, `nb`, `div`) dans `commun.ts` ; devis et regroupement des quantités dans `devis.ts` ; prix dans `prix.ts`.
  Sauvegarde / restauration (fichier JSON) dans `donnees.ts` ; duplication et usages dans `chantier.ts` ; tri « prix à vérifier » dans `prix.ts`.
  Tests : `calculs.test.ts`, `nouvelles-fiches.test.ts`, `fonctions.test.ts`, `piece.test.ts`.
- Écrans ajoutés : Données (`/reglages/donnees`), Liste de courses (`/chantier/:cid/courses`, cases cochées dans `chantier.coches`),
  Prix à vérifier (`/prix/verifier`), choix des formats de pots dans le devis (`chantier.formats`).
- Dimensions de pièce (`piece.dims`) : `src/calculs/piece.ts` (valeurs dérivées, `LIENS_FICHES` = champs de chaque fiche remplis
  par la pièce). Un travail garde `liens` (champs encore liés) ; `changerDimensions` les met à jour. Champ absent = non lié.
- `src/data/materiaux.ts` : catalogue des matériaux, familles, `VERSION_PRIX`.
- `src/data/prix-sources.json` : prix par défaut (version, date, statut, liens enseignes).
- `src/data/sources-formules.ts` + `src/pages/SourcesPage.tsx` : écran « Sources des calculs » (route `/reglages/sources`).
- `scripts/maj-prix.mjs` : lit les pages produits (JSON-LD), écrit `public/prix.json`. `--sources` met aussi à jour prix-sources.json (à la main, après vérification).
- `src/store.tsx` : état de l'appli ; `src/pages/` : écrans ; `src/ui/` : composants.
- `.github/workflows/` : `deploy.yml` (push sur main → tests, build, Pages) ; `maj-prix.yml` (lundi, redéploie si un prix change).

## Commandes
- `npm test` (Vitest) ; `npm run build` (TypeScript + `dist/`) ; `npm run dev` (appli en local)
- `npm run prix` : mise à jour des prix (à lancer depuis le PC de Kevin)
- Déploiement : `git push` sur main (automatique) ; vérifier ensuite que la page renvoie HTTP 200.

## Règles du projet
- Chaque calculateur est une fonction pure (`calculer`) avec au moins un test.
- Quantités calculées en fractions, puis arrondies à l'unité supérieure avec `arrondiSup` (tolérance 1e-9).
- Sable, gravillons, béton prêt et hérisson : arrondis aux 0,5 m³ supérieurs (voir devis.ts).
- Un prix modifié par l'utilisateur n'est JAMAIS écrasé (`migrerPrix` ne remplace que les prix non modifiés).
- À chaque mise à jour des prix par défaut : incrémenter `version` dans prix-sources.json.
- Peinture, plafond, sous-couche : combinaison de pots la moins chère ; les « comparaison » avec un volume (« 10 L ») et un prix
  deviennent des formats en plus (`formatsComparaison` dans materiaux.ts) ; un format sans prix est ignoré.
- Tous les prix sont TTC ; statut « releve » (avec lien) ou « estime ».
- Brico Dépôt bloque les serveurs GitHub : les prix se mettent à jour depuis le PC, jamais de contournement d'un blocage (403, captcha…).
- Menu des fiches en 6 familles : Cloisons et doublage, Isolation, Maçonnerie, Sols et murs, Extérieur, Réseaux.
  Ajouter une fiche = un fichier dans src/calculs + l'ajouter dans `FICHES` avec son `groupe` + un test (+ ses liens dans `LIENS_FICHES`).
- Sauvegardes : `FORMAT_SAUVEGARDE` (donnees.ts) à incrémenter si le format change ; les anciens fichiers restent acceptés.

## Design (voir docs/design.md)
- Couleurs, rayons, espacements : variables CSS en tête de `src/styles.css` (`light-dark()`, thème forcé par `html[data-theme]`).
  Jamais de couleur en dur dans un composant ; une seule action principale jaune (`.bouton.principal`) par écran.
- Composants : `src/ui/Composants.tsx` (Vide, Pastille, FeuilleBasse, BandeTotal, Recherche) + classes `.carte`, `.champ`, `.bouton`.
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

# Travaux — mémo pour Claude
## L'appli
PWA React + TypeScript (Vite) : matériaux et devis TTC des travaux de maison ; chantier → pièces → travaux (une fiche remplie). GitHub Pages
(Kraakss/travaux, `/travaux/`), données dans le navigateur (`travaux:v1`). Produit : docs/produit.md ; état (03/12/2026) : docs/avancement.md ;
idées : docs/idees.md, docs/etude-concurrence.md (local, jamais commité).

## Où est quoi
- `src/calculs/` : une fiche par fichier (31, dont finitions.ts et amenagements.ts), liste dans `index.ts` (`FICHES`, `GROUPES_FICHES`) ; outils `commun.ts` (`arrondiSup`, `nb`, `div`) ;
  devis `devis.ts` ; prix `prix.ts` (migration, « à vérifier », `lireDiagnostic`) ; chantier.ts (duplication, usages, `bilanDepenses`,
  `resumeCourses`, `resumeChantier`) ; `decompte.ts` (besoin calculé, surplus, date des prix). Tests `*.test.ts` à côté.
- Données : `donnees.ts` (sauvegarde, `chargerEtat` : état illisible copié dans `travaux:secours`, reprise de `travaux:precedent` ;
  `enregistrerEtat` signale l'échec). Brouillon de saisie : `brouillon.ts` (`travaux:brouillon`). Bandeaux : `src/ui/Alertes.tsx`.
- Fiabilité : `fiabilite.ts` (courant / estimation / pro : électricité, plomberie, toiture). Plusieurs pièces : `plusieurs.ts`.
- Main-d'œuvre (toujours d'un professionnel, pas de niveau) : `mainOeuvre.ts` (`TEMPS` h/unité par personne pour les 31 fiches, statut
  sourcée/estimée/déduite/indicative, règle dans sources-formules « mo-… ») ; « Temps estimé » et « Coût si artisan TTC », à part.
- Versions : `versions.ts` ; `travail.calcul` (date, `VERSION_CALCULS`, version et prix appliqués). Devis « Estimé le », bandeau
  « Prix mis à jour » (Recalculer / Garder = `chantier.garderPrix`, `prixDuChantier`). Sans `calcul` : calcul comme avant.
- Chantier : `formats`, `margeImprevus` (`totauxChantier`, ligne à part, jamais par pièce), `verifsMagasin` (`magasin.ts`). Achats : un seul écran
  Courses (`/depenses` y redirige) : `coches` + `payes` (coché sans prix = estimé « ≈ », `achatCoche`), `depenses` = autres achats, `stock` ;
  dépensé = `bilanDepenses` seul, écart = `texteEcart`. Outils : `data/outils.ts` (guide lu ou « indicative »), `outilsChantier`, `outilsPossedes`.
  Mode chantier : `ModeChantier.tsx` (Wake Lock, `travail.termine`). `detail.ts` (PDF), `express.ts`, `texte.ts` + `ui/partage.ts`.
- Photos : IndexedDB `travaux-photos` (`photosStockage.ts`, JAMAIS localStorage). Pièce : `piece.ts` (`LIENS_FICHES`, `changerDimensions`,
  L/U/T, mur par mur, `formeLibre`) ; écran `DessinPiece.tsx`.
- `ajustements.ts` : `entreesEffectives` (difficulté ±5 points de perte, état des murs ×1,1 / ×0,7) AVANT les calculateurs.
- `src/data/` : materiaux.ts (`VERSION_PRIX`, `comparables`), prix-sources.json, sources-formules.ts (lien, date, conditions, exclusions).
- `scripts/maj-prix.mjs` : JSON-LD des fiches produits ; médiane ; contrôles (EUR, promotion, unité) ; `public/prix.json`,
  `prix-historique.json`, `prix-diagnostic.json` (réécrit s'il change) ; workflows `deploy.yml` (contrôles complets puis Pages ; relance maj-prix : tests + build), `maj-prix.yml` (lundi, 403 depuis GitHub : relevé à la main sur le PC puis PR), `codeql.yml` ; Dependabot mensuel.

## Commandes
- `npm test` (Vitest) ; `npm run lint` (ESLint isolé dans outils/lint, TypeScript 6) ; `npm run build` ; `npm run dev` ; `npm run prix` (PC) ; `npm run e2e` (Playwright, Chrome installé : parcours en
  ligne et hors ligne, débordements 360/390/430 px clair et sombre, axe WCAG 2.2 AA ; `CAPTURES=1` : 4 captures). Déploiement : push, puis HTTP 200.

## Règles du projet
- Calculateurs purs testés ; fractions puis `arrondiSup` (1e-9) ; sable, gravillons, béton prêt, hérisson au 0,5 m³.
  Formule modifiée : source lue en entier, test, `VERSION_CALCULS` + 1 (4 : doublage, enduit SNIP). Propriétés (proprietes.test.ts) : plus de surface ou de perte ne réduit rien.
- Prix utilisateur JAMAIS écrasé (`migrerPrix` ; `magasin` facultatif). Prix par défaut changés : incrémenter `version` de prix-sources.json.
- 3 notions : prix de référence, votre prix magasin, prix payé. Référence « milieu de gamme » : médiane de 3 produits là où la gamme
  compte, sinon « produit de référence » ; premier prix en comparaison ; pots jamais de gammes mélangées (`formatsComparaison`).
- Prix TTC, « releve » / « estime » ; `lot` = unités de l'appli par prix lu (audit.test.ts). « Prix à vérifier » : signalés, estimés, > 90 jours.
- Jamais de contournement (captcha, proxy, fausse identité) ; 403 : on attend, on garde les prix. Leroy Merlin (CGU) et Castorama : jamais
  lus. Brico Dépôt : fiches produits seulement (recherche interdite par robots.txt), pauses, JAMAIS depuis un agent (WebFetch).
- Dalle : 12 cm minimum seulement sur terre-plein de maison individuelle (NF DTU 13.3). NF C 15-100 : formulation prudente.
- Skills projet (.claude/skills, règles détaillées) : `ajouter-fiche`, `audit-calculateur`, `audit-prix`. Valeur chiffrée = source lue
  (lien + date), sinon « estimé » ; prix non sourcé : « estime », 0, « à compléter » (devis : « Devis incomplet », `prixACompleter`).
- Sauvegardes : `FORMAT_SAUVEGARDE` = 7 (donnees.ts), à incrémenter si le format change ; anciens fichiers (3 à 6) acceptés.
- PWA en `registerType: 'prompt'` : bandeau « Mise à jour disponible », jamais pendant une saisie (`saisieEnCours`).

## Design (voir docs/design.md)
- Jetons CSS en tête de `src/styles.css` (couleurs `light-dark()`, `html[data-theme]`, espaces, rayons, ombres, police, durées) ; jamais de couleur
  en dur ; un seul bouton jaune par écran. Jaune #FFC21A, graphite chaud #1C1A17, fond plâtre ; icône avec graduation (`gen-icons.mjs`).
- `ui/Composants.tsx`, `Illustrations.tsx` ; Lucide, Atkinson Next variable, cibles ≥ 48 px, AA, 360 px ; animations : transform seul, fondu par `Transitions.tsx`.

## Préférences de Kevin
- Débutant complet : réponses simples, en français, sans jargon. Un seul gros prompt autonome, travailler seul jusqu'au bout.
- Vérification minimale : tests, lint, build, e2e, HTTP 200 (outillage : docs/outillage-developpement.md). Toujours indiquer le modèle et l'effort conseillés pour la suite.

## Outils
- Context7 d'office pour React, Vite, vite-plugin-pwa, Vitest. Interface : skill frontend-design (téléphone, lisible, gros boutons, rapide).
- Playwright MCP et Firecrawl (`.mcp.json`, clé dans la variable Windows `FIRECRAWL_API_KEY`) : sur demande de Kevin, jamais pour passer
  un blocage. Firecrawl testé (docs/test-firecrawl.md), pas utilisé en production.

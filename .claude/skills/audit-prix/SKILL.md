---
name: audit-prix
description: Audit des prix de Travaux — sources, dates, TTC, unités, lots, conditionnements, gammes, promotions, anomalies, historique et protection des prix saisis par l'utilisateur. À utiliser quand Kevin demande de vérifier, auditer, corriger ou ajouter des prix (src/data/prix-sources.json, public/prix*.json, scripts/maj-prix.mjs).
---

# Audit des prix de Travaux

## Règles absolues (avant tout)

- **Conditions d'utilisation des enseignes** : Leroy Merlin (CGU) et Castorama ne sont JAMAIS lus. Brico Dépôt : fiches produits
  seulement (la recherche est interdite par robots.txt), avec pauses, et JAMAIS depuis un agent (WebFetch, Firecrawl, Playwright
  MCP) : seul `scripts/maj-prix.mjs` (lancé par Kevin ou par le workflow du lundi) lit les pages.
- **Aucun contournement** : ni captcha, ni proxy, ni fausse identité, ni changement d'User-Agent. Un 403 / 429 / page anti-robot
  = on attend et on GARDE l'ancien prix (c'est déjà le comportement du script).
- **Prix de l'utilisateur jamais écrasé** : `migrerPrix` et `fusionnerPrixEnLigne` (`src/calculs/prix.ts`) le protègent ;
  tout changement de ce code exige un test qui le prouve (`prix-structure.test.ts`).
- Un prix trouvé par un agent sur une page qu'il ne peut pas citer de façon vérifiable n'est pas « relevé » : « estime » ou 0.

## Trois notions à ne jamais mélanger

1. **Prix de référence** (`prix-sources.json` → `public/prix.json`) : milieu de gamme, TTC.
2. **Votre prix magasin** (saisi par l'utilisateur, `magasin` facultatif) : prioritaire, jamais écrasé.
3. **Prix payé** (liste de courses, `payes`) : ce qui a été dépensé.

## Fichiers

- `src/data/prix-sources.json` : `version` (incrémenter si un prix par défaut change), `dateReleve`, `materiaux[id]` :
  `prix`, `statut` (`releve` | `estime`), `gamme` (`entree` | `milieu` | `premium`), `sources[]` (`enseigne`, `url`, `prix`,
  `lot`, `date`, `produit`, `manuel`), `comparables`, `note`.
- `src/data/materiaux.ts` : unité de vente (`unite`), `pas`, gammes de pots (`formatsComparaison`).
- `scripts/maj-prix.mjs` : JSON-LD des fiches produits, `controlerOffre`, `variationSuspecte` (seuil 25 %), `mediane`,
  `ajouterHistorique` (12 derniers prix) ; écrit `public/prix.json`, `prix-historique.json`, `prix-diagnostic.json`.
- Tests : `audit.test.ts` (version, gamme, médiane, chaque matériau d'une fiche a un prix), `prix-structure.test.ts`.

## Contrôles, matériau par matériau

| Point | Ce qu'on vérifie |
|---|---|
| Source | `url` = fiche produit d'une enseigne autorisée ; `produit` (marque, conditionnement) renseigné ; `manuel: true` si le script ne doit pas la lire |
| Date | `date` présente ; plus de 90 jours = « Prix à vérifier » dans l'appli (`prixAVerifier`) |
| TTC | prix affiché TTC, en euros (devise autre = échec du script) |
| Unité et lot | `lot` = nombre d'UNITÉS DE L'APPLI par prix lu (ex. lot de 10 chevilles vendu 4 € pour une appli « à la pièce » → `lot: 10`) ; prix unitaire = `prix / lot` |
| Conditionnement | l'unité de la page = `unite` de `materiaux.ts` = diviseur de la formule (ex. seau de 5 kg) |
| Gamme | référence « milieu » ; là où la gamme compte : médiane de 3 produits (`comparables`) ; sinon « produit de référence » ; premier prix seulement en comparaison ; pots de peinture jamais de gammes mélangées |
| Promotion | prix promo NON appliqué (« à vérifier » : le prix normal reste la référence) |
| Variation | plus de 25 % d'écart avec l'ancien prix → « à vérifier », pas appliqué |
| Médiane | `prix` = médiane des prix unitaires de `sources` (à 1 % près, testé) |
| Estimé | `statut: "estime"` avec `note` qui dit pourquoi ; sans source : `prix: 0` + « à compléter dans « Prix à vérifier » » |
| Historique | `public/prix-historique.json` : dates croissantes, pas de saut inexpliqué |

## Déroulé

1. `npm test` (base saine), puis lire `public/prix-diagnostic.json` (échecs, à vérifier).
2. Passer le tableau ci-dessus sur les matériaux demandés (ou tous) ; noter chaque anomalie avec l'id du matériau.
3. Corriger seulement ce qui est sûr (unité, lot, gamme, note) ; un nouveau prix ne vient que d'une lecture vérifiable par
   le script (`npm run prix` sur le PC de Kevin) ou d'un relevé fourni par Kevin. Si un prix par défaut change : incrémenter
   `version` de `prix-sources.json`.
4. `npm test`, `npm run lint`. Ne jamais modifier une formule de calcul pendant un audit de prix (skill `audit-calculateur`).

## Rapport attendu

Tableau : matériau, constat, gravité (faux prix, unité douteuse, ancien, estimé), action faite ou proposée. Puis : nombre de
prix relevés / estimés / à compléter, date du plus ancien relevé, résultat des tests.

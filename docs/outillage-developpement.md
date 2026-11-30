# Outillage de développement

Mis en place le 30/11/2026 (branche `outillage-developpement`). Ce document récapitule les outils et les commandes utiles.

## Commandes

| Commande | Ce qu'elle fait |
|---|---|
| `npm test` | Tests des calculs (Vitest) |
| `npm run lint` | Relecture automatique du code (ESLint). Installe `outils/lint` au premier lancement |
| `npm run build` | Vérification TypeScript puis construction du site |
| `npm run e2e` | Parcours dans le navigateur (en ligne, hors ligne), débordements à 360/390/430 px, accessibilité axe-core |
| `CAPTURES=1 npm run e2e` | Les mêmes, plus 4 captures d'écran dans `test-results/captures` |
| `npm run prix` | Lecture des prix (sur le PC, jamais depuis un agent) |

## Ce qui existait déjà (conservé tel quel)

- Vitest, Playwright Test (`playwright.config.ts`, dossier `e2e/`, Chrome du PC), `.mcp.json` (Playwright MCP, Firecrawl).
- Context7 et le skill Frontend Design (extension Claude Code installée).
- Git 2.56, GitHub CLI 2.103 (connecté au compte du dépôt).
- Workflows : `deploy.yml` (publication) et `maj-prix.yml` (prix du lundi).

## Ce qui a été ajouté

### ESLint (`outils/lint/`)

ESLint 10 + typescript-eslint + règles React Hooks, sans analyse de types (rapide). Configuration :
`outils/lint/eslint.config.js`.

Pourquoi un dossier à part : l'appli utilise TypeScript 7, qui n'a plus d'interface JavaScript ; typescript-eslint
exige TypeScript 6 au plus (leur documentation recommande d'installer TypeScript 6 à côté). Le dossier `outils/lint`
a donc ses propres dépendances (avec TypeScript 6), sans toucher au TypeScript du build. Quand typescript-eslint
acceptera TypeScript 7, on pourra remettre ESLint à la racine.

Réglages adaptés au code existant (aucun reformatage) : paramètres `_…` ignorés, `any` autorisé (lecture de
sauvegardes et de prix venus de l'extérieur), `react-hooks/set-state-in-effect` en simple avertissement
(2 usages existants qui fonctionnent : `src/store.tsx`, `src/ui/Champs.tsx`).

### Accessibilité (axe-core)

`@axe-core/playwright`, dans `e2e/affichage.spec.ts` : les 16 écrans principaux déjà testés pour les débordements,
en thème clair et sombre, avec les règles WCAG 2.0, 2.1 et 2.2 niveaux A et AA.

- **Bloquant** : gravité « serious » ou « critical ».
- **Non bloquant** : gravités « minor » et « moderate », notées dans le rapport du test.
- **Exceptions connues** (`EXCEPTIONS_AXE`) : **aucune** à ce jour.

Corrigé pendant la mise en place : 8 champs numériques sans nom pour les lecteurs d'écran (surfaces des portes,
fenêtres et autres ouvertures, longueur et largeur d'un carreau libre, champs liés à la pièce, longueur mur par mur).

Limite : axe ne trouve qu'une partie des problèmes (environ un tiers des critères WCAG). Le clavier, l'ordre de
lecture et le zoom restent à vérifier à la main de temps en temps.

### Vérification avant publication (`.github/workflows/deploy.yml`)

Un seul workflow, qui fait : `npm ci` → TypeScript et build → ESLint → Vitest → installation de Chromium →
E2E Playwright avec axe-core → publication. Une anomalie arrête tout : rien n'est publié.

| Déclencheur | Contrôles | Publication |
|---|---|---|
| push sur `main` | tous | oui |
| push sur une autre branche, Pull Request vers `main` | tous | jamais |
| relance par `maj-prix.yml` (acteur `github-actions[bot]`) | tests + build, comme avant | oui |
| lancement manuel (onglet Actions) | tous | oui si `main` |

Les relances de `maj-prix.yml` gardent leur comportement d'avant pour que la publication des prix et du diagnostic
ne soit pas bloquée par un test de navigateur. `maj-prix.yml` n'a pas été modifié.

Sur GitHub Actions, Playwright utilise son propre Chromium (`channel` vide quand `CI` est défini) ; sur le PC,
il garde le Chrome installé. En cas d'échec E2E, les résultats sont joints à l'exécution (`resultats-e2e`, 7 jours).

### Dependabot (`.github/dependabot.yml`)

Une fois par mois : dépendances npm (racine et `outils/lint`) et actions GitHub. Mises à jour mineures et correctives
regroupées dans une seule Pull Request ; les versions majeures arrivent séparément. Chaque Pull Request passe par les
contrôles ci-dessus avant d'être fusionnée (à la main).

### CodeQL (`.github/workflows/codeql.yml`)

Le dépôt est public : l'analyse de sécurité CodeQL est gratuite. Elle tourne sur `main`, sur les Pull Requests et
le 1er de chaque mois (JavaScript/TypeScript et workflows). Résultats : onglet Security > Code scanning.

### Skills Claude Code (`.claude/skills/`)

| Skill | Usage |
|---|---|
| `audit-calculateur` | Auditer une fiche : formules, unités, arrondis, pertes, sources, normes, tests (validité informatique ≠ technique) |
| `ajouter-fiche` | Ajouter une fiche, de la source au test, sans rien oublier (catalogue, pièce, fiabilité, main-d'œuvre…) |
| `audit-prix` | Auditer les prix : sources, dates, TTC, lots, gammes, promotions, prix de l'utilisateur protégés |

## Sécurité

- Permissions des workflows au minimum : lecture seule par défaut ; écriture Pages seulement pour la publication ;
  `maj-prix.yml` garde `contents: write` (il enregistre les prix).
- Aucun secret dans le dépôt ; la clé Firecrawl reste dans une variable Windows (`.mcp.json` n'en contient que le nom).
- Analyse des secrets et protection contre leur envoi : actives sur le dépôt.
- `.gitignore` : `node_modules` (tous les dossiers), `dist`, `test-results`, `playwright-report`, `.playwright-mcp`.

## Non installé volontairement

GitHub MCP, Chrome DevTools MCP, Superpowers, skills Vercel, Prettier, Lighthouse CI, Supabase, Firebase, Linear,
Sentry, Figma : non demandés ou inutiles pour cette appli.

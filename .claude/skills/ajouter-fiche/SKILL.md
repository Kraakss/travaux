---
name: ajouter-fiche
description: Méthode complète pour ajouter une nouvelle fiche de calcul (un type de travail) à Travaux — types, calcul, matériaux, prix, catalogue, champs, liens avec les dimensions de la pièce, aides, sources, fiabilité, main-d'œuvre et tests. À utiliser quand Kevin demande d'ajouter un travail, une fiche ou un calculateur (ex. « ajoute la pose de faïence »).
---

# Ajouter une fiche à Travaux

Modèle à copier : `src/calculs/finitions.ts` (fiche courte, sources en commentaire, champs murs réutilisables).
Avant de coder : lire `docs/produit.md` (pour qui, quel niveau de langage) et une fiche voisine du même groupe.

## Liste de contrôle (dans cet ordre)

1. **Sources d'abord** : trouver la fiche technique du fabricant ou le DTU (consommation, conditionnement, entraxe…).
   Chaque valeur chiffrée = source lue (lien + date). Sinon : marquée « estimé ». Jamais de chiffre inventé.
2. **Calcul** — `src/calculs/<fichier>.ts` :
   - `interface EntreesX` (mesures `number | null`, choix `string`, `perte: number | null` si pertes) ;
   - constantes nommées et commentées avec leur source (`export const X_KG_M2 = 0.25 // Fabricant, fiche du jj/mm/aaaa`) ;
   - `export function calculerX(e: EntreesX, pertes: Pertes): Resultat` PURE (aucun accès à l'interface ni au stockage) ;
   - outils de `commun.ts` : `nb` (null → 0), `div` (division sûre), `perteEffective`, `surfaceOuvertures`, `nbPortes` ;
   - quantités FRACTIONNAIRES en unités de vente (`div(kg, 5)` pour un seau de 5 kg) ; pas d'arrondi dans la fiche
     (l'achat arrondit avec `arrondiSup`) ; mesures vides → `lignes: []` sans NaN ;
   - cas hors domaine → `avertissements` ; conseils neutres → `notes`.
3. **Fiche** : `export const ficheX: Fiche<EntreesX> = { id, nom, groupe, icone, champs, defauts, perteDefaut?, calculer, materiaux }`.
   - `id` en kebab-case, stable (il est enregistré dans les chantiers des utilisateurs : ne jamais le renommer ensuite) ;
   - `groupe` : un id de `GROUPES_FICHES` (`cloisons`, `isolation`, `maconnerie`, `sols`, `exterieur`, `reseaux`) ;
   - `icone` : une clé de `src/components/icones/index.tsx` (sinon icône par défaut) ;
   - `champs` : types de `ChampDef` (`nombre`, `choix`, `oui_non`, `ouvertures`, `carreau`, `titre`, `multi`, `compteurs`) ;
     mesure vide non obligatoire = `facultatif: true` ; `visible: (e) => …` pour un champ conditionnel ;
   - `defauts()` : `null` pour les mesures que l'utilisateur doit saisir (champ obligatoire), valeurs courantes ailleurs.
4. **Catalogue** : importer et ajouter dans `FICHES` (`src/calculs/index.ts`), à côté des fiches du même groupe.
5. **Matériaux** : chaque `materiauId` existe dans `src/data/materiaux.ts` (`id`, `nom`, `famille`, `unite` de vente, `pas` si
   arrondi au pas, ex. 0,5 m³). Réutiliser un matériau existant quand c'est le même produit.
6. **Prix** : une entrée par nouveau matériau dans `src/data/prix-sources.json` → suivre le skill `audit-prix`.
   Sans prix lu : `"prix": 0, "statut": "estime", "sources": [], "note": "… à compléter dans « Prix à vérifier »."` (le devis
   affiche alors « Devis incomplet : N prix à compléter »). Incrémenter `"version"` du fichier si des prix par défaut changent.
7. **Pièce** : si la fiche utilise longueur, largeur, hauteur ou ouvertures, ajouter son entrée dans `LIENS_FICHES`
   (`src/calculs/piece.ts`) : `{ champDeLaFiche: 'champDeLaPiece' }`. Les dimensions de la pièce rempliront alors la fiche.
8. **Fiabilité** : entrée dans `FIABILITE` (`src/calculs/fiabilite.ts`) : `courant`, `estimation` ou `pro` + `precision`.
   Électricité, plomberie, toiture, structure : `pro` (« validation professionnelle »).
9. **Main-d'œuvre** : entrée dans `TEMPS` (`src/calculs/mainOeuvre.ts`) : `unite`, `defaut: { min, max }` en h/unité par
   personne, `quantite: (e) => …`, `source` (id d'une ligne « mo-… » de sources-formules), `statut` (`sourcee`, `estimee`,
   `deduite`, `indicative`). Toujours le temps d'un professionnel.
10. **Sources affichées** : une ligne par ratio dans `src/data/sources-formules.ts` (`id`, `fiche`, `ratio`, `valeur`, `source`,
    `statut`, `lien`, `date`, `conditions`, `exclusions`).
11. **Aides** : phrase simple sous les champs techniques dans `src/ui/aides.ts` (clé `"<id-fiche>.<champ>"` ou `"<champ>"`).
    Langage d'un débutant, aucun jargon sans explication. Schéma éventuel : `src/ui/Illustrations.tsx`.
12. **Tests** (Vitest, fichier `*.test.ts` dans `src/calculs/`) :
    - un cas chiffré à la main (`toBeCloseTo(x, 9)`), le calcul détaillé en commentaire ;
    - mesures vides → aucune ligne ; les tests transverses (catalogue, prix présent pour chaque matériau, propriétés
      « plus de surface ne réduit rien », fiabilité définie) doivent passer sans modification.
13. **Vérifier** : `npm test`, `npm run lint`, `npm run build`, `npm run e2e` (débordements 360 px et axe sur les écrans).
14. **Documenter** : une ligne dans `docs/avancement.md`. Ne pas toucher `VERSION_CALCULS` pour une fiche NOUVELLE (seulement
    quand une formule existante change).

## Pièges connus

- Ajouter une fiche ne doit changer aucune autre fiche ni aucun prix existant.
- `ajustements.ts` applique difficulté et état des murs AVANT `calculer` : ne pas les recoder dans la fiche.
- Un champ lié à la pièce est rendu dans un `div` (pas un `<label>`) : le nom accessible vient de `label` (axe le vérifie).
- Pas d'emoji, icônes Lucide ou `src/components/icones`, aucune couleur en dur (variables CSS de `src/styles.css`).

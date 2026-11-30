---
name: audit-calculateur
description: Méthode d'audit d'un calculateur (fiche) de Travaux — formules, unités, conversions, arrondis, pertes, conditionnements, sources, normes, avertissements et tests. À utiliser quand Kevin demande de vérifier, auditer, contrôler ou corriger une fiche de calcul (src/calculs/*.ts) ou ses quantités.
---

# Audit d'un calculateur de Travaux

Une fiche = un fichier de `src/calculs/` qui exporte `calculerX(e, pertes): Resultat` et `ficheX: Fiche` (type dans `commun.ts`).
Résultat : `lignes` (quantités en UNITÉS DE VENTE, fractionnaires), `infos` (surfaces, volumes affichés), `avertissements`, `notes`.

## Deux verdicts, toujours séparés

Chaque constat est classé dans UNE des deux colonnes, jamais mélangées :

| Validité informatique | Validité technique |
|---|---|
| Le code fait-il ce qu'il prétend ? (types, cas vides, division par 0, NaN, arrondis, tests) | Ce qu'il prétend est-il juste sur un chantier ? (ratio, norme, fiche fabricant, pratique du métier) |
| Preuve : test Vitest qui passe ou échoue | Preuve : source lue (lien + date) ou mention « estimé » |

Un calcul peut être informatiquement parfait et techniquement faux (mauvais ratio), ou l'inverse. Le rapport donne les deux.

## Étapes

1. **Lire** la fiche, son test (`grep -l "calculerX" src/calculs/*.test.ts`), ses entrées dans `src/data/sources-formules.ts`
   (statut, lien, date, conditions, exclusions), `fiabilite.ts` (niveau), `mainOeuvre.ts` (`TEMPS`), `piece.ts` (`LIENS_FICHES`).
2. **Formule, ligne par ligne** : écrire la formule en clair (ex. « surface murs = 2 × (L + l) × H − ouvertures »), vérifier :
   - unités cohérentes à chaque étape (m, m², m³, kg, L, cm → m : `/100`, mm → m : `/1000`) ; aucune addition de m² et de m ;
   - conversions vers l'unité de vente : `div(quantité, contenance)` ; `facteur` de `LigneQte` si le prix est à l'unité
     et la vente au carton (carrelage) ;
   - ouvertures : `surfaceOuvertures`, `nbPortes`, `PERIMETRE_PORTE` (0,83 m retiré des périmètres) ;
   - pas de `Math.round` / `Math.ceil` dans la fiche : les quantités restent fractionnaires ; l'arrondi à l'achat se fait plus loin
     avec `arrondiSup` (tolérance 1e-9) ; sable, gravillons, béton prêt, hérisson au pas de 0,5 m³ (`pas` dans `materiaux.ts`).
3. **Pertes** : `perteEffective(saisie, défaut)` ; défaut lu dans `PERTES_DEFAUT` (placo 10, carrelage droit 10, diagonale 15,
   peinture 10, maçonnerie 5) ; `ajustements.ts` (`entreesEffectives`) applique difficulté ±5 points et état des murs ×1,1 / ×0,7
   AVANT le calcul : ne pas l'appliquer deux fois.
4. **Conditionnements** : l'unité de vente de chaque `materiauId` (`src/data/materiaux.ts`, champ `unite`) correspond-elle au
   diviseur de la formule ? (ex. seau de 5 kg ↔ `SEAU_LISSAGE_KG = 5`). Une constante sans source = « estimé ».
5. **Sources et normes** : chaque valeur chiffrée a une ligne dans `sources-formules.ts` (lien + date) ou est marquée
   « estimé ». Normes connues : dalle 12 cm minimum SEULEMENT sur terre-plein de maison individuelle (NF DTU 13.3) ; NF C 15-100 :
   formulation prudente ; électricité, plomberie, toiture = « validation professionnelle » (`fiabilite.ts`). Ne jamais inventer
   une référence de norme ; si on ne peut pas la lire, l'écrire.
6. **Avertissements** : les cas hors domaine (pente, portée, épaisseur hors fourchette, support inadapté) produisent un texte
   dans `avertissements`, pas un résultat silencieux. Les limites de la fiche sont visibles (`notes`, `fiabilite.ts`).
7. **Tests** : vérifier qu'existent (sinon les écrire) :
   - un cas chiffré à la main (`toBeCloseTo(x, 9)`) avec le calcul détaillé en commentaire ;
   - entrées vides ou nulles → aucune ligne, aucun NaN ;
   - propriétés (`proprietes.test.ts`) : plus de surface ou plus de perte ne réduit aucune quantité ;
   - cas limite d'arrondi (valeur pile sur un entier : 9,4 reste 9,4, 9,4000000001 → 10 à l'achat).
8. **Lancer** `npm test`, puis `npm run lint`.

## Si une formule doit changer

- Ne la changer qu'avec une source lue (lien + date dans `sources-formules.ts`) ou l'accord de Kevin.
- Incrémenter `VERSION_CALCULS` (`versions.ts`) : les anciens travaux affichent « Prix mis à jour » / recalcul.
- Mettre à jour le test chiffré et la ligne de `sources-formules.ts` (valeur, date, conditions, exclusions).
- Ne jamais toucher aux prix pendant un audit de calcul (voir skill `audit-prix`).

## Rapport attendu (en français simple)

Pour chaque fiche : formule en clair ; tableau « informatique / technique » ; écarts trouvés avec gravité (bloquant, à corriger,
remarque) ; ce qui a été corrigé (fichier:ligne) ; ce qui reste « estimé » et pourquoi ; résultat de `npm test`.

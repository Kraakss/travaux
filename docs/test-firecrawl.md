# Test Firecrawl : lecture des prix (30/11/2026)

Test seulement : ni l'appli, ni les prix, ni `scripts/maj-prix.mjs` n'ont été modifiés.
Firecrawl a été utilisé en mode standard (`proxy: "basic"` forcé, car le mode « auto » passe tout seul à des proxys renforcés).
Aucune option stealth ou anti-robot n'a été utilisée. Une page à la fois, avec une pause entre chaque.

## Autorisation de chaque site

| Site | robots.txt | Conditions d'utilisation | Décision |
|---|---|---|---|
| Brico Dépôt | Fiches produits autorisées (`/p/`, `/catalogue/`). Recherche `?search-term=` interdite. | Les CGV ne disent rien sur les robots ni sur l'extraction. Les textes et images restent leur propriété. | Testé |
| Leroy Merlin | Fiches produits autorisées. Recherche et filtres interdits. | Les CGU (article 10) interdisent toute « reproduction, […] extraction » de leurs contenus et bases de données, sauf usage privé. | **Non testé** : l'appli publie les prix en ligne, ce qui n'est pas un usage privé. |
| Castorama | Illisible : **503** (page « site en maintenance ») dès la lecture du robots.txt. | Non lues | **Arrêté** au premier 503 |

## Brico Dépôt : 10 produits lus avec Firecrawl

Chaque page : HTTP 200, proxy « basic », 1 crédit.

| Matériau | Lu par Firecrawl (prix, unité) | Notre fichier (prix, unité, lot) | Écart |
|---|---|---|---|
| plaque-standard-250 | 7,95 € la pièce (2,65 €/m²) | 7,95 € la plaque | 0 % |
| fourrure-f530 | 2,59 € la pièce | 2,59 € la barre de 3 m | 0 % |
| suspente | 18,90 € la boîte de 100 | 18,90 € ÷ 100 = 0,189 € la pièce | 0 % |
| montant-m48 | 3,15 € la pièce | 3,15 € la barre de 3 m | 0 % |
| rail-r48 | 24,90 € le lot de 10 | 24,90 € ÷ 10 = 2,49 € la barre | 0 % |
| vis-35 | 16,90 € le seau de 1000 | 16,90 € la boîte de 1000 | 0 % |
| enduit-pate | 27,90 € le pot de 25 kg | 27,90 € le seau de 25 kg | 0 % |
| carrelage-m2 | 22,89 € le carton (15,90 €/m²) | 22,89 € ÷ 1,44 = 15,90 €/m² | 0 % |
| ciment | 9,30 € le sac de 35 kg | 9,30 € le sac de 35 kg | 0 %, mais voir ci-dessous |
| laine-verre-100 | 30,75 € le rouleau de 2,70 × 1,2 m (9,49 €/m²) | 30,75 € le rouleau de 3,24 m² | 0 % |

- **Fiabilité de l'extraction : 10 sur 10.**
  - Le nom du produit, le prix et l'unité sont tous lus.
  - Le prix vient des données structurées de la page (JSON-LD), le même prix que lit notre script.
  - L'unité vient du texte affiché (« TTC/La pièce », « Soit … TTC/Le M2 »).
- **Dépôt représenté :** « Prix de vente pratiqué par le dépôt d'Artigues » (Gironde). C'est le dépôt affiché par défaut à un visiteur sans dépôt choisi, et non votre dépôt.
- **Temps :** 6,9 s pour une page lue en direct (mesuré sur l'API Firecrawl), soit environ 10 s par page avec les pauses.
- **Crédits :** 21 consommés en tout (11 pages produits, 3 robots.txt, 1 page de conditions, 3 recherches à 2 crédits). Il reste 979 crédits sur 1000.

## Comparaison avec Playwright (3 mêmes pages, quelques minutes plus tard)

| Matériau | Firecrawl | Playwright | Temps Playwright |
|---|---|---|---|
| plaque-standard-250 | 7,95 € | 7,95 € (Artigues) | 4,6 s |
| carrelage-m2 | 22,89 € | 22,89 € (Artigues) | 3,0 s |
| ciment | 9,30 € | **8,20 €** (Artigues) | 4,0 s |

- **Ciment :** 9,30 € chez Firecrawl, 8,20 € avec Playwright 5 minutes plus tard, pour le même dépôt. La copie Firecrawl ne contient que 9,30 €.
  Il s'agit soit d'un changement de prix (une promotion), soit d'un prix différent selon le visiteur. Cela reste à revérifier en magasin.
- **Notre script :** une lecture directe avec son identité honnête (`TravauxPrixBot`) reçoit maintenant un **403** de Brico Dépôt, en 0,05 s. Ce n'était pas le cas lors de l'audit.

## Conclusion

1. Firecrawl lit Brico Dépôt de façon fiable : 10 prix sur 10 justes, avec le nom et l'unité. Mais ce sont les prix du dépôt d'Artigues, pas ceux de votre dépôt.
2. Il n'est pas utile pour Leroy Merlin (extraction interdite par leurs CGU) ni pour Castorama (503 dès le premier accès).
3. Son intérêt pour l'appli : Brico Dépôt refuse maintenant notre script (403). Firecrawl, en mode « basic », y accède encore. Mais c'est un service tiers qui lit à notre place : vérifiez que cela vous convient au regard de votre règle « jamais de service de déblocage ».
4. Coût pour 100 produits par semaine : environ 100 crédits par semaine, soit 430 par mois. Cela tient dans les 1000 crédits du forfait actuel, sans option payante (pas d'extraction par IA).
5. Il ne corrige pas les écarts de prix entre deux lectures (ciment) : la règle des 25 % « à vérifier » du script reste nécessaire.

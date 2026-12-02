# Travaux : document produit

## Problème de l'utilisateur
Un particulier qui rénove lui-même sa maison ne sait pas combien acheter, ni combien cela coûtera.
- Il achète trop (argent perdu) ou pas assez (allers-retours au magasin, chantier arrêté).
- Les ratios des fabricants et des DTU sont éparpillés, techniques, et changent d'un produit à l'autre.
- Sur le chantier, il n'a qu'un téléphone, souvent sans réseau, les mains occupées.

## Utilisateur visé
Particulier débutant ou bricoleur régulier, sur téléphone, en intérieur comme en extérieur. Pas de compte, pas de jargon.

## Parcours principal
0. Pour un premier chiffre : « Estimation rapide » sur l'accueil (un travail, longueur, largeur, hauteur si besoin), sans rien
   créer ; puis « Enregistrer comme chantier », ou « Affiner » (fiche complète pré-remplie, toujours rien de créé avant
   l'enregistrement).
1. Créer un chantier, puis ses pièces.
2. Saisir une fois les dimensions de chaque pièce (rectangle, L, U, T ou mur par mur).
3. Ajouter des travaux : les mesures viennent de la pièce, le résultat s'affiche tout de suite. Un même travail peut être
   appliqué à plusieurs pièces d'un coup (un travail indépendant par pièce).
4. Lire « À acheter » : conditionnements, besoin calculé, surplus, prix et niveau de fiabilité.
5. Ouvrir le devis du chantier (PDF ou texte ; marge pour imprévus facultative, à part ; détail des calculs en annexe sur demande),
   puis la liste de courses (stock, achats cochés, prix payés, partage en texte) et « Avant d'aller au magasin » (vérifications).
6. Suivre les dépenses réelles par rapport au prévu.
7. Sauvegarder dans un fichier, restaurer sur un autre téléphone.

## Priorités
1. Des quantités justes et expliquées (sources, niveau de fiabilité), avant tout le reste.
2. Ne jamais perdre de données : enregistrement signalé, copie de secours, brouillon, sauvegarde par fichier.
3. Rapide et lisible sur téléphone : gros boutons, une action principale par écran, hors ligne.
4. Des prix honnêtes : origine, date et statut (relevé ou estimé) toujours visibles.

## Fonctions exclues (pour l'instant)
- Compte, serveur, synchronisation entre appareils.
- Dimensionnement technique : structure, électricité, plomberie, charpente. L'appli donne une liste de matériel et renvoie à un professionnel.
- Location d'outils, planning. La main-d'œuvre n'est qu'indicative : temps d'un professionnel et coût si artisan TTC, en fourchette,
  à part, jamais ajoutée sans l'accord de l'utilisateur ; statut visible (sourcée, estimée, déduite, indicative).
- Achat en ligne, affiliation, publicité.
- Lecture automatique de sites qui l'interdisent ou la bloquent.

## Critères d'acceptation
- Chaque fiche a un calculateur pur testé, un niveau de fiabilité et ses sources (lien, date, conditions, exclusions).
- Plus de surface ou plus de perte ne réduit jamais une quantité (tests de propriétés).
- Le parcours complet passe en ligne et hors ligne (tests Playwright).
- Rien ne déborde à 360, 390 et 430 px, en thème clair et sombre.
- Une ancienne sauvegarde reste lisible. Un état illisible n'est jamais remplacé sans copie de secours.
- Aucune mise à jour de l'appli ne recharge la page pendant une saisie.
- Électricité, plomberie et toiture ne sont jamais présentées comme un dimensionnement, et n'ont aucun poste de main-d'œuvre.
- Toute valeur chiffrée vient d'une source lue (lien et date dans « Sources des calculs ») ; sinon elle est marquée « estimé ».

## Politique de prix
- **Trois notions** :
  - prix de référence : relevé en ligne, ou estimé ;
  - votre prix magasin : saisi à la main, avec le magasin et la date ;
  - prix payé : noté dans la liste de courses et les dépenses.
- **Référence en milieu de gamme** : médiane de 3 produits de marque là où la gamme compte, sinon un produit de référence affiché comme tel. Le premier prix est gardé en comparaison.
- **Mise à jour automatique** (script) : fiches produits seulement, en respectant robots.txt et les conditions d'utilisation.
  - Un site qui bloque n'est jamais contourné : on garde l'ancien prix.
  - Ne sont pas appliqués, mais signalés : une variation de plus de 25 %, une promotion, une unité différente.
  - Une devise autre que l'euro est refusée.
  - Le diagnostic est publié à chaque passage.
  - Depuis GitHub, Brico Dépôt refuse l'accès (403) : le relevé se lance à la main depuis le PC (`npm run prix`), puis passe par une PR.
- **Prix de l'utilisateur** : jamais écrasé.
- **Prix du devis** : le devis garde la date de l'estimation. Si les prix changent, l'utilisateur choisit Recalculer ou Garder.
- **Enseignes** : Leroy Merlin interdit l'extraction et Castorama bloque : ils ne sont jamais lus. Brico Dépôt : prix du dépôt affiché par défaut (Artigues).

## Marge pour imprévus
- Réserve d'argent facultative (0 % par défaut), en % du total matériaux, sur une ligne à part : elle ne change aucune quantité
  (la perte, elle, est dans les quantités). Choix rapides 10 et 15 % (repères publics lus) ou saisie libre.
- Comprise dans tous les totaux du chantier (devis, accueil, en-tête du chantier, dépenses prévues, total avec main-d'œuvre, PDF),
  toujours sur une ligne libellée ; les montants par pièce restent sans marge.

## Quantités de placo et de carrelage
- Bande et enduit comptés par m² de parement visible (la plaque intérieure d'un double parement n'est pas jointée) : SNIP fiche n° 18,
  guide Placo. Aucun rail ajouté au droit des portes (rail bas interrompu, rail en imposte). Les chutes autour des portes ne sont
  pas calculées : la fiche le dit. Plafond : bande 1,58 m par m² (SNIP). Hauteur près de la limite : la fiche rappelle de
  vérifier la notice du fabricant (selon le système, la limite peut être plus basse).
- Carrelage : conseil d'une réserve de 5 à 10 % (fabricant Keope), affiché sans changer les quantités.

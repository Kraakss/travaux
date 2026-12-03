# Avancement : suite de l'audit externe (30/11/2026)

Règle : chaque constat est vérifié dans le code avant toute modification. Faux ou déjà traité = rien changé, noté ici.

## Phase 1 : sécurité des données (terminée)

| Constat | Vérification | Fait |
|---|---|---|
| Erreur de `localStorage.setItem` ignorée | Confirmé (`catch` vide dans store.tsx) | `enregistrerEtat` renvoie ok/échec. Bandeau « Sauvegarde impossible : exportez vos données » sur tous les écrans. « Enregistré à HH:MM » dans Données |
| JSON stocké illisible → appli vide | Confirmé (`catch` → état vide, puis écrasement au premier enregistrement) | `chargerEtat` : copie brute dans `travaux:secours`, reprise de la dernière copie valide (`travaux:precedent`, faite à chaque démarrage). Bandeau avec « Télécharger la copie » / « Effacer la copie » |
| Pas de brouillon de saisie | Confirmé | Brouillon `travaux:brouillon` à chaque modification, proposé à la réouverture (« Reprendre » / « Ignorer »), effacé à l'enregistrement |
| PWA en `autoUpdate` | Confirmé | `registerType: 'prompt'` et bandeau « Mise à jour disponible » (bouton). Masqué pendant la saisie d'un travail. Hors-ligne inchangé (même précache) |

Tests : `src/calculs/securite.test.ts` (8 tests).

## Phase 2 : fiabilité des calculs (terminée)

| Constat | Vérification | Fait |
|---|---|---|
| Pas de niveau de confiance par fiche | Confirmé | `src/calculs/fiabilite.ts` : « Calcul courant » (15 fiches), « Estimation à confirmer » (8 : maçonnerie, façade, terrasses, isolant sous chape), « Validation professionnelle nécessaire » (électricité, plomberie, toiture, avec phrase dédiée). Affiché en tête du résultat |
| Seuil de 12 cm de la dalle trop large | Confirmé (alerte même hors terre-plein) | Alerte seulement pour un dallage sur terre-plein de maison individuelle (NF DTU 13.3 P1-1-2, ex-partie 3, vérifié par recherche). Hors terre-plein : note « dalle portée, professionnel » |
| Statut de la NF C 15-100 | Vérifié par recherche : révision publiée en août 2024, appliquée par la filière depuis le 1er sept. 2025 ; version applicable selon la date du permis | Texte prudent dans la fiche Électricité et dans les sources |
| Sources sans lien, date, conditions | Confirmé | Champs `lien`, `date`, `conditions`, `exclusions` ; prochaine vérification calculée (1 an si vérifié, 6 mois sinon). Remplis pour les 16 ratios où le domaine de validité compte |
| Pas de versionnement des estimations | Confirmé | `travail.calcul` (date, `VERSION_CALCULS`, version des prix, prix appliqués). Devis : « Estimé le … » ; bandeau « Prix mis à jour » avec Recalculer / Garder (`chantier.garderPrix`). Anciennes données : calculées comme avant. Sauvegarde format 4 (format 3 accepté) |

Tests : `src/calculs/fiabilite-versions.test.ts` (7 tests) + dalle (1).

## Phase 3 : prix, structure seulement (terminée, aucun prix modifié)

| Constat | Vérification | Fait |
|---|---|---|
| `aVerifier` du script non exploité | Confirmé (aucune lecture dans src) | Types `SignalementPrix`, `EchecPrix`, `DiagnosticPrix` (et `PrixEnLigne` complété) ; `lireDiagnostic` valide les entrées (liens https, matériaux connus, prix de l'utilisateur exclus). « Prix à vérifier » affiche « Signalés par la mise à jour automatique » et le nombre de pages non lues |
| Diagnostics publiés seulement si un prix change | Confirmé (workflow : `exit 0` sans commit) | Script : `public/prix-diagnostic.json` écrit à chaque passage. Workflow : diagnostic toujours publié, prix seulement s'ils changent |
| Moyenne (script) contre médiane (documentation) | Confirmé (`reduce / length`) | Script : `mediane()`. Sans effet sur les prix actuels : chaque matériau a une seule source (le produit médian choisi à la main). L'appli affiche « médiane de N produits » ou « produit de référence » |
| Contrôles du script | Confirmé (prix seul lu) | `extraireOffre` / `controlerOffre` : devise non EUR = échec ; promotion (prix barré JSON-LD) ou unité différente = à vérifier, non appliqué ; date et heure de lecture (`lu`) |
| 3 notions de prix | Partiel (prix utilisateur sans magasin ; prix payé déjà dans courses et dépenses) | « Prix de référence », « Votre prix magasin » (magasin + date, champ `magasin`), « Prix payé » nommé dans la note de l'écran Prix |
| Expression de date `/^\d{4}-\d{2}$/` dans PrixPage | **Confirmé** : l'antislash manquait (`/^d{4}-d{2}$/`), les dates au mois s'affichaient « relevé le 01/11/2026 » | Corrigé |

Tests : `src/calculs/prix-structure.test.ts` (4) + script (2).

## Phase 4 : expérience (terminée)

| Constat | Vérification | Fait |
|---|---|---|
| Accueil sans tableau de bord | Confirmé (nom, nombre de pièces, total) | Par chantier : budget estimé, mini-jauge jaune dépensé / estimé, articles restant à acheter (`resumeChantier`) |
| Résultat sans besoin / surplus | Partiel : seule la quantité à acheter existait (et le besoin en litres pour la peinture) | « À acheter » en conditionnements, puis par ligne « Besoin calculé », « Avec X % de perte », « Surplus » (`decompte`) ; date des prix sous le total (dont estimés) |
| Pas de stock dans la liste de courses | Confirmé | « Déjà en stock ? » par ligne (`chantier.stock`), déduit des achats ; reste à acheter en quantité et en euros |
| Champs techniques peu illustrés | Partiel (aides en texte seulement) | Schémas SVG avec exemple de mesure : entraxe, joint, pente. Pastille « obligatoire » sur les mesures sans valeur par défaut (jaune tant qu'elles sont vides) |
| Identité incohérente (icône orange #C2410C) | Confirmé (gen-icons.mjs, icon.svg) | Icône jaune #FFC21A + maison graphite (PNG régénérés, icon.svg), même maison dans l'en-tête, manifest graphite. Nom inchangé |

Tests : `src/calculs/experience.test.ts` (6).

## Phase 5 : tests (terminée)

| Demande | Fait |
|---|---|
| Parcours Playwright dans le dépôt | `e2e/parcours.spec.ts` (`npm run e2e`, Chrome installé) : chantier, pièce, dimensions modifiées (le travail lié suit), travail Peinture et ses quantités, devis, achat coché, dépense, export puis restauration de la sauvegarde. Même parcours hors ligne après une première visite (service worker) |
| Tests de propriétés | `src/calculs/proprietes.test.ts` (73) : sur chaque fiche, plus de surface ne réduit aucun besoin, plus de perte ne réduit aucune quantité, unités cohérentes (matériau connu et déclaré, quantité finie ≥ 0). Plomberie (compteurs, sans mesure) n'est couverte que par la cohérence des unités |
| Débordements à 360, 390 et 430 px, clair et sombre | `e2e/affichage.spec.ts` (13 écrans, détails ouverts). **Un vrai débordement trouvé et corrigé** : pastille de prix trop longue à 360 px (écran Prix) |
| Captures (6 au plus) | 5 prises : accueil, fiche, devis, icône, puis la fiche après correction (détail du besoin ramené sur une ligne) |

Résultat : 278 tests unitaires et 9 tests navigateur réussis.

## Phase 6 : documentation (terminée)

- `docs/produit.md` : problème, parcours, priorités, exclusions, critères d'acceptation, politique de prix.
- `docs/idees.md` : idées gardées pour plus tard (liste seule).
- `CLAUDE.md` : règles ajoutées (versions, fiabilité, stock, diagnostic, PWA, e2e, identité), toujours 60 lignes au plus.

## Restant
Aucune phase bloquée. Points à valider par l'utilisateur : voir le rapport final.

---

# Mission du 30/11/2026 (2) : diagnostic, plusieurs pièces, nouvelles fiches, main-d'œuvre

## Phase 1 : diagnostic de prix (terminée)
- Le script ne réécrit `public/prix-diagnostic.json` que si son contenu change, hors `verifieLe`, `date` et `lu` (`memeDiagnostic`, testé).
  Le workflow ne publie donc (et ne redéploie) le diagnostic que dans ce cas ; les prix restent publiés seulement s'ils changent.
- Choix simple noté : la comparaison est faite dans le script (testable) plutôt qu'en `jq` dans le workflow.

## Phase 2 : un travail sur plusieurs pièces (terminée)
- Écran `PlusieursPiecesPage` (`/chantier/:cid/plusieurs[/:fiche]`), ouvert depuis une fiche (« Appliquer à plusieurs pièces », réglages
  en cours repris) ou depuis le chantier (« Un travail pour plusieurs pièces », choix de la fiche). Pièces à cocher, réglages communs saisis
  une fois (champs non fournis par la pièce), un travail indépendant par pièce (copie, `liens` vides), modifiable seul.
- Pièce sans mesure requise : signalée avec un lien « Compléter les dimensions », les autres sont créées.
- Doublons de matériaux : déjà regroupés au devis et dans la liste de courses (vérifié par test : quantités additionnées puis arrondies).
- Correction trouvée en route : la pastille « obligatoire » (mission précédente) marquait aussi des champs facultatifs à valeur vide
  (surface à retirer, zone d'eau, volume du mélange, faîtage…). Marqueur `facultatif` ajouté sur 11 champs, sans changer aucun calcul.
- Choix simples notés : une mesure obligatoire que la pièce ne fournit pas (ex. longueur d'une cloison) est un réglage commun ;
  une fiche déjà présente dans une pièce n'empêche pas d'en ajouter une seconde (pièce décochée par défaut si l'on vient de son travail).
- Tests : `src/calculs/plusieurs.test.ts` (3 pièces, mesures différentes, quantités, regroupement, pièce incomplète). 1 capture.

## Phase 3 : nouveaux types de travaux (terminée)
- 26 fiches existantes listées (src/calculs/index.ts). Recherche des travaux courants : l'embellissement (peinture, sols) arrive en tête
  (Club de l'Amélioration de l'Habitat 2026, Ymanci, cités par la recherche) ; les fiches manquantes ont été cherchées dans les
  finitions murales et les aménagements extérieurs.
- 5 fiches retenues, sources lues le 30/11/2026 :
  - Enduit de lissage : Bostik, fiche « Enduit de lissage pâte » (07/08/2024), 0,25 kg/m² par passe.
  - Toile de verre : colle Bostik (± 200 g/m², fiche de 2017) ; rouleau d'environ 25 m² déduit de la fiche Brico Dépôt.
  - Clôture en panneaux rigides : notice clotures-grillages.com (panneau 2,02 m, colliers 2/3/4, trous Ø 30 cm).
  - Pavés sur lit de sable : CERIB, guide de pose (août 2010), lit de 3 cm ± 1 cm, joints 2 à 4 mm.
  - Saturateur bois : Tollens, fiche technique (septembre 2023), 14 m²/L par couche, 2 couches.
- Sources refusées pendant la recherche (403, non contournées) : Placo (fiche enduit), Adfors (Novelio), Bricomarché (guide clôture,
  saturateur). Febelcem illisible (erreur de l'outil). D'autres sources ont été prises à la place.
- Prix : 6 matériaux sans valeur trouvée en source → statut « estimé », prix vide, affiché « prix à compléter (Prix à vérifier) ».
  Toile de verre (49,90 €) et saturateur 0,75 L (23,50 €) : prix vus sur les fiches Brico Dépôt, gardés « estimés ». Aucun prix existant modifié.
  Règle de test adaptée : un prix vide est permis seulement pour un estimé.
- Choix simples notés : profondeur des trous 40 cm par défaut (lue sur le schéma de la notice, à confirmer) ; béton de scellement dosé
  comme le béton courant déjà sourcé ; fondation, géotextile et sable de joint des pavés non comptés (pas de valeur lue).
- Fiches écartées et raisons : docs/idees.md. Tests : `src/calculs/fiches-2026.test.ts` (6) + propriétés sur les 31 fiches.

## Phase 4 : main-d'œuvre indicative (terminée)
- `src/calculs/mainOeuvre.ts` : taux horaire 40 € HT/h (à confirmer ; Obat 29/06/2026 et prix-travaux-m2 2026 ; aucune donnée
  Hauts-de-France trouvée), 7 h par jour (estimé : 35 h/semaine, service-public.fr, sur 5 jours), cadences en fourchette pour 6 fiches :
  plafond placo 8,75 à 11,7 m²/jour (Habitatpresto 28/10/2026), carrelage sol et mural 7 à 8 m²/jour, parquet 10 à 30 m²/jour,
  papier peint 15 à 20 m² au sol/jour, peinture 0,5 à 1 pièce/jour (Saint-Gobain 24/04/2025). Autres fiches : « non estimée ».
  Électricité, plomberie, toiture : aucun poste.
- Affichage séparé sous le total d'un travail et du devis (« Main-d'œuvre indicative : X à Y € HT », mention de durée variable).
  Option « Inclure la main-d'œuvre » dans le devis, désactivée par défaut (PDF : ligne et total à part). Réglages > Main-d'œuvre :
  taux, heures par jour, cadences modifiables. Sauvegarde format 5 (`etat.mainOeuvre`), formats 3 et 4 relus avec les valeurs par défaut.
- Choix simples notés : le taux est HT (comme les sources) alors que les matériaux sont TTC, le total « avec main-d'œuvre » le dit ;
  l'option d'inclusion n'est pas mémorisée (désactivée à chaque ouverture du devis) ; cadence peinture = jours de chantier moins
  le jour de séchage (déduction).
- Tests : `src/calculs/main-oeuvre.test.ts` (5).

## Restant
Rien de bloqué. Points à valider : voir le rapport final.

---

# Mission du 30/11/2026 (3) : corrections

1. **Devis incomplet** : `prixACompleter(devis)` compte les lignes sans prix. « Devis incomplet : N prix à compléter » sous le total
   du devis (lien vers « Prix à vérifier »), dans le PDF et dans la liste de courses.
2. **Main-d'œuvre en TTC** : réglage `tva` (Réglages > Main-d'œuvre), 10 % par défaut, à confirmer (impots.gouv.fr modifié le
   05/03/2026 ; service-public.gouv.fr F23568 vérifiée le 21/02/2026, d'après la recherche web, pages non ouvertes). Montants = taux HT ×
   heures × (1 + TVA). « Total avec main-d'œuvre (matériaux TTC + main-d'œuvre TTC) ». Le taux horaire reste saisi en HT (40 €, à confirmer).
   Anciennes données : réglages sans `tva` → 10 % ; format de sauvegarde inchangé (5), car le champ manquant prend sa valeur par défaut.
3. **Cadences estimées** : `estimee` sur plafond placo (calculée d'un exemple), papier peint (reformulée d'une durée par pièce) et peinture
   (jour de séchage retiré). Pastille « estimée » dans Réglages, mention dans la fiche, détail dans « Sources des calculs ». Une cadence
   modifiée par l'utilisateur n'est plus « estimée ».
4. **Fiabilité et limites** : Clôture, Pavés et Toile de verre étaient déjà « Estimation à confirmer » ; leurs limites connues sont
   maintenant écrites dans la fiche (trou de 40 cm lu sur un schéma ; fondation, géotextile, bordures et sable des joints non comptés ;
   aucune surface de rouleau sourcée).
5. **Test navigateur « disparu »** : aucun test supprimé. `npx playwright test --list` liste toujours 9 tests. Le test « captures de
   contrôle » (e2e/affichage.spec.ts) ne tourne qu'avec `CAPTURES=1` : sans cette variable, il est ignoré (« skipped »), d'où 8 réussis
   au dernier `npm run e2e`. La fois précédente, la commande avait été lancée avec `CAPTURES=1`, d'où 9. Rien à rétablir.
6. **Page Brico Dépôt de la toile de verre** : lue le 30/11/2026 par un sous-agent « web-fetch », qui utilise l'outil WebFetch de
   Claude Code : une simple requête HTTP vers la page publique, envoyée depuis les serveurs d'Anthropic (pas depuis le PC), sans service
   de déblocage ni proxy demandés. Son identité exacte (User-Agent, adresse) n'est pas visible et ne peut pas être vérifiée, alors que
   Brico Dépôt refuse notre script honnête (403). Choix prudent : source retirée, prix « à compléter », surface du rouleau (déduite de
   ce prix) supprimée : à saisir depuis l'étiquette. Même traitement pour le saturateur 0,75 L, lu de la même façon (prix vu sur la page
   Brico Dépôt) : prix « à compléter ». Ce sont deux prix ajoutés lors de la mission précédente ; aucun autre prix ne change.
   Règle désormais : Brico Dépôt n'est plus jamais lu depuis un agent.

---

# Mission du 30/11/2026 (4) : main-d'œuvre sur toutes les fiches

- Avant : 6 cadences (plafond placo, carrelage sol et mural, parquet, papier peint, peinture) ; 22 fiches « non estimées » ;
  électricité, plomberie, toiture sans poste.
- Modèle : temps en heures d'une personne de métier par unité de la fiche (`TEMPS`, `src/calculs/mainOeuvre.ts`), fourchette min–max,
  statut « sourcée » (2 sources concordantes) ou « estimée » (une source, ou valeur convertie : jours × 7 h, équipe de 2, exemple).
  Affichage par travail et dans le devis : « Temps estimé : X à Y h (≈ N jours à 7 h) » selon le niveau de l'exécutant, et
  « Coût si artisan : X à Y € TTC » au temps professionnel. Toujours à part ; option « Inclure la main-d'œuvre » inchangée.
- Sources lues (pages publiques gratuites) : IUT Strasbourg Polyvert (gros œuvre), La Maison Saint-Gobain (24/04/2025), Habitatpresto
  (exemples 2026), Quelle Énergie et izi by EDF (combles, électricité), abctravaux et info.fr (clôture, toiture). Écartés : extrait
  Batiprix dans un sujet d'examen (base payante), Scribd (document sans droit), Brico Dépôt / Leroy Merlin / Castorama.
- 17 fiches estimées, 14 « non estimées » (raison affichée dans Réglages > Main-d'œuvre) : cloisons et doublages placo, carreaux de
  plâtre, cloison alvéolaire (aucun rendement dans les pages lues, dont abctravaux et Habitatpresto qui n'en donnaient pas), isolant
  sous chape, béton cellulaire (valeur seulement pour de grands éléments), mélange béton (seulement à la benne ou à la pompe),
  ragréage (temps de séchage seulement), enduit de lissage, toile de verre, saturateur, pavés (prix au forfait), plomberie.
- Électricité et toiture : fourchette donnée avec « Validation professionnelle nécessaire : ordre de grandeur, jamais un chiffrage ».
  Toiture : les deux sources diffèrent beaucoup (0,42 à 2,33 h/m²), fourchette large gardée telle quelle.
- Niveau de l'exécutant (Professionnel × 1, Bricoleur averti × 1,5 par défaut, Débutant × 2) : hypothèses non sourcées, modifiables ;
  seul repère lu : clôture « une journée » à 2 professionnels contre « un week-end » en autoconstruction (info.fr).
- Sauvegarde format 6 (temps par unité, niveau, coefficients). Formats 3 et 4 : valeurs par défaut. Format 5 : les cadences modifiées
  par l'utilisateur (unités par jour) sont converties en heures par unité (heures par jour ÷ cadence), jamais écrasées.
- Choix simples notés : effectif non précisé par une source → 1 personne ; quantités : surface au sol, surface de mur (longueur ×
  hauteur), mètres de clôture, m² de toiture, m² de pièce (électricité), pièce (peinture).
- Aucun compte, licence ni abonnement n'a été nécessaire : aucune question à poser.
- Tests : `src/calculs/main-oeuvre.test.ts` (9) : toutes les fiches couvertes (temps ou raison), min ≤ max, plus de surface ne réduit pas
  le temps, niveau (temps seul), coût TTC, temps modifié, anciennes sauvegardes (3, 4, 5).

---

# Mission du 30/11/2026 (5) : main-d'œuvre professionnelle sur les 14 fiches restantes (INTERROMPUE)

Limite d'usage atteinte pendant la recherche : aucun code modifié. Notes de recherche gardées pour la reprise.

**Sources lues (pages publiques)**
- Plomberie (WC) : mesdepanneurs.fr « changer-wc » (mis à jour le 17/02/2026) : WC au sol 2 à 3 h, WC suspendu déjà installé 3 à 4 h ;
  mesdepanneurs.fr « pose d'un WC suspendu » (non daté) : 1 h 30 à 3 h ; habitatpresto « prix pose WC » (19/07/2024) : 2 à 4 h.
  → 3 sources concordantes pour un WC : ~1,5 à 4 h par appareil (lavabo, douche : aucune durée trouvée).

**Recherches web sans valeur exploitable** (résumés de recherche, pages non lues) : cloison placo (« 20 à 40 m²/jour » Habitatpresto,
phrase tronquée, non confirmée), béton cellulaire, carreaux de plâtre, ragréage (Weber : 300 à 500 m²/compagnon/jour en application
mécanique seulement), pavés (pose mécanisée ou à sec seulement), enduit de lissage, béton à la bétonnière, saturateur, toiture
(remaniement 100 m² en 3 à 5 jours à 2, abctravaux).

**Reste à faire** : supprimer le niveau de l'exécutant (garder les champs lisibles), statuts sourcée / estimée / déduite / indicative,
estimations des 14 fiches (analogies prévues : cloison et doublages depuis le plafond placo, alvéolaire depuis la cloison, toile de verre
depuis le papier peint, ragréage depuis la chape, pavés depuis les dalles sur plots, béton cellulaire depuis les parpaings), dalles sur
plots en vraie fourchette, toiture expliquée, sources, tests, docs, CLAUDE.md, e2e, déploiement.

## Reprise de la mission (5) : terminée

- **Niveau de l'exécutant supprimé** (décision du propriétaire) : la main-d'œuvre est toujours celle d'un professionnel, « Temps estimé
  (professionnel) ». Les champs `niveau` et `coefs` des sauvegardes format 6 restent lus sans erreur et sont ignorés ; format inchangé (6).
  Coût artisan inchangé.
- **Statuts** : sourcée (≥ 2 sources), estimée (1 source ou conversion), déduite (analogie, règle écrite), indicative (ordre de grandeur
  sans source). Une valeur déduite ou indicative pointe toujours vers « mo-analogies » ou « mo-indicatives », jamais vers une source.
- **Nouvelles sources lues** : Weber, fiche weberniv dur (17/08/2021 et 31/03/2016, PDF publics de négoces, texte extrait en local) :
  « application manuelle : 150 à 200 m²/compagnon servi/jour » ; mesdepanneurs.fr (2) et Habitatpresto (WC : 1 h 30 à 4 h).
  La phrase « 20 à 40 m² de placo par jour » attribuée à Habitatpresto n'existe pas dans la page (lue en entier) : non retenue.
- **14 fiches** : ragréage et plomberie estimées ; cloison placo, doublage sur ossature, cloison alvéolaire, carreaux de plâtre, béton
  cellulaire, isolant sous chape, toile de verre, pavés déduites ; doublage collé, enduit de lissage, saturateur, béton à la volée
  indicatives (justification dans « Sources des calculs »). Plus aucune fiche « non estimée ».
- **Équipes ramenées à 1 personne** : Weber « compagnon servi » = applicateur + aide (×2) ; toiture et combles : équipes de 2.
- **Dalles sur plots** : les deux exemples lus donnent 1 h/m² ; gardé comme « valeur unique », affiché comme tel (seule exception au
  min < max, vérifiée par test).
- **Toiture** : aucune source lue ne réduit l'écart 0,42–2,33 h/m² ; fourchette gardée et expliquée (grand pan simple contre petite
  surface où installation et finitions pèsent).
- Choix simples notés : plomberie au nombre d'appareils (lavabo, douche… au même temps qu'un WC, faute de source) ; enduit de lissage
  sur murs et plafond × nombre de passes, ouvertures non déduites ; béton à la volée au volume saisi ou surface × épaisseur.
- Tests : `src/calculs/main-oeuvre.test.ts` (11) : aucune fiche sans estimation, statuts valides, min < max, unités, mention
  professionnelle, sauvegardes 3 à 6 (niveau ignoré, cadences du format 5 converties).

# Mission du 01/12/2026 : 4 corrections de main-d'œuvre

Sources lues pendant la mission (pages publiques) : sixfourslesplages.com (rendements d'un plaquiste, novembre 2026), Matiso
(cloison, non daté), Batinea (salle de bain, non daté), Batirama (joint mince, 13/04/2010), Polyvert (relu), Saint-Gobain (relu).
Détail des calculs dans « Sources des calculs » (`mo-cloison`, `mo-plomberie`, `mo-analogies`).

- **Toile de verre** : le temps était celui du papier peint en m² AU SOL alors que la fiche compte des m² de MUR (et de plafond).
  Quantité = murs + plafond éventuel (ouvertures non déduites, comme l'enduit de lissage) ; 0,15 à 0,18 h/m² (papier peint ramené
  aux m² de mur : pièce carrée de 15 à 20 m², 2,50 m de haut). Toujours « déduite ».
- **Cloison placo** : 0,6–0,8 → 1 à 1,6 h/m² de cloison (ossature + plaques et bandes sur 2 faces), « estimée » (deux sources,
  converties). **Doublage sur ossature** : 0,6–0,8 → 0,6 à 1,2 h/m² (une face + laine), « déduite ».
- **Plomberie** : 1,5–4 → 1 à 4 h par appareil, « estimée » → « déduite » (WC, lavabo, douche, baignoire lus ; évier, lave-linge,
  lave-vaisselle sans source).
- **Béton cellulaire** : 1–2 → 0,6 à 0,9 h/m² (parpaings Polyvert 1,00–1,50 h/m² avec 40 % de gain du joint mince, Batirama), « déduite ».
- Choix simples (règle d'ambiguïté) :
  - plomberie : une seule fourchette par appareil, pas de temps différent par appareil (le réglage de l'utilisateur est une seule
    fourchette par fiche ; toutes les durées lues tiennent dans 1 à 4 h). Statut de la fiche = le plus faible (« déduite »), même
    pour un WC seul qui, lui, est sourcé ;
  - cloison : temps d'une cloison 2 faces 1 plaque par face ; une face, 2 plaques par face ou un isolant ne changent pas le temps ;
  - doublage collé (« indicative », 2/3 de l'ancien temps du doublage sur ossature) non modifié : hors du périmètre demandé ;
  - toile de verre : un temps déjà modifié par l'utilisateur (en h par m² au sol) est désormais appliqué aux m² de mur. Il n'est pas
    écrasé, mais il faut le ressaisir (fonction ajoutée le 30/11/2026 : très peu probable).
- Aucun prix, aucune formule de matériaux, aucun format de sauvegarde modifié (format 6). Tests : `main-oeuvre.test.ts` (13).

# Mission du 01/12/2026 (2) : 5 fonctions inspirées de l'étude de la concurrence

Branche `fonctions-concurrence`. Idées de `docs/etude-concurrence.md` (document d'étude, non commité).

## Phase 0 : état du dépôt (terminée)
`public/prix.json` et `public/prix-diagnostic.json` modifiés en local par `npm run prix` du 30/11 (23 h 06) : ils sont **en avance**
sur origin/main (lecture de 22 h 22, 0 page lue), pas en retard. Aucun prix changé (163 matériaux comparés), seules les dates de
lecture et le diagnostic (2 pages en 404) diffèrent. Données absentes de GitHub : laissées telles quelles, jamais commitées.

## Phase 1 : marge pour imprévus (terminée)
- Réglage par chantier (`chantier.margeImprevus`, % du total matériaux), désactivé par défaut. Écran Devis : « Aucune », 10 %,
  15 % ou un autre pourcentage ; lignes « Total matériaux », « Marge pour imprévus (x %) », « Total avec marge » ; même chose dans
  le PDF et le texte partagé, avec la phrase qui la distingue de la perte. Les quantités ne changent jamais (testé).
- Choix rapides : 10 et 15 % seulement, sourcés (La Maison Saint-Gobain, travaux.com, lus le 01/12/2026 ; « Sources des calculs »,
  `marge-imprevus`). **5 % non proposé** : aucune source lue.
- Choix (ambiguïté) : la marge s'applique au total matériaux. Le « Total avec main-d'œuvre » (matériaux + main-d'œuvre) et le
  budget de l'accueil (prévu / dépensé) restent sans marge : la marge est une réserve, pas une dépense prévue. Valeur plafonnée à 100 %.
- Sauvegardes : champ facultatif, format 6 inchangé ; absent ou abîmé = 0 (`margeDe`). Tests : `nouveautes-decembre.test.ts`.
- Contrôles : 323 tests, lint (2 avertissements connus), build.

## Phase 2 : partage de la liste de courses (terminée)
- Liste de courses : interrupteur « Inclure les prix » (désactivé par défaut) et bouton « Partager la liste ». Feuille de partage
  du téléphone (Web Share), sinon copie du texte (presse-papiers, puis ancienne méthode) avec un message. Rien n'est envoyé par
  l'appli ; fonctionne hors ligne (aucune requête).
- Texte (`texteCourses`) : seulement ce qui reste à acheter (lignes cochées retirées, stock déduit, « besoin x dont y déjà en
  stock ») ; avec les prix : montant par ligne, « prix à compléter » si un prix manque (jamais 0 €), reste à acheter TTC.
- Partage commun au devis et à la liste (`src/ui/partage.ts`, `partagerTexte`) : un partage fermé par l'utilisateur ne déclenche
  pas de copie ; un refus (NotAllowedError…) passe à la copie.
- Contrôles : 330 tests, lint, build.

## Phase 3 : avant d'aller au magasin (terminée)
- Nouvel écran par chantier (`#/chantier/:cid/magasin`), ouvert depuis la liste de courses : cases à cocher mémorisées
  (`chantier.verifsMagasin`, facultatif, format 6 inchangé ; un fichier où ce champ n'est pas une liste de textes est refusé, comme
  pour le stock).
- « Selon votre chantier » (`verificationsMagasin`, `src/calculs/magasin.ts`) : prix manquants (lien « Prix à vérifier »), prix
  estimés (ni relevés ni saisis), quantités arrondies au conditionnement (avec un exemple), stock noté à recompter (ou « Noter ce
  que vous avez déjà »), mesures (pièces sans dimensions nommées).
- « Rappels pratiques », les mêmes pour tous et sans règle technique : références, emporter la liste, transport, tickets de caisse.
- Choix : une vérification qui n'a plus lieu d'être disparaît, sa case reste mémorisée (elle revient cochée si la situation revient).
  « Tout décocher » demande confirmation. Aucune norme ni chiffre technique dans ces textes (testé).
- Contrôles : 337 tests, lint, build.

## Phase 4 : détail des calculs dans le PDF (terminée)
- Devis : interrupteur « Inclure le détail des calculs » (désactivé par défaut). Annexe du PDF, sur une nouvelle page, un bloc par
  travail (`detailTravail`, `src/calculs/detail.ts`) : pièce et fiche, mesures et choix en clair (champs masqués ou vides omis,
  ouvertures « 1 porte de 1,7 m² »), perte appliquée, valeurs calculées (surfaces, volumes…), fiabilité, avertissements et conseils
  du calculateur, main-d'œuvre indicative (temps, coût, statut, source), date et version des calculs, puis « Ratios utilisés (la
  formule en mots) » : chaque ratio de « Sources des calculs » de la fiche, avec sa source, son lien et sa date.
- Choix : la « formule en mots » reprend les ratios déjà écrits et sourcés (aucun texte technique nouveau). Les ratios sont
  retrouvés par le nom de la fiche (`ratiosDe`) ; ceux de la main-d'œuvre, du prix milieu de gamme et de la marge sont à part.
  Chaque fiche a au moins un ratio (testé). A4 : texte 9 pt, bloc non coupé entre deux pages quand c'est possible.
- Contrôles : 342 tests, lint, build.

## Phase 5 : estimation rapide sur l'accueil (terminée)
- Carte repliable « Estimation rapide » (accueil, avec ou sans chantier) : choix du travail, longueur et largeur de la pièce (et
  hauteur sous plafond seulement si la fiche s'en sert), « Soit x m² au sol et y m² de murs », puis le résultat habituel des fiches
  (`ResultatCalcul` : à acheter, conditionnements, prix et leur date, fiabilité, avertissements, main-d'œuvre à part). Rien n'est
  enregistré tant qu'on ne le demande pas.
- « Enregistrer comme chantier » crée en une fois le chantier « Estimation : <travail> », une pièce rectangulaire « Pièce » avec ces
  dimensions et le travail lié à la pièce (estimation datée comme un travail ordinaire). « Affiner (portes, fenêtres, produits) »
  crée la même chose et ouvre la fiche complète du travail.
- Aucune logique dupliquée (`src/calculs/express.ts`) : la pièce remplit les champs liés (`valeursPiece`), la fiche calcule.
- **Fiches proposées (11)** : peinture, carrelage sol, parquet / stratifié / vinyle, papier peint, enduit de lissage, plafond placo,
  doublage collé, doublage sur ossature, isolation des combles, ragréage, chape traditionnelle. Testé : chacune donne des matériaux
  avec ses valeurs par défaut, sans champ vide ni avertissement.
- **Écartées** : cloisons, carreaux de plâtre et murs neufs (leur longueur n'est pas celle de la pièce), carrelage mural (hauteur de
  faïence à saisir), toile de verre (format de rouleau à saisir), dalle béton et isolant sous chape (niveau « estimation » :
  l'épaisseur et l'usage décident de tout), électricité, plomberie et toiture (validation professionnelle), fiches d'extérieur.
- Choix : pièce sans porte ni fenêtre déduite (dit à l'écran ; « Affiner » permet de les ajouter) ; prix actuels (pas de chantier,
  donc pas de « Garder les prix »).
- Contrôles : 345 tests, lint, build ; E2E « estimation rapide » (enregistrer, affiner, carrelage sans hauteur).

## Phase 6 : tests de navigateur et accessibilité (terminée)
- `e2e/parcours.spec.ts` (en ligne et hors ligne) : marge 10 % (lignes à part), détail des calculs dans la version imprimable,
  liste partagée avec les prix (texte copié relu dans le presse-papiers, le partage du système étant désactivé pour le test),
  « Avant d'aller au magasin » (case cochée gardée après rechargement). Nouveau test : estimation rapide.
- `e2e/affichage.spec.ts` : écran `#/chantier/c/magasin` ajouté aux 16 écrans (débordements 360/390/430 px, axe clair et sombre) ;
  état de test avec une marge de 10 % ; estimation rapide remplie à 360 px, débordement et axe en clair et en sombre.
- Résultat : 13 tests réussis (1 ignoré : captures sur demande), aucune anomalie axe « serious » ou « critical » : rien à corriger.

## Phase 7 : contrôle croisé des calculs (terminée, aucune formule modifiée)
Méthode : mêmes mesures saisies dans les outils publics (Playwright MCP, sans compte, le 01/12/2026), comparées aux calculateurs de
Travaux (valeurs par défaut, perte 10 %). Leurs résultats servent de contrôle, jamais de source : aucun chiffre ni ratio repris.

**Cloison placo** (CalculPro, cloison 72/48, BA13 1200 × 2500, montants M48 à 60 cm, 2 faces, hauteur 2,50 m ; porte 90 × 210,
fenêtre 120 × 100). Travaux : `cloison-placo`, mêmes ouvertures (1,89 m² et 1,2 m²).

| Cas | Plaques (Travaux / CalculPro) | Montants | Rails (barres de 3 m) | Bande à joint | Enduit |
|---|---|---|---|---|---|
| 1. 4 m, sans ouverture | 8 / 8 (0 %) | 8 / 8 | 3 / 3 | 28 / 30 m (−7 %) | 10 / 7 kg (+43 %) |
| 2. 4 m, 1 porte | 6 / 8 (**−25 %**) | 10 / 10 | 3 / 4 (**−25 %**) | 23 / 30 m (**−24 %**) | 8 / 7 kg (+16 %) |
| 3. 3 m, sans ouverture | 6 / 6 (0 %) | 6 / 6 | 2 / 3 (même longueur, 6 m) | 21 / 22 m (−5 %) | 7,5 / 5 kg (+50 %) |
| 4. 6,2 m, porte + fenêtre | 10 / 12 (**−17 %**) | 14 / 15 (−7 %) | 5 / 6 (**−22 %** en longueur) | 35 / 44 m (**−21 %**) | 12 / 11 kg (+13 %) |

Achats identiques pour vis (1 boîte), bande (1 rouleau de 150 m) et enduit (1 sac de 25 kg) dans les 4 cas.

Recherche des règles (écarts > 10 %) :
- **Enduit** (Travaux plus haut) : 0,5 kg/m² de plaque, haut de la fourchette sourcée 0,3–0,5 (prudent). Lu : guide des enduits
  Placo (poudre « 330 g/m² ») et SNIP fiche conseil n° 18, version 2025 (« 350 g/m² par face pour les enduits en poudre »,
  plaques de 1200). Aucune source n'impose de baisser : **écart à vérifier** (proposition : 0,35 kg/m² pour l'enduit en poudre).
- **Bande à joint** (Travaux plus bas) : 1,4 m par m² de plaque. SNIP fiche n° 18 : 3,47 ml par m² de cloison 72/48 (2 faces),
  soit environ 1,74 m par m² de plaque (−19 % chez nous). Achat inchangé dans les cas courants (rouleau de 150 m).
  **Écart à vérifier**, proposition à valider : 1,74 m/m² (toutes les fiches placo utilisent ce ratio, `VERSION_CALCULS` à incrémenter).
- **Plaques avec ouvertures** : Travaux retire la surface des portes et fenêtres ; CalculPro compte des plaques entières par
  colonne (calepinage). SNIP fiche n° 18 donne des ratios par m² d'ouvrage, sans règle sur les baies. Aucune source n'impose
  l'une ou l'autre méthode : **écart à vérifier** (une porte « coûte » souvent plus de chutes que sa surface).
- **Rails avec ouvertures** : CalculPro ajoute des rails autour des baies. Extrait d'un guide fabricant (Fermacell, cloisons en
  plaques de fibres-gypse, lu seulement en extrait de recherche) : « au-dessus du passage de porte, on dispose un rail en guise de
  linteau ». Longueur des retours non lue : rien d'inventé, **écart à vérifier** (proposition : un rail en linteau par porte).
- Remarque (< 10 %) : hauteurs limites des cloisons M48 affichées par CalculPro (2,60 / 2,90 / 3,20 / 3,60 m selon entraxe et
  doublage) un peu plus hautes que celles de Travaux (2,50 / 2,80 / 3,05 / 3,45 m), qui restent du côté prudent.

**Carrelage sol** (floorplanning.app) : l'outil demande une inscription (mot de passe) ; sans compte, contrôle fait sur ses
**projets d'exemple publics** (mesures, format, joint et réserve affichés), recalculés dans Travaux (`carrelage`).

| Cas (floorplanning) | Surface | Travaux, perte 10 % | Travaux, même réserve | floorplanning | Écart |
|---|---|---|---|---|---|
| A. 3,70 × 2,90 m, 60 × 60, joint 3 mm, réserve 5 % | 10,73 m² | 33 carreaux | 32 | 51 | **−35 %** |
| B. 4,15 × 3,25 m, 60 × 60, joint 3 mm, réserve 8 % | 13,49 m² | 42 | 41 | 46 | −9 % (−11 %) |
| C. 4,15 × 3,25 m, 30 × 60, joint 3 mm, réserve 8 % | 13,49 m² | 83 | 81 | 98 | **−15 %** |
| D. 2,40 × 1,80 m moins baignoire et coffrage, 30 × 60, joint 2 mm, réserve 10 % | 2,82 m² | 18 | 18 | 35 | **−49 %** |

- Cause : floorplanning compte **chaque coupe comme un carreau entier** (aucune chute réutilisée) sur un calepinage réel ; Travaux
  applique la perte en % (guides de pose : 10 % en pose droite, 15 % en diagonale, ±5 points selon la difficulté).
- Vérification à la main du cas A (pose depuis un angle) : 6 colonnes entières + 1 bande de 8 cm, 4 rangées entières + 1 rangée de
  49 cm, soit 24 entiers et 11 coupes, dont les bandes se tirent des chutes des coupes de 49 cm : environ 31 carreaux. Le chiffre
  de Travaux (33) est plausible ; celui de floorplanning est un plafond (aucune réutilisation).
- Aucune source technique (DTU 52.2, fabricants) n'impose un calcul carreau par carreau : **formule inchangée**, **écart à
  vérifier** pour les très petites pièces encombrées (cas D) et les grands formats dans une petite pièce (cas A) : la difficulté
  « complexe » (+5 points) existe déjà ; un conseil à l'écran serait un texte technique nouveau, donc non ajouté sans source.

Contrôles : 345 tests, lint, build (aucun code de calcul modifié pendant cette phase).

# Mission du 01/12/2026 (3) : corrections placo, carrelage des petites pièces, cohérence de l'interface

Branche `placo-carrelage-coherence`.

## Phase 0 : fichiers de prix locaux (terminée)
- `public/prix.json` : ne différait de origin/main que par des dates et heures de lecture (163 prix identiques) → annulé (`git restore`).
- `public/prix-diagnostic.json` : différence autre que des dates (passage local du 30/11 à 23 h 06 : 110 pages lues au lieu de 0,
  2 échecs en 404 au lieu de 112 refus 403) → laissé tel quel, non commité.

## Phase 1 : corrections placo, cloison (terminée)
Sources lues en entier le 01/12/2026 : SNIP fiche conseil n° 18 (2025, 17 pages) ; Placo « Guide enduits et mortiers » (64 pages) ;
Fermacell « Cloisons, prescription et mise en œuvre » (84 pages, état 01/2012) ; Règles professionnelles FFB-CAPEB-SNIP « Ouvrages en
plaques de plâtre » (146 pages) ; Siniat, carnet de pose « Comment réaliser une cloison » (page web).
- **Bande à joint** : 1,4 m par m² de plaque (plaques intérieures comprises) → **1,735 m par m² de parement** en 1 plaque par face,
  **1,665 m** en 2 plaques par face (SNIP : 3,47 et 3,33 ml/m² de cloison deux faces, chutes comprises ; la plaque intérieure n'est
  pas bandée). Cas 4 × 2,5 m : 28 m → 34,7 m (1 peau) ; 56 m → 33,3 m (2 peaux). Achat inchangé (rouleau de 150 m).
- **Enduit** : 0,5 kg par m² de plaque → **0,35 kg par m² de parement**. Les deux sources valent pour les mêmes conditions que le
  calcul (enduit en poudre, bande papier, plaques de 1200 mm) : SNIP 350 g/m² par face, Placo 330 g/m² ; la plus haute est retenue.
  Cas 4 × 2,5 m : 10 kg → 7 kg (1 sac de 25 kg dans les deux cas).
- **Rail au-dessus des portes : pas de changement.** Les Règles professionnelles (§ 6.3.4.3, 6.3.6.1) confirment un rail fixé sur la
  traverse haute de l'huisserie, mais aussi que le rail bas est interrompu au droit de la porte : la longueur totale reste 2 × la
  longueur de la cloison (déduction notée « à confirmer »). Fermacell (rail en linteau) vaut pour ses plaques en fibres-gypse, pas
  pour les plaques de plâtre ; le NF DTU 25.41 est payant et n'a pas été lu (une copie non autorisée trouvée en ligne a été écartée).
- **Plaques autour des portes : calcul inchangé**, note courte dans la fiche quand il y a une ouverture (premier joint à 20 cm au
  moins de l'huisserie, Règles professionnelles § 6.3.11.3, donc plus de chutes). Autre note sourcée (SNIP) : au-delà de 3 m de
  haut, la bande et l'enduit des joints horizontaux ne sont pas comptés.
- `VERSION_CALCULS` 1 → 2 (les travaux enregistrés gardent leur numéro). « Sources des calculs » : `bande-cloison`,
  `enduit-cloison`, `rail-huisserie`, `joints-huisserie` ; `bande-14` et `enduit` ne concernent plus que le plafond.
- **À vérifier (non changé, hors périmètre)** : plafond placo, bande 1,4 m/m² contre 1,58 ml/m² au SNIP (plafond 8 × 10 m) ; hauteurs
  limites M48 : Siniat donne 3,40 m (entraxe 0,40, montants accolés) contre 3,45 m dans l'appli, qui suit les Règles
  professionnelles (tableau 9 : 3,45 m) ; en 2 plaques par face l'appli reste en dessous des Règles (3,45 contre 3,50 m).
- Tests : `corrections-placo-carrelage.test.ts` (9) ; cas chiffré de `calculs.test.ts` mis à jour. Contrôles : 354 tests, lint, build.

## Phase 2 : carrelage dans les petites pièces (terminée, rien changé)
- Recherche (01/12/2026) d'une règle sérieuse sur la perte selon la taille de la pièce, le format, la pose et la complexité, et sur la
  réserve : le NF DTU 52.2 est payant (non lu) ; la FAQ du fabricant Keope conseille « de 5 % à 10 % » de réserve, plus si les
  carreaux sont chers ou difficiles à retrouver (section quantités lue), sans règle par taille de pièce ni par format ; les autres
  résultats sont des calculateurs ou des articles sans source (10 % droite, 15 % diagonale, 20 % chevrons, déjà dans l'appli).
- **Aucune source claire** : perte par défaut, réglage de difficulté et textes à l'écran **inchangés** ; l'écart reste « à vérifier ».
- Cas « petite salle de bains avec baignoire » (2,40 × 1,80 m moins 1,5 m² de baignoire et coffrage = 2,82 m², carreaux 30 × 60,
  joint 2 mm), refait : difficulté simple 17 carreaux, normale 18, complexe 19 ; dans tous les cas **3 cartons de 1,44 m² achetés
  (24 carreaux)**. Le projet d'exemple de floorplanning en compte 35 (chaque coupe comptée comme un carreau entier). Effet de la
  mission : aucun (pas de changement de formule).
- Contrôles : 354 tests, lint, build (aucun code modifié dans cette phase).

## Phase 3 : cohérence de l'interface (terminée)
- **Marge pour imprévus incluse partout où le total du chantier s'affiche**, toujours sur une ligne à part et libellée
  (`totauxChantier`, composant `LignesMarge`) : devis (écran, texte, PDF), en-tête du chantier (« Matériaux du chantier TTC »,
  « Marge pour imprévus (x %) », « Total avec marge TTC »), accueil (budget estimé marge comprise et ligne « Matériaux … + marge
  pour imprévus … »), dépenses (prévu du chantier marge comprise, avec le détail ; ligne « Marge pour imprévus » dans le tableau du
  PDF), « Total avec main-d'œuvre » (matériaux + marge + main-d'œuvre, écran et PDF).
- Choix : la marge est une réserve du chantier ; les montants **par pièce** (pièce, devis par pièce, jauges par pièce) restent sans
  marge. Remplace le choix de la mission (2) (total avec main-d'œuvre et accueil sans marge).
- **« Affiner » ne crée plus rien** : nouvel écran `#/estimation/:fiche` (`EstimationFiche`), fiche complète pré-remplie avec les
  mesures de l'estimation rapide (champs liés comme dans une pièce), bandeau « Estimation non enregistrée », seul « Enregistrer
  comme chantier » crée le chantier, la pièce et le travail. Page rechargée (mesures perdues) : « Estimation à refaire », rien
  n'avait été enregistré. Peu invasif : nouvelle route, aucune donnée ni sauvegarde modifiée.
- Tests : 2 tests unitaires (totaux, accueil, dépenses) ; E2E ajustés (total avec main-d'œuvre, accueil après restauration,
  « Affiner » sans création puis enregistrement, page rechargée) ; axe et débordement à 360 px sur l'écran « Affiner ».
- Note : un serveur d'aperçu oublié (port 4173) servait une version ancienne aux tests E2E (`reuseExistingServer`) ; arrêté, suite
  relancée sur une version reconstruite : 13 réussis. Contrôles : 356 tests, lint, build.

## Phase 4 : bilan (terminée)
- `docs/produit.md` (parcours « Affiner », marge dans tous les totaux du chantier, quantités de placo), `CLAUDE.md` (60 lignes),
  ce document. Livraison : branche `placo-carrelage-coherence`, Pull Request, contrôles GitHub, fusion, déploiement, HTTP 200.

# Mission du 02/12/2026 : plafond placo, notes cloison et carrelage, relevé de prix depuis le PC

## Phase 1 : calculs (terminée)
- **Bande du plafond placo : 1,4 → 1,58 m par m² de plafond.** Source lue en entier le 02/12/2026 : SNIP, fiche conseil n° 18
  (version 2025). Mêmes conditions que la fiche : plafond sur fourrures, BA13, entraxe 50 ou 60 cm, simple ou double parement
  (1,58 dans les 4 colonnes), périphérie et 5 % de chutes compris. Calcul SNIP sur 8 × 10 m : dans une petite pièce la périphérie
  pèse plus, 1,58 reste donc un minimum (noté en exclusion). `BANDE_PLAFOND` (plafond.ts), `VERSION_CALCULS` 2 → 3. Exemple :
  plafond 5 × 5 m, 35 m → 39,5 m de bande (toujours 1 rouleau de 150 m).
- **Hauteur maximale des cloisons : valeurs inchangées** (Règles professionnelles). Note « Selon le système, la hauteur maximale
  peut être plus basse : vérifiez la notice du fabricant » affichée quand la hauteur dépasse la limite moins 10 cm (écart Siniat :
  5 cm). Choix : pas sur toutes les cloisons, pour ne pas noyer le conseil ; elle apparaît donc sur la cloison par défaut (2,50 m,
  entraxe 0,60 : pile à la limite), ce qui est juste.
- **Carrelage : conseil de réserve 5 à 10 %** (FAQ Keope « Combien de carreaux faut-il commander ? », page lue en entier le
  02/12/2026 : erreurs de pose, casse, remplacement futur ; plus si les carreaux sont chers ou difficiles à retrouver ; même lot).
  Note sur les fiches carrelage sol et mural (`RESERVE_CARRELAGE`, `calculCarreaux`) ; formule et quantités inchangées.
- À vérifier (non changé, hors demande) : doublage, bande 1,4 m/m² contre 1,73 ml/m² au SNIP (contre-cloisons) ; enduit du
  plafond 0,5 kg/m² contre 0,35 au SNIP.
- Tests : `plafond-cloison-reserve.test.ts` (5) ; 2 tests ajustés (version ≥ 2 ; note des ouvertures testée en entraxe 0,40).
  Contrôles : 361 tests, lint (2 avertissements anciens), build.

## Phase 2 : fichiers de prix locaux (terminée, rien publié)
- `public/prix-diagnostic.json` local = relevé lancé depuis le PC le 30/11/2026 à 23 h 06 (UTC) : 110 pages lues, « à vérifier »
  vide, 2 échecs **HTTP 404** (pages retirées par Brico Dépôt) : `tube-descente-80` et `cable-3g15-100`. Leurs anciens prix sont
  gardés par le script. Version en ligne : relevé GitHub du même jour, 0 page lue, 112 échecs HTTP 403.
- Prix modifiés ? Le `prix.json` de ce relevé avait été écarté (`git restore`, mission précédente) : on ne peut pas le savoir
  avec ce fichier ; le relevé frais de la phase 3 répond. Aucun prix utilisateur concerné (ils sont dans le navigateur, jamais
  dans ces fichiers ; `migrerPrix` ne les écrase pas). Fichier local remplacé par celui de la phase 3.

## Phase 3 : relevé de prix depuis ce PC (terminée, publié)
- `npm run prix` lancé depuis le PC le 02/12/2026 (script du projet : robot nommé `TravauxPrixBot`, pause de 1,5 s, fiches
  produits seulement, sans proxy ni déblocage) : **112 pages lues, 0 échec, 0 « à vérifier »**, aucun 403, 503 ni captcha.
  Les 2 pages en 404 du 30/11 répondent de nouveau.
- Contrôles : **aucun prix changé** (163 matériaux, 0 source au prix différent : seules les dates de lecture avancent) ; aucune
  variation > 25 % (le script l'aurait mise « à vérifier » sans l'appliquer) ; 112 sources lues avec URL et date ; statuts
  121 « releve », 42 « estime » ; version des prix 7 inchangée ; prix utilisateur non concernés (navigateur, `migrerPrix`).
- Publiés dans la PR : `public/prix.json`, `public/prix-diagnostic.json`.
- **Le script fonctionne depuis ce PC mais pas depuis GitHub** (Brico Dépôt répond 403 aux serveurs de GitHub : 112 échecs le
  30/11) : le lancer **à la main** depuis le PC (`npm run prix`), puis publier les deux fichiers par une PR. Le relevé du lundi
  sur GitHub ne casse rien : il garde les anciens prix.

## Fin (terminée)
- `docs/produit.md` (plafond, note de hauteur, réserve carrelage, relevé de prix manuel), `CLAUDE.md` (60 lignes), ce document.
  Livraison : branche `calculs-prix-pc`, Pull Request, contrôles GitHub, fusion, déploiement, HTTP 200.

# Mission du 02/12/2026 (2) : refonte graphique (visuel uniquement)

Choix de Kevin : refonte complète (police, palette, icône), au lieu d'une simple finition. Aucun calcul, aucune donnée, aucun
format de sauvegarde, aucun texte ni libellé modifié.

## Phase 1 : système de design (terminée)
- Jetons en tête de `src/styles.css` : couleurs (`light-dark()` : fond plâtre chaud #EFEDE8 / #141311, graphite chaud #1C1A17,
  une seule couleur d'accent, le jaune chantier #FFC21A), couleurs d'état (ok, info, attention, neutre : 3 niveaux de fiabilité et
  statuts de main-d'œuvre), espacements par 4 px (`--e-1` à `--e-6`), rayons (`--r-s` à `--r-plein`), ombres (`--ombre-1`, `-2`),
  typographie (`--police`, tailles `--t-*`, graisses `--g-*`), durées (`--d-court` 150, `--d-moyen` 200, `--d-long` 250 ms).
- Police variable auto-hébergée : `@fontsource-variable/atkinson-hyperlegible-next` (même famille, lisible, hors ligne via le
  précache) ; ancienne `@fontsource/atkinson-hyperlegible` retirée. Chiffres tabulaires sur les montants et les quantités.
- Zones tactiles : 48 px gardés (plus que les 44 px demandés). Choix : liens en couleur du texte, soulignés (une seule couleur
  d'accent) ; focus graphite en clair, jaune en sombre.

## Phase 2 : composants et écrans (terminée)
- Tous les écrans passent par les classes communes (`.carte`, `.bouton`, `.champ`, `.resultat`, `.famille`, `.bande-total`…) :
  cartes aérées avec ombre légère, champs de 52 px plus larges, bordures fines, barre du bas avec ombre, en-tête plus affirmé.
- Élément marquant : bande du total, grands chiffres (2,5 rem) bordés d'une graduation de mètre ruban.
- Carte de chantier (accueil) : le montant passe sous le nom quand la place manque (le nom tenait sur 6 lignes).
- États vides : petit plan de pièce en SVG (pointillés, repères jaunes) derrière l'icône. Schémas : `currentColor`, déjà à la palette.
- PDF : en-tête souligné de jaune, total bordé de jaune, police et chiffres tabulaires. Icône : graphite chaud et graduation sous la
  maison (`scripts/gen-icons.mjs`, PNG régénérés) ; manifeste `theme_color` #1C1A17 ; `theme-color` clair et sombre dans index.html.

## Phase 3 : animations (terminée)
- Transition entre pages : View Transitions API (`src/ui/Transitions.tsx` : clics sur les liens internes, `flushSync`,
  `HashRouter useTransitions={false}` ; HashRouter ne gère pas `viewTransition`), sinon fondu CSS (`.sans-vt`). Liens des feuilles
  basses laissés au routeur (ils naviguent avec `replace` et `state`).
- Appui sur les boutons (scale .97), cartes qui glissent en place, totaux qui remontent quand ils changent (clé React = valeur).
- Choix : les cartes et les totaux n'animent **que transform** ; le fondu passe par la transition de page (une image de la page).
  Raison : axe mesurait les contrastes pendant un fondu d'opacité et les trouvait trop faibles.
- Tout est coupé avec `prefers-reduced-motion` (CSS et JS). Fluidité, émulation mobile, processeur ×4 : images de 4 à 6 ms en
  moyenne, une seule image longue (60 à 70 ms) au rendu de la nouvelle page, aucune pendant les animations.

## Phase 4 : vérification (terminée)
- Captures 390 px, clair et sombre, avant et après : `docs/captures/avant`, `docs/captures/apres` (accueil, chantier, pièce,
  fiche, devis, courses), MCP Playwright.
- Corrigé après captures : carte de chantier trop serrée ; bande du total sombre confondue avec le bloc main-d'œuvre (fond plus
  sombre et liseré) ; résumé de la pièce « 13 m² · 14,6 m de mur » revenu sur une ligne (1,32 rem) ; tuiles de forme de 56 px ;
  bouton collant à 72 px du bas et dégradé au-dessus de lui transparent aux appuis (`pointer-events`). Raison : le bouton collant
  cachait à moitié « Une porte de moins / de plus » (axe target-size, échec sur GitHub) ; il reste 49 px visibles sur 52.
- Champs et en-tête gardent leurs hauteurs d'origine (52 et 60 px) pour la même raison.
- E2E : 13 réussis (axe WCAG 2.2 AA sans erreur grave ni critique, débordements 360/390/430 px clair et sombre). Aucun test modifié.
- Taille : JS + CSS 641,9 → 648,9 ko (+1,1 %) ; tous les fichiers précachés 682 258 → 707 678 octets (+3,7 %, police latin-ext
  comprise). Contrôles : 361 tests, lint (2 avertissements anciens), build.

## Livraison des deux missions du 02/12/2026
- **PR n° 13** (plafond 1,58 m/m², notes cloison et carrelage, relevé de prix depuis le PC) : à l'ouverture, **panne de GitHub
  Actions** (« major outage » sur githubstatus.com), aucun contrôle lancé pendant environ 30 minutes. Attente sans fusion ;
  contrôles relancés par GitHub à la fin de la panne, tous verts, puis fusion, déploiement réussi, HTTP 200, `main` à jour,
  361 tests.
- **PR n° 14** (refonte graphique) : premier passage refusé par GitHub (axe target-size : « Une porte de moins / de plus » à
  moitié cachés par le bouton collant ; la mise en page sous Linux diffère de quelques pixels de celle du PC). Corrigé (résumé de
  la pièce sur une ligne, tuiles de forme de 56 px, bouton collant à 72 px), contrôles verts, fusion, déploiement réussi,
  HTTP 200, `main` à jour, 361 tests.

# Mission du 03/12/2026 : doublage et enduit du plafond (SNIP), bouton « Ajouter un travail »

## Calculs (terminé)
- Source relue en entier (Firecrawl, 03/12/2026) : SNIP, fiche conseil n° 18 (version 2025).
- **Doublage sur ossature, bande à joint : 1,4 → 1,73 m par m².** Même cas que la fiche : contre-cloison sur fourrure avec appui
  intermédiaire, plaques de 1200 mm, entraxe 60 cm, simple peau, moins de 3 m de haut (1,73 dans les 4 colonnes, 5 % de chutes
  compris). `BANDE_DOUBLAGE_OSSATURE` (doublage.ts). Exemple : mur 4 × 2,5 m, 14 → 17,3 m de bande (toujours 1 rouleau).
- **Plafond placo, enduit : 0,5 → 0,35 kg/m² en poudre, 0,45 kg/m² en pâte.** La fiche donne 350 g/m² par face en poudre et
  450 g/m² pour les enduits prêts à l'emploi (plaques de 1200 mm) ; un plafond n'a qu'une face. Choix : la demande disait 0,35
  pour l'enduit du plafond, mais la source donne 0,45 pour la pâte ; appliquer 0,35 à la pâte la contredirait.
  `ENDUIT_PLAFOND_KG` (plafond.ts). Exemple : plafond 5 × 4 m, 10 → 7 kg en poudre, 10 → 9 kg en pâte.
- Non changé (hors demande) : enduit du doublage sur ossature (0,5 kg/m²), bande du doublage collé (1,75 m/m², hors fiche SNIP).
- « Sources des calculs » : `enduit` réécrite, `bande-doublage-ossature` ajoutée (lien, date, conditions, exclusions).
  `VERSION_CALCULS` 3 → 4 (les anciens travaux sont signalés et peuvent être recalculés).
- Tests : `doublage-plafond-snip.test.ts` (4) ; test de version de la mission précédente passé de « = 3 » à « ≥ 3 ».

## Bouton « Ajouter un travail » (terminé)
- Choix de Kevin : zone réservée, à condition de garder le retour en haut au changement d'écran, les tests E2E et l'affichage
  clavier ouvert (sinon : bouton dans la page).
- Écran de la pièce seulement : le bouton a sa propre bande en bas de l'écran, au-dessus du menu (`Page` : propriété `pied`,
  classes `.avec-pied` et `.pied`) ; la page défile au-dessus et ne passe jamais dessous. Apparence du bouton inchangée.
- Vérifié (test temporaire, non gardé) : arrivée sur la pièce et retour d'une fiche en haut de page ; bas du contenu = haut de la
  bande = 707 px, bas de la bande = haut du menu ; écran raccourci à 420 px avec un champ en saisie : le champ reste visible, le
  bouton ouvre la feuille. E2E : 13 réussis (axe sans erreur grave). Les autres écrans gardent leur bouton collant.
- Contrôles : 365 tests, lint (2 avertissements anciens), build.

## Livraison du 03/12/2026
- **PR n° 15** (doublage 1,73 m/m², enduit du plafond, bouton « Ajouter un travail » dans sa bande) : contrôles verts, fusion,
  déploiement, HTTP 200, 365 tests.
- **PR n° 16** (bulle du total) : cause, la zone qui défile de l'écran de la pièce (PR n° 15) rétrécissait la bulle du total, seul
  bloc qui masque son débordement (graduation) : 178 → 46 px, montant caché. Correction : `flex-shrink: 0` dans cette zone ;
  montant des bulles réglé sur leur largeur (1,75 à 2,5 rem), passage à la ligne plutôt que coupure. Test E2E (total long entier à
  360 px, échoue sans la correction). Contrôles verts, fusion, déploiement, HTTP 200, 365 tests. CLAUDE.md : version des calculs 4.

# Mission du 03/12/2026 (2) : Dépenses et Courses réunies

- **Un seul écran d'achats, « Courses »** : l'onglet Dépenses du chantier devient « Courses » ; `#/chantier/…/depenses` redirige
  vers Courses (`Navigate`, `replace`) ; `DepensesPage.tsx` supprimé (son formulaire passe dans `CoursesPage.tsx`). Données
  inchangées (`coches`, `payes`, `depenses`, `stock`), `FORMAT_SAUVEGARDE` inchangé : rien n'est perdu ni converti.
- **Article coché** : le champ « Prix payé » s'affiche aussitôt, avec le prix estimé en indication. Sans prix saisi, la ligne
  compte au prix estimé (ce qui restait à acheter, stock déduit), affichée « ≈ » ; prix saisi : ce montant compte ; décoché : rien
  ne compte. Choix : pas d'ouverture du clavier à chaque coche (on coche souvent plusieurs articles en magasin) ; le prix noté est
  gardé quand on décoche (il revient si on recoche), sans être compté.
- **Autres achats** : bouton « Ajouter un autre achat » (formulaire de l'ancien écran Dépenses : montant, quoi, magasin, date,
  pièce), liste avec suppression ; les dépenses existantes y apparaissent.
- **Écran Courses** : en haut, reste à acheter et dépensé (« ≈ » si des prix estimés sont compris) ; en bas, « Par pièce »
  repliable avec les jauges.
- **Chantier** : sous le total, la jauge « dépensés sur … prévus » (composant `Jauge` tel quel : prévu = total marge comprise ;
  orange au-delà de 100 %, barre plafonnée, elle ne dépasse jamais).
- **Une seule source** : `bilanDepenses` (+ `achatCoche`) ; accueil, chantier, Courses et PDF lisent la même valeur.
  Changement voulu : un article coché sans prix compte désormais au prix estimé (avant : 0 €). Un prix payé d'une ligne disparue
  du devis reste compté, comme avant.
- **Noms de travaux** : retour à la ligne entre deux mots (`overflow-wrap: break-word`, texte d'au moins son mot le plus long) ; si
  le montant ne tient plus à côté, il passe dessous. « Avant d'aller au magasin » : le rappel des tickets mène à Courses.
- `docs/captures/bulle` supprimé du dépôt.
- Tests : `courses-depenses.test.ts` (6 : coché sans prix, stock déduit, coché avec prix, décoché, autre achat, dépassement) ;
  E2E du parcours, étape 7 adaptée (onglet « Courses » au lieu de « Dépenses », bouton « Ajouter un autre achat ») ; l'écran
  `#/chantier/c/depenses` des tests d'affichage et d'axe passe désormais par la redirection. Contrôles : 371 tests, lint, build,
  14 E2E.
- **PR n° 17** (Dépenses et Courses réunies) : contrôles verts, fusion, déploiement, HTTP 200, 371 tests.

# Mission du 03/12/2026 (3) : jauge lisible, outils de pose, mode chantier

## Phase 1 : jauge (terminée)
- L'écart « −X € (−Y %) » devient « Reste X € · Z % du budget utilisé », ou au-delà de 100 % « Dépassement de X € · Z % du
  budget » (Z = dépensé ÷ prévu). Une seule fonction, `texteEcart` (chantier.ts), utilisée par toutes les jauges (chantier,
  Courses « Par pièce ») et par le tableau « Suivi des dépenses » du PDF. 3 tests.

## Phase 2 : outils de pose (terminée)
- `src/data/outils.ts` : une liste courte par fiche (31), outils seulement (les consommables sont dans la liste de courses).
- Choix de Kevin : un guide par famille. **10 guides de fabricants lus en entier** (Firecrawl, 03/12/2026), noms reformulés :
  Knauf « Le guide du bricoleur – Cloisons & plafonds » (plafond, cloison, doublage sur ossature, doublage collé) ; Weber, pose
  du carrelage au sol et au mur ; Weber, outils du ragréage ; Weber, enduit monocouche taloché (façade) ; Quick-Step, outils du
  parquet ; Xella Ytong, guide de pose gros-œuvre (béton cellulaire) ; Dulux Valentine, peindre un mur ; Silvadec, notice des
  lames de terrasse (lambourdes) ; Dirickx, pose du grillage rigide. Seuls les outils nommés par le guide sont repris.
- **Listes indicatives (18 ; 13 fiches sourcées)** : carreaux de plâtre, cloison alvéolaire, isolation des combles, isolation sous chape, chape,
  dalle béton, mortier / béton, mur en parpaings, mur en briques, enduit de lissage, papier peint, toile de verre, saturateur,
  terrasse sur plots, pavés, électricité, plomberie, toiture.
- Fiche : section repliable « Outils de pose » (source et lien, ou « Liste indicative »), sous « Mesures et choix », aussi dans
  « Affiner ». Placée après le formulaire : au-dessus, elle décalait les champs sous le bouton collant (axe target-size sur GitHub).
- Courses : section « Outils » (tout le chantier, sans doublon, sans prix), « J'ai déjà » à cocher (`chantier.outilsPossedes`).
  Fonction pure `outilsChantier` (fusion sans doublon, ordre d'apparition, travaux concernés). Partage de la liste inchangé.
- `FORMAT_SAUVEGARDE` 6 → 7 (`outilsPossedes`, `travail.termine`, facultatifs et vérifiés) ; fichiers 3 à 6 acceptés.
  Tests : `outils.test.ts` (5 : 31 fiches couvertes, sources liées et datées, fusion, chantier vide, sauvegarde) ; 3 tests
  passés de « format = 6 » à « ≥ 6 ».

## Phase 3 : mode chantier (terminée)
- Bouton « Mode chantier » sur chaque travail enregistré (fiche) → `#/chantier/…/travail/…/chantier` (`ModeChantier.tsx`) :
  gros caractères, travail, pièce et chantier, avertissements de fiabilité (hors « calcul courant ») et du calcul, dimensions
  saisies, « À poser » (surfaces et quantités), outils, notes, photos du travail ; aucune saisie de calcul.
- Écran allumé : Wake Lock demandé à l'ouverture et au retour au premier plan, relâché à la sortie ; sans Wake Lock : rien.
- « Travail terminé » coche le travail (`travail.termine`), « Reprendre ce travail » le décoche ; pastille « Terminé » dans la
  liste des travaux de la pièce (choix de Kevin). Devis, Courses et PDF inchangés.
- Sortie en un geste : croix en haut, retour du téléphone ou Échap. Hors ligne : vérifié (service worker, connexion coupée).
- E2E : l'écran du mode chantier est ajouté aux écrans contrôlés (débordement 360/390/430 px, axe). Contrôles : 379 tests,
  lint, build, 14 E2E.
- Non corrigé (hors demande, à faire) : depuis la refonte, l'écouteur des transitions de page (`Transitions.tsx`) navigue sans
  l'état du lien ; « Appliquer à plusieurs pièces » perd donc les réglages de la fiche quand le navigateur gère les View
  Transitions. Correction simple : ne pas intercepter les liens qui portent un état (attribut à ajouter sur ces liens).
- PR n° 18 fusionnée (jauge, outils de pose, mode chantier).

## Mission du 03/12/2026 (4) : retrait des outils de pose, bug « Appliquer à plusieurs pièces »
- Outils de pose retirés (demande de Kevin) : section des fiches, section « Outils » de Courses, section du mode chantier, listes
  (`data/outils.ts`), sources, `outilsChantier`, action `basculerOutil`, champ `outilsPossedes` et leurs tests. `FORMAT_SAUVEGARDE`
  reste 7 ; `normaliserEtat` retire `outilsPossedes` (fichier et navigateur), même abîmé, sans erreur. Nouveau test
  `sauvegarde-formats.test.ts` : fichiers 3 à 7 lisibles, outils cochés ignorés, `termine` gardé.
- Bug corrigé : `Transitions.tsx` interceptait le clic sur « Appliquer à plusieurs pièces » et naviguait sans l'état du lien
  (réglages de la fiche, pièce à exclure). Reproduit sous Chromium (MCP Playwright, site en ligne : `history.state.usr` vide, la
  pièce d'origine cochée). Correction : le lien porte `data-etat`, l'écouteur le laisse au routeur. Test E2E ajouté (parcours.spec.ts) :
  échoue sans l'attribut, passe avec. Contrôles : 378 tests, lint, build, 15 E2E.

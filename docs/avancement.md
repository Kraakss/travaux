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

## Phases restantes
3 Prix (structure) · 4 Expérience · 5 Tests · 6 Documentation

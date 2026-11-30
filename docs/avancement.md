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

## Phases restantes
2 Fiabilité des calculs · 3 Prix (structure) · 4 Expérience · 5 Tests · 6 Documentation

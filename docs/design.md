# Design de l'appli Travaux

Appli de chantier sur téléphone : en plein soleil, avec des gants, peu de temps.

1. **Lisible dehors** : fort contraste (AA minimum), texte de 17 px et plus, pas d'ombres ni de dégradés sur le texte, fond gris clair plutôt que blanc éblouissant.
2. **Gros et proche du pouce** : cibles de 48 px minimum espacées de 8 px, action principale en bas de l'écran, pas de geste caché (glisser, appui long).
3. **Une action principale par écran** : un seul bouton jaune ; le reste en boutons discrets. Tâches clés en deux taps au plus.
4. **Montrer peu, déplier le reste** : « Quoi acheter » d'abord, détails et options repliés ; l'ajout d'un travail dans une feuille basse (Material 3).
5. **Un écran vide guide** : une phrase qui dit quoi faire et un seul bouton, jamais un message d'erreur ; une introduction de 3 écrans, passable.

Système : variables CSS dans `src/styles.css` (thème clair/sombre automatique), police Atkinson Hyperlegible, icônes Lucide au trait.
Sources : [Material, bottom sheets](https://material.io/components/sheets-bottom), [Android, taille des cibles](https://support.google.com/accessibility/android/answer/7101858),
[Apps pour le terrain](https://thisisglance.com/learning-centre/how-should-i-design-apps-for-construction-workers), [Écrans vides](https://smashingmagazine.com/2017/02/user-onboarding-empty-states-mobile-apps), [Avis Obat (Capterra)](https://www.capterra.com/p/275116/Obat/reviews/).

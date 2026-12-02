# Design de l'appli Travaux

Appli de chantier sur téléphone : en plein soleil, avec des gants, peu de temps.

1. **Lisible dehors** : fort contraste (AA minimum), texte de 17 px et plus, pas d'ombres ni de dégradés sur le texte, fond gris clair plutôt que blanc éblouissant.
2. **Gros et proche du pouce** : cibles de 48 px minimum espacées de 8 px, action principale en bas de l'écran, pas de geste caché (glisser, appui long).
3. **Une action principale par écran** : un seul bouton jaune ; le reste en boutons discrets. Tâches clés en deux taps au plus.
4. **Montrer peu, déplier le reste** : « Quoi acheter » d'abord, détails et options repliés ; l'ajout d'un travail dans une feuille basse (Material 3).
5. **Un écran vide guide** : une phrase qui dit quoi faire et un seul bouton, jamais un message d'erreur ; une introduction de 3 écrans, passable.

Système (refonte du 02/12/2026) : jetons CSS en tête de `src/styles.css` (couleurs clair/sombre automatiques, espacements par 4 px, rayons,
ombres légères jamais sur le texte, police, durées) ; fond plâtre chaud, graphite chaud, une seule couleur d'accent (jaune chantier) ;
police variable Atkinson Hyperlegible Next auto-hébergée (hors ligne), chiffres tabulaires pour les montants ; icônes Lucide au trait.
Élément marquant : la bande du total, grands chiffres jaunes sur graphite, bordée d'une graduation de mètre ruban (reprise sur l'icône).
Mouvement : 150 à 250 ms, transform et opacity seulement, coupé si « réduire les animations » ; transition entre pages par View
Transitions (`src/ui/Transitions.tsx`), sinon fondu ; jamais d'opacité animée sur les éléments (contraste AA pendant l'animation).
Changer l'accent : `--accent`, `--accent-appui`, `--sur-accent` ; la police : `--police` et l'import de `src/main.tsx`.
Sources : [Material, bottom sheets](https://material.io/components/sheets-bottom), [Android, taille des cibles](https://support.google.com/accessibility/android/answer/7101858),
[Apps pour le terrain](https://thisisglance.com/learning-centre/how-should-i-design-apps-for-construction-workers), [Écrans vides](https://smashingmagazine.com/2017/02/user-onboarding-empty-states-mobile-apps), [Avis Obat (Capterra)](https://www.capterra.com/p/275116/Obat/reviews/).

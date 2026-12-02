// Sources des ratios utilisés dans les calculs (affichées en lecture seule dans Réglages).
//
// Statut « verifie »     : ratio confirmé par une source technique (DTU, documentation de fabricant…).
// Statut « a_confirmer » : pratique courante de chantier, à confirmer sur la notice du produit choisi.
//
// Les références citées sont des documents de référence du métier ; les valeurs exactes
// peuvent varier d'un fabricant à l'autre : se fier à la notice du produit acheté.

export type StatutFormule = 'verifie' | 'fourchette' | 'a_confirmer'

export interface SourceFormule {
  id: string
  /** Fiche de calcul concernée */
  fiche: string
  /** Ce que mesure le ratio */
  ratio: string
  /** Valeur utilisée dans l'appli */
  valeur: string
  source: string
  statut: StatutFormule
  /** Page de la source (fabricant, norme) */
  lien?: string
  /** Dernière vérification (AAAA-MM-JJ) ; absente = audit du 30/11/2026 */
  date?: string
  /** Cas où le ratio s'applique */
  conditions?: string
  /** Cas où il ne s'applique pas */
  exclusions?: string
}

/** Date de l'audit de toutes les formules */
export const DATE_AUDIT = '2026-11-30'

/** Prochaine vérification : 1 an après pour un ratio vérifié, 6 mois pour une fourchette ou un ratio à confirmer. */
export function prochaineVerification(s: Pick<SourceFormule, 'date' | 'statut'>): string {
  const d = new Date(`${s.date ?? DATE_AUDIT}T12:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() + (s.statut === 'verifie' ? 12 : 6))
  return d.toISOString().slice(0, 10)
}

export const SOURCES_FORMULES: SourceFormule[] = [
  // ----- Placo -----
  {
    id: 'plaques-surface', fiche: 'Plafond placo / Cloison placo', ratio: 'Plaques de plâtre',
    valeur: '1,05 m² de plaque par m² à plaquer (avant marge de perte personnelle)',
    source: 'Documentation des fabricants de plaques (Placo®, Knauf, Siniat) et DTU 25.41', statut: 'verifie',
  },
  {
    id: 'fourrures', fiche: 'Plafond placo', ratio: 'Fourrures F530 (barre de 3 m)',
    valeur: 'surface / entraxe (0,50 ou 0,60 m) / 3', source: 'DTU 25.41 et guides de pose des fabricants d’ossatures', statut: 'verifie',
  },
  {
    id: 'suspentes', fiche: 'Plafond placo', ratio: 'Suspentes',
    valeur: 'Surface ÷ (entraxe des fourrures × 1,20 m), soit 1,67 par m² à 0,50 m et 1,39 à 0,60 m (chevilles : autant). Corrigé le 30/11/2026 (avant : 2 par m²)',
    source: 'Fiches techniques Placo des plafonds sur fourrures Stil® F 530 (« distance entre suspentes : 1,20 m »), placo.fr, consultées le 30/11/2026 ; référence NF DTU 25.41 (fiche fabricant)', statut: 'verifie',
    lien: 'https://www.placo.fr', conditions: 'Plafond sur fourrures F530 en plaques BA13, entraxe 0,50 ou 0,60 m', exclusions: 'Plafonds techniques, coupe-feu ou acoustiques : suivre le procès-verbal du système',
  },
  {
    id: 'eclisses', fiche: 'Plafond placo / Doublage sur ossature', ratio: 'Éclisses de jonction des fourrures',
    valeur: 'Fourrures de 3 m : une éclisse par aboutage (plafond : lignes de fourrures × (longueur ÷ 3 arrondi − 1) ; doublage : colonnes × (hauteur ÷ 3 arrondi − 1)). Ajouté le 30/11/2026',
    source: 'Fiche technique Placo « Éclisse Stil® F 530 » et fiches de pose des plafonds (fourrures aboutées par éclisses, décalées d’une ligne à l’autre), placo.fr, 30/11/2026', statut: 'verifie',
    lien: 'https://www.placo.fr', conditions: 'Fourrures de 3 m aboutées',
  },
  {
    id: 'vis-10', fiche: 'Plafond placo', ratio: 'Vis TTPC 25',
    valeur: '10 par m² de plaque', source: 'Guides de pose des fabricants de plaques', statut: 'verifie',
  },
  {
    id: 'bande-14', fiche: 'Plafond placo', ratio: 'Bande à joint',
    valeur: '1,58 m par m² de plafond. Corrigé le 02/12/2026 (avant : 1,4 m par m² de plaque)',
    source: 'SNIP (Les industries du plâtre), fiche conseil n° 18 « Ouvrages en plaques de plâtre : quantitatifs estimés de produits » (version 2025), lue en entier le 02/12/2026 : plafond sur fourrures, parement simple ou double, entraxe 50 ou 60 cm, bande à joint 1,58 ml/m², plaques de 3 m × 1200 ou 900 mm, bandes sur toute la périphérie, 5 % de chutes compris',
    statut: 'verifie',
    lien: 'https://www.lesindustriesduplatre.org/wp-content/uploads/2025/03/SNIP-FICHE-CONSEIL-18-VERSIONS-2025_V6-13fevrier.pdf', date: '2026-12-02',
    conditions: 'Plafond sur fourrures, plaques BA13, partie courante (calcul SNIP sur un plafond de 8 × 10 m)',
    exclusions: 'Petite pièce : la périphérie pèse plus, il peut falloir un peu plus de bande ; plaques de 2,40 ou 2,50 m : plus de joints en bout',
  },
  {
    id: 'enduit', fiche: 'Plafond placo', ratio: 'Enduit à joint',
    valeur: 'En poudre : 0,35 kg par m² ; en pâte (prêt à l’emploi) : 0,45 kg par m². Corrigé le 03/12/2026 (avant : 0,5 kg par m² pour les deux)',
    source: 'SNIP, fiche conseil n° 18 (version 2025), lue en entier le 03/12/2026 : « 350 g/m² par face pour les enduits en poudre », « 450 g/m² par face pour les enduits prêts à l’emploi » (plaques de 1200 mm) ; un plafond n’a qu’une face',
    statut: 'verifie',
    lien: 'https://www.lesindustriesduplatre.org/wp-content/uploads/2025/03/SNIP-FICHE-CONSEIL-18-VERSIONS-2025_V6-13fevrier.pdf', date: '2026-12-03',
    conditions: 'Plaques de 1200 mm de large, joints avec bande papier',
    exclusions: 'Plaques de 900 mm (SNIP : 425 g/m² en poudre, 600 g/m² en pâte)',
  },
  {
    id: 'bande-cloison', fiche: 'Cloison placo', ratio: 'Bande à joint',
    valeur: '1,735 m par m² de parement (face visible) en 1 plaque par face, 1,665 m en 2 plaques par face (la plaque intérieure n’est pas bandée). Corrigé le 01/12/2026 (avant : 1,4 m par m² de plaque, plaques intérieures comprises)',
    source: 'SNIP (Les industries du plâtre), fiche conseil n° 18 « Ouvrages en plaques de plâtre : quantitatifs estimés de produits » (version 2025), lue en entière le 01/12/2026 : bande à joint 3,47 ml/m² de cloison 72/48 et 3,33 ml/m² de cloison 98/48 (deux faces, 5 % de chutes compris)',
    statut: 'verifie',
    lien: 'https://www.lesindustriesduplatre.org/wp-content/uploads/2025/03/SNIP-FICHE-CONSEIL-18-VERSIONS-2025_V6-13fevrier.pdf', date: '2026-12-01',
    conditions: 'Plaques de 1200 mm posées toute hauteur (cloison de moins de 3 m), partie courante',
    exclusions: 'Joints horizontaux au-delà de 3 m de haut, angles, incorporations de menuiseries (non comptés par la fiche SNIP)',
  },
  {
    id: 'enduit-cloison', fiche: 'Cloison placo', ratio: 'Enduit à joint en poudre',
    valeur: '0,35 kg par m² de parement (face visible). Corrigé le 01/12/2026 (avant : 0,5 kg par m² de plaque, plaques intérieures comprises)',
    source: 'SNIP, fiche conseil n° 18 (version 2025, lue en entière le 01/12/2026) : « 350 g/m² par face pour les enduits en poudre » (plaques de 1200 mm) ; Placo, « Guide enduits et mortiers » (lu en entier le 01/12/2026) : consommation moyenne des enduits à joint en poudre 330 g/m² (collé, chargé, fini). La valeur la plus haute est retenue',
    statut: 'verifie',
    lien: 'https://www.placo.fr/documents/brochure-marketing/guide-enduits-2016-placo.pdf', date: '2026-12-01',
    conditions: 'Enduit en poudre, joints avec bande papier, plaques de 1200 mm',
    exclusions: 'Enduit prêt à l’emploi en pâte (SNIP : 450 g/m² par face), plaques de 900 mm (425 g/m²)',
  },
  {
    id: 'rail-huisserie', fiche: 'Cloison placo', ratio: 'Rail au droit des portes',
    valeur: 'Aucun rail ajouté : le rail bas est interrompu au droit de l’huisserie et un rail est fixé sur sa traverse haute (imposte) ; la longueur retirée au sol se retrouve au-dessus de la porte, le total reste 2 × longueur de cloison (déduction de l’appli)',
    source: 'Règles professionnelles FFB-CAPEB-SNIP « Ouvrages en plaques de plâtre » (Titre 1, § 6.3.4.3 et 6.3.6.1), lues en entier le 01/12/2026 ; règles valables jusqu’au NF DTU 25.41 de 2022',
    statut: 'a_confirmer',
    lien: 'https://www.lesindustriesduplatre.org/wp-content/uploads/2021/09/RP-ouvrages_plaques-de-platreFFB-CAPEB-SNIP.pdf', date: '2026-12-01',
    conditions: 'Portes légères et lourdes posées à l’avancement',
    exclusions: 'Remontée d’équerre du rail bas (15 à 20 cm de plus par côté), portes très lourdes (ossature hors lot cloison)',
  },
  {
    id: 'joints-huisserie', fiche: 'Cloison placo', ratio: 'Plaques autour des portes (note)',
    valeur: 'Calcul inchangé : la surface des ouvertures est retirée. Note affichée : le premier joint toute hauteur doit être à 20 cm au moins de l’huisserie, les plaques sont donc découpées autour de la porte et font plus de chutes',
    source: 'Règles professionnelles FFB-CAPEB-SNIP « Ouvrages en plaques de plâtre » (Titre 1, § 6.3.11.3 : « La distance entre l’huisserie et le premier joint toute hauteur de la cloison doit être au minimum de 20 cm »), lues en entier le 01/12/2026',
    statut: 'verifie',
    lien: 'https://www.lesindustriesduplatre.org/wp-content/uploads/2021/09/RP-ouvrages_plaques-de-platreFFB-CAPEB-SNIP.pdf', date: '2026-12-01',
    exclusions: 'Le nombre de plaques en plus dépend du calepinage : non calculé',
  },
  {
    id: 'hauteurs-cloisons', fiche: 'Cloison placo', ratio: 'Hauteurs limites des cloisons sur ossature M48',
    valeur: 'Simple parement : 2,50 m (entraxe 0,60) ou 2,80 m (0,40) ; doublés 3,05 m ou 3,45 m. Double parement : 3,00 m ou 3,45 m ; doublés 3,75 m ou 4,15 m',
    source: 'DTU 25.41 / tableaux des fabricants (cloisons sur ossature 48 mm)', statut: 'verifie',
    conditions: 'Cloisons sur ossature 48 mm, plaques BA13', exclusions: 'Cloisons acoustiques, coupe-feu ou de grande hauteur : tableaux du fabricant. Selon le système, la hauteur maximale peut être plus basse (Siniat : 3,40 m là où l’appli donne 3,45 m) : note affichée à moins de 10 cm de la limite (02/12/2026)',
  },
  {
    id: 'vis-cloison', fiche: 'Cloison placo', ratio: 'Vis de cloison',
    valeur: '15 par m² de plaque', source: 'Pratique courante de chantier', statut: 'a_confirmer',
  },
  // ----- Carrelage -----
  {
    id: 'colle-carrelage', fiche: 'Carrelage sol', ratio: 'Colle à carrelage selon la surface du carreau',
    valeur: '≤ 500 cm² : 4 kg/m² ; ≤ 1200 cm² : 5 ; ≤ 3600 cm² : 7 ; au-delà : 8 (double encollage conseillé au-dessus de 500 cm²), sur la surface posée et non plus sur la surface avec marge de perte (corrigé le 30/11/2026)',
    source: 'DTU 52.2 et fiches techniques des fabricants de mortiers-colles', statut: 'verifie',
    conditions: 'Pose collée au peigne sur support plan (chape, dalle, ragréage)', exclusions: 'Pose scellée ; grands formats sur support irrégulier : notice du mortier-colle',
  },
  {
    id: 'joint', fiche: 'Carrelage sol', ratio: 'Joint de carrelage',
    valeur: 'S × ((L + l) / (L × l)) × largeur de joint × épaisseur × 1 600 kg/m³ × 1,1', source: 'Formule classique des fabricants de joints (volume du joint × densité)', statut: 'verifie',
  },
  {
    id: 'reserve-carrelage', fiche: 'Carrelage sol / Carrelage mural', ratio: 'Réserve de carreaux (conseil affiché)',
    valeur: 'Conseil : 5 à 10 % de carreaux en réserve, plus s’ils sont chers ou difficiles à retrouver, même lot. Quantités calculées inchangées (la marge de perte de la fiche reste la seule comptée)',
    source: 'Ceramiche Keope, FAQ « Combien de carreaux faut-il commander ? » (page lue en entier le 02/12/2026)', statut: 'verifie',
    lien: 'https://www.keope.com/fr/gres-cerame/questions-frequemment-posees', date: '2026-12-02',
    exclusions: 'Conseil de fabricant, pas une règle de norme ; aucune règle par taille de pièce ni par format',
  },
  {
    id: 'croisillons', fiche: 'Carrelage sol', ratio: 'Croisillons',
    valeur: '1,1 par carreau', source: 'Pratique courante de chantier', statut: 'a_confirmer',
  },
  {
    id: 'primaire', fiche: 'Carrelage sol', ratio: 'Primaire d’accroche',
    valeur: '0,15 L par m² ; ajouté d’office avec l’option ragréage (corrigé le 30/11/2026)', source: 'Fiches techniques des ragréages (Weber, Mapei : primaire avant ragréage) ; dose : pratique courante, voir la notice du primaire', statut: 'a_confirmer',
    lien: 'https://www.fr.weber', exclusions: 'Supports bois ou anciens carrelages : primaire spécifique, voir la notice',
  },
  {
    id: 'plinthes', fiche: 'Carrelage sol', ratio: 'Plinthes',
    valeur: 'pièces de 0,6 m, porte déduite (0,83 m)', source: 'Pratique courante de chantier', statut: 'a_confirmer',
  },
  // ----- Peinture -----
  {
    id: 'rendement-peinture', fiche: 'Peinture', ratio: 'Rendement de la peinture de finition',
    valeur: '10 m² par litre et par couche (modifiable)', source: 'Fiches techniques des fabricants de peinture', statut: 'verifie',
    conditions: 'Mur préparé, peinture acrylique courante', exclusions: 'Façades, sols, peintures techniques',
  },
  {
    id: 'rendement-sous-couche', fiche: 'Peinture', ratio: 'Rendement de la sous-couche',
    valeur: '9 m² par litre (modifiable)', source: 'Fiches techniques des fabricants de sous-couches', statut: 'verifie',
  },
  // ----- Papier peint -----
  {
    id: 'rouleau-pp', fiche: 'Papier peint', ratio: 'Rouleau de papier peint',
    valeur: '10,05 m × 0,53 m (modifiable)', source: 'Format standard des fabricants de papier peint', statut: 'verifie',
  },
  {
    id: 'colle-pp', fiche: 'Papier peint', ratio: 'Colle à papier peint',
    valeur: '1 paquet pour 5 rouleaux (modifiable)', source: 'Pratique courante : à vérifier sur l’emballage', statut: 'a_confirmer',
  },
  // ----- Dalle béton -----
  {
    id: 'dosage-beton', fiche: 'Dalle béton', ratio: 'Dosage du ciment',
    valeur: '350 kg/m³ (ou 300) ; sable 0,40 et gravillons 0,80 m³ par m³', source: 'Fiches des cimentiers et guides de dosage du béton', statut: 'verifie',
  },
  {
    id: 'epaisseur-dalle', fiche: 'Dalle béton', ratio: 'Épaisseur minimale',
    valeur: '12 cm minimum pour un dallage sur terre-plein de maison individuelle', source: 'NF DTU 13.3 partie 1-1-2 (dallages de maisons individuelles, ex-partie 3), décembre 2021 ; vérifié le 30/11/2026', statut: 'verifie',
    lien: 'https://www.boutique.afnor.org/fr-fr/norme/nf-dtu-133-p112/travaux-de-dallages-conception-calcul-et-execution/fa190588/317419', conditions: 'Dallage sur terre-plein d’une maison individuelle', exclusions: 'Dalles portées (vide sanitaire, étage), dallages industriels, garages collectifs, terrasses et abris : autres règles, dimensionnement par un professionnel',
  },
  {
    id: 'treillis', fiche: 'Dalle béton', ratio: 'Treillis soudé ST25C',
    valeur: 'Panneau 6 × 2,4 m, recouvrement 0,32 m : S / ((6 − 0,32) × (2,4 − 0,32)) ≈ S / 11,8', source: 'DTU 13.3 et fiches des fabricants de treillis soudé', statut: 'verifie',
    exclusions: 'Dalle portée ou armatures calculées : plan du bureau d’études',
  },
  {
    id: 'polyane', fiche: 'Dalle béton', ratio: 'Film polyane',
    valeur: 'S × 1,2 (recouvrements), rouleau de 100 m²', source: 'DTU 13.3 (film sous dallage)', statut: 'verifie',
  },
  // ----- Parpaings -----
  {
    id: 'mortier-parpaings', fiche: 'Mur en parpaings', ratio: 'Mortier de montage',
    valeur: '35 kg/m² pour un bloc de 20 cm (55 kg/m² avec joints verticaux garnis), proportionnel à l’épaisseur', source: 'Fiches techniques des fabricants de mortiers de maçonnerie', statut: 'verifie',
    conditions: 'Blocs creux de béton à joints épais (1 cm)', exclusions: 'Blocs à coller (joint mince) ; murs porteurs à dimensionner',
  },
  {
    id: 'linteaux', fiche: 'Mur en parpaings', ratio: 'Linteaux',
    valeur: '1 linteau de 1,2 m par ouverture', source: 'Pratique courante de chantier', statut: 'a_confirmer',
  },
  // ----- Doublages, cloisons légères -----
  {
    id: 'plaques-105', fiche: 'Doublage collé / sur ossature / Cloison alvéolaire', ratio: 'Plaques de plâtre ou panneaux de doublage',
    valeur: '1,05 m² par m² (marge de 5 %)', source: 'Documentation des fabricants (Placo®, Knauf, Siniat)', statut: 'verifie',
  },
  {
    id: 'mortier-adhesif', fiche: 'Doublage collé', ratio: 'Mortier adhésif (plots)',
    valeur: '2,5 kg par m² (fourchette courante : 2 à 3 kg/m²)', source: 'Fiches techniques des mortiers adhésifs pour doublage', statut: 'verifie',
  },
  {
    id: 'doublage-bande', fiche: 'Doublage collé / Cloison alvéolaire / Carreaux de plâtre', ratio: 'Bande à joint et enduit',
    valeur: 'Doublage collé : 1,75 m de bande par m² ; alvéolaire : 1,7 m et 0,66 kg ; carreaux de plâtre : 0,8 m ; enduit 0,5 kg/m² (doublage)', source: 'Guides de pose des fabricants', statut: 'a_confirmer',
  },
  {
    id: 'fourrures-060', fiche: 'Doublage sur ossature', ratio: 'Fourrures F530 tous les 0,60 m',
    valeur: 'colonnes = L / 0,60 arrondi au supérieur + 1 ; appuis intermédiaires tous les 1,35 m', source: 'DTU 25.41 (ouvrages en plaques de plâtre) et guides des fabricants d’ossatures', statut: 'verifie',
  },
  {
    id: 'bande-doublage-ossature', fiche: 'Doublage sur ossature', ratio: 'Bande à joint',
    valeur: '1,73 m par m² de doublage. Corrigé le 03/12/2026 (avant : 1,4 m par m²)',
    source: 'SNIP, fiche conseil n° 18 « Ouvrages en plaques de plâtre : quantitatifs estimés de produits » (version 2025), lue en entier le 03/12/2026 : contre-cloison sur fourrure avec appui intermédiaire, plaques de 1200 mm, parement simple ou double, entraxe 40 ou 60 cm, bande à joint 1,73 ml/m² (contre-cloison de 4 × 2,50 m, 5 % de chutes compris)',
    statut: 'verifie',
    lien: 'https://www.lesindustriesduplatre.org/wp-content/uploads/2025/03/SNIP-FICHE-CONSEIL-18-VERSIONS-2025_V6-13fevrier.pdf', date: '2026-12-03',
    conditions: 'Doublage sur fourrures F530 et appuis intermédiaires, plaques BA13 de 1200 mm toute hauteur, partie courante',
    exclusions: 'Au-delà de 3 m de haut, un joint horizontal en plus (non compté) ; angles et menuiseries (non comptés par la fiche SNIP) ; plaques de 900 mm (SNIP : 1,93 ml/m²)',
  },
  {
    id: 'laine-verre-doublage', fiche: 'Doublage sur ossature', ratio: 'Laine de verre, vis, résistance thermique',
    valeur: 'Rouleau de 3,24 m² ; vis TTPC 25 : 15 par m² ; R de 3,15 / 3,75 / 4,4 pour 100 / 120 / 140 mm', source: 'Fiches techniques des laines de verre (ACERMI) et des fabricants de vis', statut: 'a_confirmer',
  },
  {
    id: 'carreaux-platre-colle', fiche: 'Carreaux de plâtre', ratio: 'Colle et plâtre de blocage',
    valeur: 'kg/m² : 1,4 (5 cm), 1,8 (7 cm), 2,5 (10 cm) ; colle = ×1,5, plâtre de blocage = ×0,5', source: 'Fiches des fabricants de carreaux de plâtre (consommation variable selon la marque)', statut: 'fourchette',
  },
  {
    id: 'carreaux-platre-format', fiche: 'Carreaux de plâtre', ratio: 'Format des carreaux',
    valeur: '66,6 × 50 cm = 0,333 m², soit 3 carreaux au m²', source: 'Fiches des fabricants de carreaux de plâtre', statut: 'a_confirmer',
  },
  {
    id: 'alveolaire-accessoires', fiche: 'Cloison alvéolaire', ratio: 'Semelle, rail, clavettes, vis',
    valeur: 'Semelle et rail : L × 1,05 / 1,85 ; clavettes : (joints × 0,6 m) / 2 ; vis 35 mm : 8 par m² ; vis 70 mm : 1 par m²', source: 'Pratique courante de chantier (cloison alvéolaire)', statut: 'a_confirmer',
  },
  {
    id: 'alveolaire-hauteur', fiche: 'Cloison alvéolaire', ratio: 'Hauteur et acoustique',
    valeur: 'Placopan 50 jusqu’à 2,60 m, Placopan 72 jusqu’à 3,60 m ; isolement de 27 à 29 dB', source: 'Documentation Placo® (Placopan)', statut: 'a_confirmer',
  },
  // ----- Isolation -----
  {
    id: 'laine-roche-soufflee', fiche: 'Isolation des combles', ratio: 'Laine de roche soufflée',
    valeur: '0,846 kg par m² et par unité de R (12,7 kg/m² pour R 15) ; épaisseur soufflée : 45 mm par unité de R', source: 'Fiches des fabricants de laine de roche soufflable (Rockwool, Knauf Insulation)', statut: 'verifie',
  },
  {
    id: 'combles-dtu', fiche: 'Isolation des combles', ratio: 'Mise en œuvre',
    valeur: 'Cadres autour des spots et conduits, trappe isolée, combles ventilés', source: 'DTU 45.11 (isolation thermique des combles)', statut: 'verifie',
  },
  {
    id: 'sous-chape', fiche: 'Isolation sous chape', ratio: 'Conductivité et épaisseur',
    valeur: 'λ PSE 0,038 ; λ polyuréthane 0,025 ; épaisseur = R × λ, arrondie aux 10 mm supérieurs', source: 'Fiches ACERMI des panneaux PSE et polyuréthane', statut: 'a_confirmer',
  },
  // ----- Maçonnerie -----
  {
    id: 'briques', fiche: 'Mur en briques', ratio: 'Briques par m² et mortier de joint mince',
    valeur: '8 / 10,7 / 16 briques par m² (20 / 30 / 36,5 cm) ; mortier horizontal 1,8 / 3,0 / 4,3 kg/m², vertical garni 1,5 / 3,1 / 5,7 kg/m²', source: 'Fiches techniques Wienerberger (briques à joint mince)', statut: 'verifie',
    lien: 'https://www.wienerberger.fr', conditions: 'Briques à joint mince', exclusions: 'Briques à joint épais',
  },
  {
    id: 'beton-cellulaire-blocs', fiche: 'Mur en béton cellulaire', ratio: 'Blocs de 62,5 × 25 cm',
    valeur: '6,4 blocs par m²', source: 'Fiches des fabricants (Ytong, Siporex)', statut: 'verifie',
  },
  {
    id: 'beton-cellulaire-colle', fiche: 'Mur en béton cellulaire', ratio: 'Colle (joint mince)',
    valeur: '4 kg/m² pour 20 cm, proportionnel à l’épaisseur (fourchette des fabricants : 3,5 à 5 kg/m²)', source: 'Fiches techniques des colles pour béton cellulaire', statut: 'fourchette',
  },
  {
    id: 'beton-cellulaire-depart', fiche: 'Mur en béton cellulaire', ratio: 'Mortier du rang de départ',
    valeur: 'L × épaisseur (m) × 28,5 kg', source: 'Pratique courante de chantier', statut: 'a_confirmer',
  },
  {
    id: 'chape-dosage', fiche: 'Chape traditionnelle', ratio: 'Dosage du ciment',
    valeur: '350 kg/m³ ; épaisseur minimale 3 cm (adhérente), 4 cm (désolidarisée), 5 cm (flottante) ; séchage ≈ 1 semaine par cm', source: 'DTU 26.2 (chapes et dalles à base de liants hydrauliques)', statut: 'verifie',
    conditions: 'Chape traditionnelle au mortier de ciment', exclusions: 'Chapes fluides (anhydrite, ciment) : notice du fabricant',
  },
  {
    id: 'chape-sable', fiche: 'Chape traditionnelle', ratio: 'Sable 0/4',
    valeur: '0,8 m³ par m³ de chape (fourchette courante : 0,75 à 1,0)', source: 'Guides de dosage des chapes traditionnelles', statut: 'fourchette',
  },
  {
    id: 'melange-beton', fiche: 'Mortier / béton à la volée', ratio: 'Dosages',
    valeur: 'Béton : 350 kg de ciment, 0,40 m³ de sable, 0,80 m³ de gravillons ; mortier de montage : 350 kg, 0,625 m³ ; scellement : 425 kg, 0,59 m³ (par m³)', source: 'Fiches des cimentiers et guides de dosage', statut: 'verifie',
  },
  {
    id: 'ragreage', fiche: 'Ragréage', ratio: 'Consommation',
    valeur: '1,5 kg par m² et par mm d’épaisseur ; primaire 0,15 L/m² ; minimum 3 mm sous carrelage ou parquet', source: 'Fiches techniques des ragréages autolissants', statut: 'verifie',
    conditions: 'Ragréage autolissant intérieur de 3 à 10 mm', exclusions: 'Ragréage fibré sur plancher bois, extérieur : produit spécifique',
  },
  // ----- Sols et murs -----
  {
    id: 'parquet', fiche: 'Parquet / stratifié / vinyle', ratio: 'Sous-couche, plinthes, joint de dilatation',
    valeur: 'Sous-couche S × 1,05 (rouleau de 10,2 m²) ; plinthes : périmètre − 0,9 m par porte, × 1,05 ; joint de dilatation de 8 mm', source: 'DTU 51.11 (pose flottante de parquets) et notices des fabricants', statut: 'verifie',
  },
  {
    id: 'spec', fiche: 'Carrelage mural', ratio: 'SPEC (étanchéité sous carrelage)',
    valeur: '2 couches de 800 g/m² = 1,6 kg/m², plus 10 % de marge ; seau de 5 kg', source: 'Fiches techniques des systèmes d’étanchéité liquide sous carrelage (SPEC)', statut: 'verifie',
    conditions: 'Douches et murs exposés à l’eau, en intérieur', exclusions: 'Douche à l’italienne de plain-pied : système complet du fabricant (DTU 52.2)',
  },
  {
    id: 'plaques-hydro', fiche: 'Carrelage mural', ratio: 'Plaques hydrofugées et étanchéité de douche',
    valeur: 'Plaques hydrofugées sur au moins 1,80 m ; étanchéité relevée de 10 cm', source: 'DTU 25.41 et DTU 52.2', statut: 'verifie',
  },
  {
    id: 'bande-etancheite', fiche: 'Carrelage mural', ratio: 'Bande d’étanchéité',
    valeur: 'Longueur de la zone d’eau au sol + hauteur × nombre d’angles', source: 'Pratique courante de chantier', statut: 'a_confirmer',
  },
  // ----- Extérieur -----
  {
    id: 'monocouche', fiche: 'Enduit de façade', ratio: 'Enduit monocouche',
    valeur: '1,5 kg par m² et par mm d’épaisseur (fourchette des fabricants : 1,3 à 1,5), plus 10 % de marge', source: 'Fiches techniques des enduits monocouches (Weber, Parexlanko)', statut: 'verifie',
  },
  {
    id: 'facade-fourchette', fiche: 'Enduit de façade', ratio: 'Épaisseur et accessoires',
    valeur: 'Épaisseur courante 15 mm (minimum 10 mm) ; profilé de départ : longueur de façade ; baguettes d’angle : hauteur × angles', source: 'Fiches des enduits monocouches (consommation variable selon le produit)', statut: 'fourchette',
  },
  {
    id: 'lambourdes-entraxes', fiche: 'Terrasse sur lambourdes', ratio: 'Entraxe des lambourdes et espacement des plots',
    valeur: 'Pin 21 mm : 0,40 m et 0,50 m ; bois 27 mm et plus ou exotique : 0,50 m et 0,70 m ; composite : 0,40 m et 0,50 m', source: 'DTU 51.4 (platelages extérieurs en bois)', statut: 'verifie',
  },
  {
    id: 'vis-terrasse', fiche: 'Terrasse sur lambourdes', ratio: 'Vis inox',
    valeur: '2 vis par lame et par lambourde, soit environ 35 vis par m² ; lame + espace de 7 mm', source: 'DTU 51.4 et notices des fabricants de lames', statut: 'verifie',
  },
  {
    id: 'plots-dalles', fiche: 'Terrasse en dalles sur plots', ratio: 'Plots',
    valeur: '(L / a arrondi + 1) × (l / b arrondi + 1) : un plot à chaque angle de dalle', source: 'Pratique courante de chantier', statut: 'a_confirmer',
  },
  {
    id: 'tuiles-liteaux', fiche: 'Toiture en tuiles', ratio: 'Tuiles et liteaux par m²',
    valeur: 'Grand moule 10 tuiles et 2,4 m de liteaux ; mécanique 12 tuiles et 2,7 m ; plate 45 tuiles et 10,5 m', source: 'Fiches des fabricants de tuiles (Terreal, Imerys)', statut: 'verifie',
    exclusions: 'Pente, zone de vent et de neige non prises en compte : notice du modèle de tuile et couvreur',
  },
  {
    id: 'ecran-hpv', fiche: 'Toiture en tuiles', ratio: 'Écran de sous-toiture HPV',
    valeur: 'S × 1,5 / (1,5 − r), avec r = 0,10 de recouvrement si la pente dépasse 30 %, sinon 0,20 ; rouleau de 75 m²', source: 'Notices des fabricants d’écrans HPV (recouvrements selon la pente)', statut: 'verifie',
  },
  {
    id: 'contre-liteaux', fiche: 'Toiture en tuiles', ratio: 'Contre-liteaux, faîtières, closoir',
    valeur: 'Contre-liteaux tous les 0,60 m ; faîtières : 3 par mètre de faîtage ; closoir ventilé : (faîtage + égout) / 5 m', source: 'Pratique courante de couverture', statut: 'a_confirmer',
  },
  {
    id: 'gouttiere', fiche: 'Toiture en tuiles (gouttière)', ratio: 'Accessoires de gouttière',
    valeur: 'Crochets tous les 0,40 m ; jonctions = profilés − 1 ; 2 fonds ; naissances = descentes ; colliers : 1 tous les 2 m de descente + 1 ; 2 coudes par descente', source: 'Pratique courante de couverture et notices des fabricants de gouttières PVC', statut: 'a_confirmer',
  },
  {
    id: 'gouttiere-format', fiche: 'Toiture en tuiles (gouttière)', ratio: 'Format selon la surface de toiture',
    valeur: 'Moins de 35 m² par descente : 16 cm et Ø 50 ; 35 à 80 m² : 25 cm et Ø 80 ; au-delà : 33 cm et Ø 100 ; une descente tous les 12 à 15 m', source: 'Notices des fabricants de gouttières (Nicoll, Girpi)', statut: 'a_confirmer',
  },
  // ----- Réseaux -----
  {
    id: 'prises-nfc15100', fiche: 'Électricité', ratio: 'Prises, circuits, sections',
    valeur: 'Prises par pièce (séjour : 1 par 4 m², 5 mini ; chambre 3 ; cuisine 6 ; salle de bain 1…) ; 8 prises par circuit en 1,5 mm² (16 A), 12 en 2,5 mm² (20 A) ; circuits spécialisés à 20 A ; plaque de cuisson : 32 A, 6 mm²', source: 'NF C 15-100 : révision publiée en août 2024, appliquée par la filière depuis le 1er septembre 2025 ; la version applicable dépend de la date du permis ou de la déclaration de travaux (vérifié le 30/11/2026)', statut: 'verifie',
    lien: 'https://www.boutique.afnor.org/fr-fr/norme/nf-c151001/fa186953/423384', conditions: 'Repères de nombre de prises et de circuits pour un logement', exclusions: 'Pas un dimensionnement : sections, protections, différentiels et liaisons se font par un électricien ; installation contrôlée par le Consuel',
  },
  {
    id: 'cables-distances', fiche: 'Électricité', ratio: 'Longueurs de câble',
    valeur: '6 m par prise, 8 m par point lumineux, 10 m par circuit spécialisé (15 m en 6 mm²), 12 m de câble réseau par prise RJ45 (modifiables)', source: 'Estimations de chantier (dépendent de l’implantation)', statut: 'a_confirmer',
  },
  {
    id: 'evacuation-diametres', fiche: 'Plomberie', ratio: 'Diamètres d’évacuation et pente',
    valeur: 'Lavabo Ø 32 ; WC Ø 100 ; douche, baignoire, évier, lave-linge, lave-vaisselle Ø 40 ; pente de 1 à 3 cm par mètre', source: 'DTU 60.11 (règles de calcul des installations de plomberie sanitaire)', statut: 'verifie',
    conditions: 'Logement individuel, évacuations gravitaires', exclusions: 'Relevage, ventilation des chutes, collectif : plombier',
  },
  {
    id: 'plomberie-raccords', fiche: 'Plomberie', ratio: 'Raccords, coudes, colle',
    valeur: 'Raccords PER : 2 par arrivée ; coudes PVC : 2 par appareil ; colle PVC : 1 pot pour 8 appareils ; 1 robinet d’arrêt par arrivée', source: 'Pratique courante de plomberie', statut: 'a_confirmer',
  },
  // ----- Fiches ajoutées le 30/11/2026 (sources lues le 30/11/2026) -----
  {
    id: 'lissage', fiche: 'Enduit de lissage', ratio: 'Consommation d’enduit de lissage en pâte',
    valeur: '0,25 kg/m² par passe (lissage de 2 mm : « 5 kg = 20 m² environ ») ; seaux de 1,5 / 5 / 7 / 15 kg',
    source: 'Bostik, fiche technique « Enduit de lissage pâte », édition du 07/08/2024', statut: 'fourchette',
    lien: 'https://diy.bostik.com/sites/default/files/2025-09/FT%20Enduit%20de%20lissage%20p%C3%A2te.pdf', date: '2026-11-30',
    conditions: 'Lissage avant peinture de murs et plafonds sains, défauts jusqu’à 2 mm',
    exclusions: 'Rebouchage ou garnissage épais ; autres enduits (de 0,1 à 1,7 kg/m² par mm selon les fiches trouvées par la recherche) : lire la fiche du produit',
  },
  {
    id: 'toile-colle', fiche: 'Toile de verre', ratio: 'Colle pour toile de verre',
    valeur: '0,2 kg/m² (« ± 200 g/m² »), toiles jusqu’à 300 g/m² ; seaux de 1, 5 et 10 kg',
    source: 'Bostik, fiche technique « Colle Fibre de verre » (référence BE-NL-2017/05/29)', statut: 'fourchette',
    lien: 'https://www.bostik.com/files/live/sites/shared_bostik/files/import-belgium/colle-fibre-de-verre-be-fr.pdf', date: '2026-11-30',
    conditions: 'Pose collée sur mur ou plafond préparé', exclusions: 'Toiles pré-encollées : pas de colle à acheter',
  },
  {
    id: 'cloture', fiche: 'Clôture en panneaux rigides', ratio: 'Panneaux, poteaux, colliers, scellement',
    valeur: 'Panneau de 2,02 m (distance entre poteaux) ; poteaux de début, d’angle et de fin plus un entre chaque panneau, soit panneaux + 1 + angles ; colliers par poteau : 2 (1,03 à 1,23 m), 3 (1,53 à 1,73 m), 4 (1,93 m) ; trous d’environ 30 cm de diamètre, 40 cm de profondeur par défaut (lu sur le schéma, selon la hauteur du poteau) ; béton dosé comme un béton courant (350 kg/m³)',
    source: 'Notice d’aide à la pose « Grillage rigide avec poteau rond », clotures-grillages.com (non datée)', statut: 'a_confirmer',
    lien: 'https://clotures-grillages.com/product-documents/239/download', date: '2026-11-30',
    conditions: 'Panneaux rigides sur poteaux ronds scellés dans le sol', exclusions: 'Poteaux à encoches ou à clips, pose sur muret (platines) : notice du modèle',
  },
  {
    id: 'paves', fiche: 'Pavés sur lit de sable', ratio: 'Lit de pose et joints',
    valeur: 'Lit de sable de 3 cm ± 1 cm après mise en place des pavés, d’épaisseur uniforme ; joints de 2 à 4 mm',
    source: 'CERIB, « Carnet de chantier : guide de pose des pavés, dalles et bordures préfabriqués en béton », août 2010 (diffusé par Sika)', statut: 'verifie',
    lien: 'https://fra.sika.com/dam/dms/fr01/r/fr-guide-de-pose-paves-dalles-bordures.pdf', date: '2026-11-30',
    conditions: 'Allées et terrasses en pavés béton posés sur sable', exclusions: 'Fondation, géotextile, bordures et sable de joint non comptés ; voirie circulée : étude',
  },
  {
    id: 'saturateur', fiche: 'Saturateur bois (terrasse)', ratio: 'Rendement du saturateur',
    valeur: 'Environ 14 m²/L par couche, 2 couches',
    source: 'Tollens, fiche technique « Saturateur soin du bois », mise à jour septembre 2023', statut: 'fourchette',
    lien: 'https://www.tollens.com/download/fiche_technique/TGP_SDBSAT/1/Saturateur+soin+du+bois-fiche_technique.pdf', date: '2026-11-30',
    conditions: 'Bois extérieur (terrasse, bardage) propre et sec', exclusions: 'Bois neuf très absorbant : rendement plus faible, voir le pot',
  },
  // ----- Main-d'œuvre indicative (sources lues le 30/11/2026) -----
  {
    id: 'main-oeuvre-taux', fiche: 'Main-d’œuvre (toutes les fiches estimées)', ratio: 'Taux horaire par défaut',
    valeur: '40 € HT de l’heure, à confirmer : peintre 30 à 40 €, plaquiste 35 à 45 €, maçon 35 à 70 € (Obat, mis à jour le 29/06/2026) ; carreleur 30 à 60 €, peintre 25 à 40 €, plaquiste 40 €, « en moyenne 40 à 60 € » (prix-travaux-m2, tarifs 2026). Aucune donnée propre aux Hauts-de-France trouvée',
    source: 'Obat, « Quel est le tarif horaire moyen d’un artisan BTP en 2026 ? » ; prix-travaux-m2.com, « Tarif horaire des artisans en 2026 »', statut: 'a_confirmer',
    lien: 'https://www.obat.fr/blog/tarifs-btp/', date: '2026-11-30',
    exclusions: 'Taux HT, hors fournitures et déplacements ; varie selon la région et l’entreprise : comparer avec des devis',
  },
  {
    id: 'main-oeuvre-heures', fiche: 'Main-d’œuvre', ratio: 'Heures de travail par jour',
    valeur: '7 h (estimé) : durée légale de 35 heures par semaine, répartie sur 5 jours',
    source: 'service-public.fr, « Durée du travail d’un salarié du secteur privé à temps plein », vérifié le 25/09/2025', statut: 'a_confirmer',
    lien: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1911?lang=fr', date: '2026-11-30',
    exclusions: 'Artisan indépendant ou accord collectif : durée différente',
  },
  {
    id: 'main-oeuvre-tva', fiche: 'Main-d’œuvre', ratio: 'TVA de la main-d’œuvre',
    valeur: '10 % par défaut, à confirmer : travaux de rénovation, d’amélioration ou d’entretien d’un logement achevé depuis plus de 2 ans ; 5,5 % pour la rénovation énergétique ; 20 % pour un logement de moins de 2 ans',
    source: 'impots.gouv.fr, « Quel taux de TVA appliquer pour les travaux réalisés dans les logements ? », modifié le 05/03/2026 ; service-public.gouv.fr, fiche F23568, vérifiée le 21/02/2026', statut: 'a_confirmer',
    lien: 'https://www.impots.gouv.fr/professionnel/questions/quel-taux-de-tva-appliquer-pour-les-travaux-realises-dans-les-logements', date: '2026-11-30',
    conditions: 'Logement à usage d’habitation achevé depuis plus de 2 ans au début des travaux',
    exclusions: 'Agrandissement de plus de 10 % de la surface, locaux non habités : 20 %',
  },
  // ----- Temps de main-d'œuvre (heures d'une personne par unité ; sources lues le 30/11/2026) -----
  {
    id: 'mo-polyvert', fiche: 'Dalle béton, parpaings, briques, chape, enduit de façade', ratio: 'Temps unitaires du gros œuvre',
    valeur: 'Estimés (une seule source) : bétonnage d’un dallage 0,17 à 0,25 h/m² ; parpaings 15 et 20 cm 1,00 à 1,50 h/m², et 2 h/m² en réhabilitation (1 m²/h à 2 personnes) ; briques creuses 10 à 20 cm 0,80 à 1,70 h/m² ; chape rapportée 0,50 à 1,70 h/m² ; enduit en deux couches 0,90 à 2,00 h/m²',
    source: 'IUT Robert Schuman, Strasbourg (Polyvert) : « Temps unitaires pour études de prix » et « Cadences de production en réhabilitation » (page non datée, © 2022)', statut: 'fourchette',
    lien: 'https://polyvert.iutrs.unistra.fr/liste-de-temps-unitaires-pour-etudes-de-prix', date: '2026-11-30',
    conditions: 'Valeurs indicatives avec aléas ; valeur basse = grandes surfaces, valeur haute = petites surfaces',
    exclusions: 'Dalle : bétonnage seul (préparation, ferraillage non comptés) ; briques à joint mince : non mesurées par la source',
  },
  {
    id: 'mo-saint-gobain', fiche: 'Carrelage sol et mural, parquet, papier peint, peinture', ratio: 'Durées de pose',
    valeur: 'Estimés (une seule source, jours convertis à 7 h) : carrelage 7 à 8 m²/jour, soit 0,875 à 1 h/m² ; parquet massif 10 m²/jour, contrecollé ou stratifié 30 m²/jour, soit 0,23 à 0,7 h/m² ; papier peint 1 jour par pièce de 15 à 20 m² au sol, soit 0,35 à 0,47 h par m² au sol ; peinture 2 à 3 jours par pièce dont 1 jour de séchage, soit 7 à 14 h par pièce',
    source: 'La Maison Saint-Gobain, « Bien évaluer la durée de votre chantier », mis à jour le 24/04/2025', statut: 'fourchette',
    lien: 'https://www.lamaisonsaintgobain.fr/extensions-maison/conseils/preparation/la-duree-des-travaux', date: '2026-11-30',
    conditions: 'Pose par un professionnel, pièce courante et dégagée', exclusions: 'Préparation lourde, pièce encombrée, nombreuses découpes : plus long',
  },
  {
    id: 'mo-habitatpresto', fiche: 'Plafond placo, terrasse sur lambourdes, terrasse en dalles sur plots', ratio: 'Exemples chiffrés de chantiers',
    valeur: 'Estimés (exemples d’une seule source) : faux plafond BA13 d’environ 35 m² en 3 à 4 jours (28/10/2026), soit 0,6 à 0,8 h/m² ; terrasse d’environ 18 m², 20 à 30 heures de travail (24/06/2026), soit 1,1 à 1,7 h/m² ; dalles sur plots, 40 h pour 40 m² et 50 h pour 50 m² (02/04/2026), soit 1 h/m² : valeur unique (les deux exemples donnent la même valeur), affichée comme telle',
    source: 'Habitatpresto, articles « tarif d’un plaquiste au m² en 2026 », « chantier terrasse bois », « terrasse en dalles sur plots »', statut: 'a_confirmer',
    lien: 'https://www.habitatpresto.com/mag/terrasse-et-amenagements/terrasse-dalle-sur-plots', date: '2026-11-30',
    conditions: 'Exemples de chantiers par des professionnels', exclusions: 'Préparation du sol non toujours comprise',
  },
  {
    id: 'mo-combles', fiche: 'Isolation des combles', ratio: 'Temps de soufflage',
    valeur: 'Sourcé (deux sources concordantes) : 2 à 3 heures pour 100 m², par une équipe de deux (souffleur et machiniste), soit 0,04 à 0,06 h/m² par personne',
    source: 'Quelle Énergie, « Les étapes de l’isolation des combles par soufflage » (non daté) ; izi by EDF, « Durée d’un chantier en isolation », mis à jour le 24/11/2026', statut: 'verifie',
    lien: 'https://www.quelleenergie.fr/economies-energie/isolation-combles/chantier-soufflage', date: '2026-11-30',
    conditions: 'Combles perdus accessibles', exclusions: 'Combles difficiles d’accès : plus long',
  },
  {
    id: 'mo-cloture', fiche: 'Clôture en panneaux rigides', ratio: 'Mètres posés par jour',
    valeur: 'Estimés (deux sources, effectif non précisé pour l’une) : « une journée de travail pour 10 à 20 mètres linéaires » (abctravaux, mis à jour le 20/04/2026) ; 20 m par jour pour 2 compagnons (info.fr, 27/12/2025) ; soit 0,35 à 0,7 h par mètre et par personne',
    source: 'abctravaux.org, « Pose grillage rigide avec soubassement » ; info.fr, « Comment poser un grillage rigide avec soubassement »', statut: 'a_confirmer',
    lien: 'https://info.fr/comment-poser-un-grillage-rigide-avec-soubassement/', date: '2026-11-30',
    conditions: 'Terrain plat et dégagé', exclusions: 'Pente, angles nombreux, pose sur muret : plus long',
  },
  {
    id: 'mo-toiture', fiche: 'Toiture en tuiles', ratio: 'Temps de couverture',
    valeur: 'Estimés (deux sources qui divergent) : 100 m², dépose 1 jour et pose de la couverture 2 jours à 2 personnes (Saint-Gobain, 24/04/2025), soit 0,42 h/m² par personne ; 30 à 40 m² en 4 à 5 jours à 2 (abctravaux, page 2026 non datée), soit 1,4 à 2,33 h/m². Aucune troisième source lue n’a permis de réduire l’écart : la valeur basse vaut pour un grand pan simple (couverture seule), la valeur haute pour une petite surface où l’installation, l’échafaudage et les finitions pèsent davantage. Fourchette gardée telle quelle',
    source: 'La Maison Saint-Gobain, « Bien évaluer la durée de votre chantier » ; abctravaux.org, « Prix d’une toiture au m² : coût et pose 2026 »', statut: 'a_confirmer',
    lien: 'https://abctravaux.org/tarif-couvreur-au-m2-prix-2026-pose-toiture-et-renovation/', date: '2026-11-30',
    conditions: 'Validation professionnelle nécessaire : ordre de grandeur seulement, jamais un chiffrage ; équipes de 2 ramenées à 1 personne', exclusions: 'Charpente, échafaudage, isolation : non compris',
  },
  {
    id: 'mo-electricite', fiche: 'Électricité', ratio: 'Temps de rénovation électrique',
    valeur: 'Estimés (deux sources concordantes, converties à 7 h/jour) : rénovation encastrée 2 à 3 semaines pour 120 m² (Saint-Gobain, 24/04/2025) ; 10 jours minimum pour une maison de 90 m² (izi by EDF, 14/09/2026) ; soit 0,58 à 0,88 h par m² de pièce',
    source: 'La Maison Saint-Gobain ; izi by EDF, « Refaire l’électricité d’une maison : combien de temps ? »', statut: 'a_confirmer',
    lien: 'https://izi-by-edf.fr/blog/duree-travaux-electricite', date: '2026-11-30',
    conditions: 'Validation professionnelle nécessaire : ordre de grandeur seulement, jamais un chiffrage', exclusions: 'Effectif non précisé par les sources ; tableau et mise en service selon l’installation',
  },
  {
    id: 'mo-ragreage', fiche: 'Ragréage', ratio: 'Rendement d’application manuelle',
    valeur: 'Estimé (un fabricant, deux éditions, converti) : « application manuelle : 150 à 200 m²/compagnon servi/jour », soit 2 personnes (applicateur et aide) × 7 h ÷ 150 à 200 m² = 0,07 à 0,093 h/m² par personne',
    source: 'Weber, fiche technique weberniv dur (date de parution 17/08/2021 ; édition du 31/03/2016), diffusée par des négoces', statut: 'fourchette',
    lien: 'https://medias.groupe-samse.fr/Fiche_technique/Fiche_technique_295432.pdf', date: '2026-11-30',
    conditions: 'Ragréage autolissant, application manuelle avec un aide qui gâche', exclusions: 'Préparation et primaire non compris ; application mécanique plus rapide (300 à 450 m²)',
  },
  {
    id: 'mo-plomberie', fiche: 'Plomberie', ratio: 'Temps de pose par appareil',
    valeur: 'Durées lues : WC 1 h 30 à 4 h (trois sources concordantes : WC au sol 2 à 3 h et WC suspendu déjà installé 3 à 4 h, mesdepanneurs mis à jour le 17/02/2026 ; WC suspendu 1 h 30 à 3 h, mesdepanneurs non daté ; remplacement 2 à 4 h, Habitatpresto 19/07/2024), et 1 h selon Batinea (non daté) ; meuble vasque environ 2 h plus 30 min de robinetterie, baignoire environ 3 h (raccordement, tablier, joint silicone), cabine de douche environ 3 h (Batinea, une seule source chacun) ; douche à receveur à encastrer environ 7 h et douche à l’italienne 2 jours (Batinea) : hors fourchette. Évier, lave-linge, lave-vaisselle : aucune durée trouvée. Fourchette retenue pour tous les appareils : 1 à 4 h, statut « déduite » (règle dans « mo-analogies »)',
    source: 'mesdepanneurs.fr, « Changer un WC » et « Pose d’un WC suspendu » ; Habitatpresto, « Prix pose WC » ; Batinea, « Combien de temps faut-il pour refaire une salle de bain »', statut: 'a_confirmer',
    lien: 'https://www.batinea.com/combien-temps-refaire-salle-de-bain', date: '2026-12-01',
    conditions: 'Validation professionnelle nécessaire : ordre de grandeur par appareil, réseaux existants, appareil standard', exclusions: 'Création de réseaux, coffrage de bâti, dépose de l’ancien appareil, douche à l’italienne ou receveur à encastrer',
  },
  {
    id: 'mo-cloison', fiche: 'Cloison placo', ratio: 'Temps de pose d’une cloison complète (2 faces, 1 plaque par face)',
    valeur: 'Estimé (deux sources, chacune convertie, valeurs voisines) : rendements d’un plaquiste par jour, ossature 30 à 50 m², plaques 25 à 40 m², bandes à joints 20 à 30 m² (sixfourslesplages.com, novembre 2026) ; à 7 h par jour et pour 1 m² de cloison (ossature une fois, plaques et bandes sur 2 faces) : 0,96 à 1,49 h/m². Matiso (non daté) : cloison de 10 m² en 8 à 11 h de travail, ossature, plaques et finitions d’une face, et 2 h de plaques plus 2 à 3 h de bandes par face supplémentaire, soit 12 à 16 h pour 2 faces : 1,2 à 1,6 h/m². Fourchette retenue : 1 à 1,6 h/m² de cloison',
    source: 'sixfourslesplages.com, « Prix d’un plaquiste : tarifs moyens et ce qui fait varier la facture » (novembre 2026) ; Matiso, « Combien de temps faut-il pour monter une cloison »', statut: 'fourchette',
    lien: 'https://www.sixfourslesplages.com/prix-dun-plaquiste-tarifs-moyens-et-ce-qui-fait-varier-la-facture', date: '2026-12-01',
    conditions: 'Cloison 2 faces, 1 plaque par face, chantier dégagé', exclusions: 'Une seule face : moins long ; 2 plaques par face, isolant, cloison en angle (+30 % selon Matiso) : plus long ; ce surplus n’est pas calculé',
  },
  {
    id: 'mo-analogies', fiche: 'Doublage sur ossature, cloison alvéolaire, carreaux de plâtre, béton cellulaire, isolant sous chape, toile de verre, pavés, plomberie', ratio: 'Temps déduits par analogie',
    valeur: 'Déduites (aucun rendement lu directement pour ces travaux) : doublage sur ossature = cloison (voir « mo-cloison ») pour une seule face, avec la laine en plus : rendements sixfourslesplages (ossature, plaques et bandes d’une face, 0,55 à 0,86 h/m²) et Matiso (8 à 11 h pour 10 m² d’une face) plus la laine entre les montants (30 min à 1 h pour 10 m², Matiso), soit 0,6 à 1,2 h/m² (fourrures et appuis au lieu de rails et montants) ; cloison alvéolaire = plafond placo, 0,6 à 0,8 h/m² (au mur, pas de suspentes ni de travail en hauteur) ; carreaux de plâtre = briques creuses de 10 cm (Polyvert), 0,8 à 1,5 h/m² (éléments collés de taille voisine) ; béton cellulaire = parpaings pleins de 15 et 20 cm (Polyvert : 1,00 h/m² en grande surface, 1,50 en petite) avec une pose 40 % plus rapide grâce au joint mince (Batirama, 13/04/2010), soit 0,6 à 0,9 h/m² ; isolant sous chape = panneaux posés à plat en combles, « environ 4 heures pour 100 m² » (izi by EDF, 24/11/2026), soit 0,04 h/m², jusqu’à 0,08 si l’équipe est de 2 ; toile de verre = papier peint (Saint-Gobain, 1 jour pour une pièce de 15 à 20 m² au sol) ramené aux m² de mur : pièce carrée de 2,50 m de haut, 39 à 45 m² de murs par jour de 7 h, soit 0,15 à 0,18 h par m² de mur ou de plafond ; pavés sur sable = dalles sur plots (1 h/m², Habitatpresto) plus le réglage du lit de sable comme une chape de grande surface (0,5 h/m², Polyvert), soit 1 à 1,5 h/m² ; plomberie : 1 à 4 h par appareil, fourchette des durées lues pour WC, lavabo, douche et baignoire (voir « mo-plomberie ») appliquée à l’évier (comme un meuble vasque), au lave-linge et au lave-vaisselle (simple raccordement : sans doute moins, la fourchette est un majorant)',
    source: 'Règles de passage de l’appli à partir des fiches voisines (sources de ces fiches)', statut: 'a_confirmer',
    lien: 'https://polyvert.iutrs.unistra.fr/liste-de-temps-unitaires-pour-etudes-de-prix', date: '2026-12-01',
    exclusions: 'Jamais présentées comme sourcées : à remplacer dès qu’une source directe est trouvée',
  },
  {
    id: 'mo-indicatives', fiche: 'Doublage collé, enduit de lissage, saturateur, mortier ou béton à la volée', ratio: 'Ordres de grandeur sans source',
    valeur: 'Indicatives (jugement de métier, aucune source ni analogie suffisante) : doublage collé 0,4 à 0,6 h/m² (comme un doublage sur ossature sans ossature à monter, environ deux tiers du temps) ; enduit de lissage 0,15 à 0,3 h/m² par passe (lissage à la lisseuse, environ 25 à 45 m² par jour et par passe) ; saturateur 0,1 à 0,2 h/m² pour 2 couches (application au rouleau sans découpe, environ 35 à 70 m² par jour) ; mortier ou béton à la volée 3 à 5 h/m³ (environ 10 gâchées de bétonnière par m³, chargement, transport à la brouette et mise en place)',
    source: 'Aucune source : ordre de grandeur justifié, à confirmer', statut: 'a_confirmer',
    lien: 'https://polyvert.iutrs.unistra.fr/cadences-de-production-en-rehabilitation', date: '2026-11-30',
    exclusions: 'Préparation du support, séchage et nettoyage non compris',
  },
  // ----- Général -----
  {
    id: 'pertes', fiche: 'Toutes', ratio: 'Pertes par défaut',
    valeur: 'Placo 10 %, carrelage 10 % (15 % en diagonale), peinture 10 %, maçonnerie 5 %', source: 'Choix personnel (modifiable dans Réglages)', statut: 'a_confirmer',
  },
  {
    id: 'pertes-difficulte', fiche: 'Carrelage, placo, parquet, lames de terrasse', ratio: 'Perte selon la difficulté de pose',
    valeur: 'Simple : 5 points de moins (pièce rectangulaire, peu de coupes) ; normale : marge par défaut ; complexe : 5 points de plus (recoins, poteaux, pièce en L). Ex. carrelage droit 5 / 10 / 15 %, diagonale 10 / 15 / 20 %',
    source: 'Guides de pose (Castorama, Bricomarché : 10 % en pose droite, 15 % en diagonale), calculateur travail-industrie.com (« relevez le pourcentage pour une pièce découpée »), carreleurs sur Forum Construire (5 % en pose droite simple)',
    statut: 'fourchette',
  },
  {
    id: 'rendement-support', fiche: 'Peinture', ratio: 'Rendement selon l’état des murs',
    valeur: 'Lisse : rendement du pot × 1,1 ; normal : rendement du pot ; rugueux ou neuf poreux : × 0,7 (10 m²/L devient 11 ou 7 m²/L)',
    source: 'Fiches techniques de peintures (Castorama : 10 à 12 m²/L « selon la porosité du support » ; Hornbach : plus le support est rugueux ou absorbant, plus la consommation augmente), Habitatpresto (6 à 8 m²/L sur murs poreux)',
    statut: 'fourchette',
  },
  {
    id: 'prix-milieu-gamme', fiche: 'Toutes', ratio: 'Prix par défaut « milieu de gamme »',
    valeur: 'Peinture, carrelage, sol stratifié, prises et interrupteurs, lames de terrasse, isolants, disjoncteurs : médiane de 3 produits de marque comparables ; produits courants (vis, rails, ciment…) : un produit de référence. Le premier prix reste affiché en comparaison. Une combinaison de pots ne mélange pas les gammes',
    source: 'Relevé Brico Dépôt du 30/11/2026 (une page à la fois). Leroy Merlin et Castorama refusent les lecteurs automatiques (pages 403 et 503) : non utilisés, aucun contournement',
    statut: 'fourchette',
  },
  {
    id: 'marge-imprevus', fiche: 'Devis (tous les chantiers)', ratio: 'Marge pour imprévus (choix rapides 10 % et 15 %)',
    valeur: 'Aucune par défaut. Choix rapides 10 % et 15 % du total matériaux, ou un autre pourcentage saisi. Ligne à part du devis : ne change aucune quantité (la perte, elle, est dans les quantités). Pas de choix rapide à 5 % : aucune source lue',
    source: 'La Maison Saint-Gobain, « Rénover sa maison : guide complet » (« une marge de 10 à 15 % pour faire face aux imprévus »), et travaux.com, « 12 conseils pour réussir ses travaux de rénovation » (mis à jour le 21/08/2026 : « 10 à 15 % du budget total pour les imprévus »), lus le 01/12/2026',
    statut: 'fourchette',
    lien: 'https://www.lamaisonsaintgobain.fr/guides-travaux/renovation-maison/renovation-de-maison-qui-contacter', date: '2026-12-01',
    conditions: 'Budget d’un chantier de rénovation : repère de prudence, pas une règle technique',
    exclusions: 'Les guides parlent du budget global (main-d’œuvre comprise) ; dans l’appli la marge s’applique au total matériaux',
  },
]

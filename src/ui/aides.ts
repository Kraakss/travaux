// Aides courtes sous les champs techniques, en français simple.
// Clé « fiche.champ » (prioritaire) ou « champ » seul. Les calculs ne changent pas.
const AIDES: Record<string, string> = {
  entraxe: 'Écart entre deux rails métalliques. Plus serré = plus solide, mais plus de rails à acheter.',
  'cloison-placo.faces': '1 face pour habiller un seul côté, 2 faces pour une cloison entre deux pièces.',
  'cloison-placo.peaux': 'Nombre de plaques superposées sur chaque face. 2 plaques isolent mieux du bruit.',
  'cloison-placo.doubler': 'Deux rails collés l’un à l’autre : nécessaire pour les cloisons très hautes.',
  format: 'Taille d’une plaque de plâtre, écrite sur l’étiquette.',
  enduit: 'Pâte à joint entre les plaques : en poudre (à mélanger, moins chère) ou prête à l’emploi.',
  R: 'Pouvoir isolant écrit sur l’emballage : plus R est grand, mieux ça isole.',
  'isolation-combles.R': 'Pouvoir isolant : plus R est grand, mieux ça isole. R 7 est le minimum conseillé pour des combles.',
  dosage: 'Kilos de ciment par m³ de béton. 350 kg convient à une dalle.',
  mode: 'À malaxer : vous mélangez ciment, sable et gravier. Prêt à l’emploi : livré en camion toupie.',
  terrePlein: 'Dalle posée directement sur la terre : un film plastique la protège de l’humidité.',
  herisson: 'Couche de gros gravier sous la dalle, contre les remontées d’humidité.',
  jointsVerticaux: 'Mortier aussi entre les blocs côte à côte, pas seulement dessous.',
  'chape.type': 'Adhérente : collée au sol existant. Flottante : posée sur un isolant ou un film.',
  surfaceCarton: 'Écrite sur le carton de carrelage.',
  joint: 'Espace entre deux carreaux, en millimètres.',
  'carrelage.epaisseur': 'Épaisseur d’un carreau, écrite sur le carton.',
  'carrelage-mural.epaisseur': 'Épaisseur d’un carreau, écrite sur le carton.',
  pose: 'En diagonale, il y a plus de découpes, donc plus de carreaux perdus.',
  sens: 'En diagonale, il y a plus de chutes.',
  surfacePaquet: 'Écrite sur le paquet de lames.',
  rendement: 'Surface peinte avec 1 litre pour une couche. Écrite sur le pot (souvent 10 m²/L).',
  rendementSousCouche: 'Surface couverte par 1 litre, écrite sur le pot.',
  raccord: 'Décalage du motif d’un lé à l’autre, écrit sur l’étiquette du rouleau. 0 pour un papier uni.',
  section: 'Grosseur des fils électriques des prises. 2,5 mm² est le choix le plus courant.',
  speciaux: 'Gros appareils qui ont chacun leur propre circuit au tableau électrique.',
  pente: 'Inclinaison du toit : 40 % correspond à environ 22°.',
  rampant: 'Longueur du toit mesurée en pente, du haut (faîtage) jusqu’à la gouttière (égout).',
  'carrelage-mural.zoneEau': 'Autour de la douche ou de la baignoire : il faut une protection étanche sous le carrelage.',
  ragreage: 'Enduit liquide qui rend le sol bien plat avant la pose.',
  primaire: 'Produit passé avant la colle pour qu’elle accroche mieux.',
}

export function aideChamp(ficheId: string, champId: string, aideFiche?: string): string | undefined {
  return AIDES[`${ficheId}.${champId}`] ?? AIDES[champId] ?? aideFiche
}

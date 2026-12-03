// Outils de pose par fiche (pas les consommables : ils sont dans la liste de courses).
// Listes sourcées : outils nommés par un guide de pose public du fabricant, lu en entier (lien et date) ; noms reformulés,
// aucun texte copié. Sans guide lu : « liste indicative » (jugement de métier, à vérifier).
// Mêmes noms d'une fiche à l'autre : la liste du chantier les fusionne sans doublon (outilsChantier).

export interface SourceOutils {
  nom: string
  lien: string
  /** AAAA-MM-JJ : date de lecture */
  date: string
}

export interface OutilsFiche {
  outils: string[]
  /** absent : liste indicative */
  source?: SourceOutils
}

const LU = '2026-12-03'
const KNAUF: SourceOutils = { nom: 'Knauf, « Le guide du bricoleur – Cloisons & plafonds »', lien: 'https://knauf.com/api/download-center/v1/assets/d44360ea-2982-4752-b9f6-208462f79db7?download=true', date: LU }
const WEBER_SOL: SourceOutils = { nom: 'Weber, « Comment poser son carrelage au sol ? »', lien: 'https://www.fr.weber/comment-poser-son-carrelage-au-sol', date: LU }
const WEBER_MUR: SourceOutils = { nom: 'Weber, « Comment poser un carrelage au mur ? »', lien: 'https://www.fr.weber/comment-poser-un-carrelage-au-mur', date: LU }
const WEBER_RAGREAGE: SourceOutils = { nom: 'Weber, « Ragréage : quels outils utiliser ? »', lien: 'https://www.fr.weber/foire-aux-questions/preparation-et-finition-des-sols-questionsreponses/ragreage-quels-outils-utiliser-pour-lappliquer-correctement', date: LU }
const WEBER_FACADE: SourceOutils = { nom: 'Weber, « Enduits monocouches en finition talochée éponge »', lien: 'https://www.fr.weber/mettre-en-oeuvre-des-enduits-monocouches-en-finition-talochee-eponge', date: LU }
const QUICK_STEP: SourceOutils = { nom: 'Quick-Step, « De quels outils ai-je besoin pour poser du parquet ? »', lien: 'https://www.quick-step.fr/fr-fr/foire-aux-questions/parquet/preparation-et-pose/tous-les-outils-dont-vous-avez-besoin-pour-poser-un-parquet', date: LU }
const YTONG: SourceOutils = { nom: 'Xella Ytong, « Guide de pose gros-œuvre maçonnerie »', lien: 'https://storefrontapi.commerce.xella.com/occ/v2/fr/catalogs/frContentCatalog/versions/Online/xellamedia/Guide%20de%20pose-GROS%20OEUVRE.pdf', date: LU }
const DULUX: SourceOutils = { nom: 'Dulux Valentine, « Comment peindre un mur ? »', lien: 'https://www.duluxvalentine.com/fr/comment-peindre-un-mur', date: LU }
const SILVADEC: SourceOutils = { nom: 'Silvadec, notice de montage des lames de terrasse (PU7)', lien: 'https://fr.silvadec.com/wp-content/pdf/fr-PU7.pdf', date: LU }
const DIRICKX: SourceOutils = { nom: 'Dirickx, « Comment poser mon grillage rigide ? »', lien: 'https://www.dirickx.fr/comment-poser-mon-grillage-rigide', date: LU }

// ossature métallique et plaques (Knauf : traçage, perçage, coupe des profilés et des plaques, joints)
const PLACO_OSSATURE = ['Mètre', 'Cordeau à tracer', 'Perforateur et mèches', 'Cisaille à profilés', 'Cutter ou scie', 'Truelle', 'Spatule']

export const OUTILS: Record<string, OutilsFiche> = {
  // ----- Sourcées -----
  'plafond-placo': { outils: ['Cordeau à tracer', 'Perforateur et mèches', 'Marteau', 'Pince coupante', 'Cutter ou scie', 'Truelle', 'Spatule'], source: KNAUF },
  'cloison-placo': { outils: PLACO_OSSATURE, source: KNAUF },
  'doublage-ossature': { outils: PLACO_OSSATURE, source: KNAUF },
  'doublage-colle': { outils: ['Règle', 'Marteau de carreleur', 'Niveau à bulle', 'Cutter ou scie', 'Truelle', 'Spatule'], source: KNAUF },
  carrelage: { outils: ['Cordeau à tracer', 'Spatule ou taloche crantée', 'Carrelette ou scie à carrelage'], source: WEBER_SOL },
  'carrelage-mural': { outils: ['Niveau à bulle', 'Spatule ou taloche crantée', 'Batte de carreleur'], source: WEBER_MUR },
  ragreage: { outils: ['Malaxeur électrique', 'Seau mélangeur', 'Seau doseur', 'Lisseuse'], source: WEBER_RAGREAGE },
  'enduit-facade': { outils: ['Règle', 'Lisseuse', 'Taloche éponge', 'Gratton'], source: WEBER_FACADE },
  parquet: {
    outils: ['Mètre', 'Règle', 'Équerre', 'Cordeau à tracer', 'Marteau', 'Scie', 'Bloc de frappe', 'Barre de traction', 'Cales de dilatation', 'Gants, masque et lunettes'],
    source: QUICK_STEP,
  },
  'mur-beton-cellulaire': {
    outils: ['Malaxeur électrique', 'Seau mélangeur', 'Truelle crantée', 'Planche à poncer', 'Rabot à béton cellulaire', 'Maillet en caoutchouc', 'Équerre', 'Règle', 'Niveau à bulle', 'Scie égoïne carbure', 'Cordeau à tracer'],
    source: YTONG,
  },
  peinture: { outils: ['Rouleau et bac à peinture', 'Pinceaux', 'Échelle'], source: DULUX },
  'terrasse-lambourdes': { outils: ['Scie circulaire', 'Visseuse à couple réglable', 'Perceuse et forets', 'Cordeau à tracer', 'Règle'], source: SILVADEC },
  'cloture-rigide': { outils: ['Bêche', 'Pelle', 'Truelle', 'Auge', 'Niveau à bulle', 'Masse', 'Pince coupante'], source: DIRICKX },

  // ----- Listes indicatives (aucun guide de fabricant lu) -----
  'carreaux-platre': { outils: ['Malaxeur électrique', 'Auge', 'Maillet en caoutchouc', 'Niveau à bulle', 'Règle', 'Scie'] },
  'cloison-alveolaire': { outils: ['Mètre', 'Niveau à bulle', 'Cutter ou scie', 'Spatule'] },
  'isolation-combles': { outils: ['Mètre', 'Couteau à isolant', 'Gants, masque et lunettes', 'Échelle'] },
  'isolation-sous-chape': { outils: ['Mètre', 'Couteau à isolant', 'Règle'] },
  chape: { outils: ['Bétonnière', 'Brouette', 'Pelle', 'Règle', 'Niveau à bulle', 'Taloche'] },
  'dalle-beton': { outils: ['Bétonnière', 'Brouette', 'Pelle', 'Règle', 'Niveau à bulle', 'Taloche'] },
  'melange-beton': { outils: ['Bétonnière', 'Brouette', 'Pelle', 'Seau mélangeur'] },
  'mur-parpaings': { outils: ['Bétonnière', 'Truelle', 'Auge', 'Niveau à bulle', 'Règle', 'Cordeau à tracer', 'Maillet en caoutchouc', 'Disqueuse'] },
  'mur-briques': { outils: ['Truelle', 'Auge', 'Niveau à bulle', 'Règle', 'Cordeau à tracer', 'Maillet en caoutchouc', 'Scie'] },
  'enduit-lissage': { outils: ['Malaxeur électrique', 'Seau mélangeur', 'Couteau à enduire', 'Lisseuse', 'Cale à poncer'] },
  'papier-peint': { outils: ['Mètre', 'Fil à plomb', 'Table à encoller', 'Brosse à encoller', 'Spatule à maroufler', 'Cutter ou scie', 'Règle', 'Échelle'] },
  'toile-de-verre': { outils: ['Mètre', 'Rouleau et bac à peinture', 'Spatule à maroufler', 'Cutter ou scie', 'Règle', 'Échelle'] },
  'saturateur-bois': { outils: ['Pinceaux', 'Rouleau et bac à peinture'] },
  'terrasse-dalles': { outils: ['Mètre', 'Niveau à bulle', 'Règle', 'Scie'] },
  'paves-sable': { outils: ['Pelle', 'Brouette', 'Râteau', 'Règle', 'Plaque vibrante', 'Maillet en caoutchouc', 'Disqueuse'] },
  electricite: { outils: ['Tournevis isolés', 'Pince à dénuder', 'Vérificateur d’absence de tension', 'Perceuse et forets'] },
  plomberie: { outils: ['Coupe-tube', 'Clé à molette', 'Pince multiprise', 'Perceuse et forets'] },
  'toiture-tuiles': { outils: ['Échafaudage', 'Harnais antichute', 'Marteau', 'Scie', 'Cordeau à tracer'] },
}

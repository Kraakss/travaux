// Niveau de confiance de chaque fiche, affiché au-dessus de son résultat.
// Classement selon les sources (sources-formules.ts) et l'incertitude du calcul.

export type Niveau = 'courant' | 'estimation' | 'pro'

export const NIVEAUX: Record<Niveau, { titre: string; texte: string }> = {
  courant: {
    titre: 'Calcul courant',
    texte: 'Ratios des fabricants et des DTU. Vérifiez la notice du produit que vous achetez.',
  },
  estimation: {
    titre: 'Estimation à confirmer',
    texte: 'Quantités indicatives : elles dépendent du produit choisi et du chantier.',
  },
  pro: {
    titre: 'Validation professionnelle nécessaire',
    texte: 'Liste de matériel indicative, pas un dimensionnement.',
  },
}

const MACONNERIE = 'Si l’ouvrage porte une charge (mur porteur, dalle d’étage), faites-le valider par un professionnel.'

/** Niveau de chaque fiche ; `precision` : phrase propre à la fiche, en plus du texte du niveau. */
export const FIABILITE: Record<string, { niveau: Niveau; precision?: string }> = {
  'plafond-placo': { niveau: 'courant' },
  'cloison-placo': { niveau: 'courant' },
  'doublage-colle': { niveau: 'courant' },
  'doublage-ossature': { niveau: 'courant' },
  'carreaux-platre': { niveau: 'courant' },
  'cloison-alveolaire': { niveau: 'courant' },
  'isolation-combles': { niveau: 'courant' },
  chape: { niveau: 'courant' },
  ragreage: { niveau: 'courant' },
  parquet: { niveau: 'courant' },
  'melange-beton': { niveau: 'courant' },
  carrelage: { niveau: 'courant' },
  'carrelage-mural': { niveau: 'courant' },
  peinture: { niveau: 'courant' },
  'papier-peint': { niveau: 'courant' },
  'enduit-lissage': { niveau: 'courant', precision: 'Consommation variable selon l’enduit : lisez la fiche du produit acheté.' },
  'toile-de-verre': { niveau: 'estimation', precision: 'Limites : aucune surface de rouleau sourcée (saisissez celle de l’étiquette) ; colle d’après une fiche de 2017.' },
  'saturateur-bois': { niveau: 'courant', precision: 'Rendement variable selon l’essence et l’état du bois.' },
  'paves-sable': { niveau: 'estimation', precision: 'Limites : fondation, géotextile, bordures et sable des joints non comptés ; lit de pose d’après un guide CERIB de 2010.' },
  'cloture-rigide': { niveau: 'estimation', precision: 'Limites : profondeur de trou de 40 cm lue sur un schéma de notice non datée ; suivez la notice du modèle choisi.' },
  'isolation-sous-chape': { niveau: 'estimation', precision: 'Conductivité (λ) à lire sur la fiche ACERMI du panneau acheté.' },
  'dalle-beton': { niveau: 'estimation', precision: MACONNERIE },
  'mur-parpaings': { niveau: 'estimation', precision: MACONNERIE },
  'mur-briques': { niveau: 'estimation', precision: MACONNERIE },
  'mur-beton-cellulaire': { niveau: 'estimation', precision: MACONNERIE },
  'enduit-facade': { niveau: 'estimation', precision: 'Consommation variable selon l’enduit et le support : lisez sa fiche technique.' },
  'terrasse-lambourdes': { niveau: 'estimation', precision: 'Entraxes selon les lames choisies : suivez la notice du fabricant.' },
  'terrasse-dalles': { niveau: 'estimation', precision: 'Nombre de plots selon le format de dalle et la planéité du sol.' },
  'toiture-tuiles': {
    niveau: 'pro',
    precision: 'Pente minimale, zone de vent et de neige, charpente et fixations se vérifient avec un couvreur.',
  },
  electricite: {
    niveau: 'pro',
    precision:
      'Un électricien dimensionne les circuits et les protections selon la NF C 15-100 en vigueur, et l’installation est contrôlée (Consuel). Ne travaillez jamais sous tension.',
  },
  plomberie: {
    niveau: 'pro',
    precision: 'Diamètres, pentes et ventilation des évacuations se vérifient avec un plombier (DTU 60.11).',
  },
}

export const fiabiliteDe = (ficheId: string) => FIABILITE[ficheId] ?? { niveau: 'estimation' as const }

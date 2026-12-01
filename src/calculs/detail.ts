// Détail des calculs d'un travail, pour l'annexe du devis PDF (fonctions pures).
// Rien n'est inventé : mesures saisies, résultats du calculateur, ratios et sources de « Sources des calculs ».
import type { ChampDef, Entrees, Fiche, Pertes } from './commun'
import { OUVERTURES_DEFAUT } from './commun'
import { trouverFiche } from './index'
import type { Piece, Travail } from './chantier'
import { entreesEffectives } from './ajustements'
import { decompte } from './decompte'
import type { Prix } from './devis'
import { fiabiliteDe, NIVEAUX } from './fiabilite'
import { mainOeuvreTravail, TEMPS, type EstimationMO, type ReglagesMainOeuvre } from './mainOeuvre'
import { DATE_AUDIT, SOURCES_FORMULES, type SourceFormule } from '../data/sources-formules'
import { fmtNombre, normaliser } from './format'

export interface DetailTravail {
  id: string
  piece: string
  nom: string
  /** Mesures et choix saisis, dans l'ordre de la fiche */
  mesures: { label: string; valeur: string }[]
  /** Marge de perte appliquée, en % (null : fiche sans perte) */
  perte: number | null
  /** Valeurs calculées (surfaces, volumes…) : les hypothèses du calcul */
  infos: { label: string; valeur: string }[]
  notes: string[]
  avertissements: string[]
  /** Ratios utilisés : la formule en mots, avec la source */
  ratios: SourceFormule[]
  fiabilite: { titre: string; texte: string }
  mo: EstimationMO
  /** Source du temps de main-d'œuvre */
  sourceMO: SourceFormule | null
  /** Estimation enregistrée (absente : travail d'avant le versionnement) */
  calcul: { le: string; versionCalculs: number } | null
}

const ouiNon = (v: unknown) => (v ? 'Oui' : 'Non')

function valeurChamp(c: ChampDef, e: Entrees): string | null {
  const v = e[c.id]
  switch (c.type) {
    case 'titre':
      return null
    case 'nombre':
      return typeof v === 'number' && Number.isFinite(v) ? `${fmtNombre(v, 2)}${c.unite ? ` ${c.unite}` : ''}` : null
    case 'choix':
      return c.options.find((o) => o.valeur === v)?.label ?? null
    case 'oui_non':
      return ouiNon(v)
    case 'multi': {
      const choisis = typeof v === 'string' && v ? v.split(',') : []
      return choisis.length ? choisis.map((x) => c.options.find((o) => o.valeur === x)?.label ?? x).join(', ') : 'Aucun'
    }
    case 'compteurs': {
      const n = c.items.filter((i) => typeof e[i.id] === 'number' && (e[i.id] as number) > 0)
      return n.length ? n.map((i) => `${i.label} : ${e[i.id]}`).join(', ') : 'Aucun'
    }
    case 'carreau': {
      const k = v as { a?: number; b?: number } | null
      return k && k.a && k.b ? `${fmtNombre(k.a, 1)} × ${fmtNombre(k.b, 1)} cm` : null
    }
    case 'ouvertures': {
      const o = { ...OUVERTURES_DEFAUT, ...((v as object | null) ?? {}) }
      const p: string[] = []
      if (o.portes > 0) p.push(`${o.portes} porte${o.portes > 1 ? 's' : ''} de ${fmtNombre(o.surfPorte, 2)} m²`)
      if (o.fenetres > 0) p.push(`${o.fenetres} fenêtre${o.fenetres > 1 ? 's' : ''} de ${fmtNombre(o.surfFenetre, 2)} m²`)
      if (o.persoNb > 0) p.push(`${o.persoNb} autre${o.persoNb > 1 ? 's' : ''} de ${fmtNombre(o.persoSurface, 2)} m²`)
      return p.length ? p.join(', ') : 'Aucune'
    }
  }
}

const DIFFICULTES: Record<string, string> = { simple: 'Simple (perte réduite)', complexe: 'Complexe (perte augmentée)' }
const SUPPORTS: Record<string, string> = { lisse: 'Lisse', rugueux: 'Rugueux ou neuf poreux' }

/** Mesures et choix lisibles ; un champ masqué ou vide n'apparaît pas */
export function mesuresDe(fiche: Fiche, entrees: Entrees): { label: string; valeur: string }[] {
  const e = { ...(fiche.defauts() as Entrees), ...entrees }
  const res: { label: string; valeur: string }[] = []
  for (const c of fiche.champs) {
    if (c.id === 'perte' || (c.visible && !c.visible(e))) continue
    const v = valeurChamp(c, e)
    if (v !== null) res.push({ label: c.label, valeur: v })
  }
  if (typeof e.difficulte === 'string' && DIFFICULTES[e.difficulte]) res.push({ label: 'Difficulté de pose', valeur: DIFFICULTES[e.difficulte] })
  if (fiche.id === 'peinture' && typeof e.support === 'string' && SUPPORTS[e.support]) res.push({ label: 'État des murs', valeur: SUPPORTS[e.support] })
  return res
}

/**
 * Ratios de « Sources des calculs » qui concernent la fiche (champ `fiche` : noms de fiches séparés par « / », « , » ou « et »).
 * Les temps de main-d'œuvre sont à part (`sourceMO`).
 */
export function ratiosDe(fiche: Fiche): SourceFormule[] {
  const nom = normaliser(fiche.nom)
  return SOURCES_FORMULES.filter((s) => {
    if (s.id.startsWith('mo-') || s.id.startsWith('main-oeuvre') || s.id === 'prix-milieu-gamme' || s.id === 'marge-imprevus') return false
    if (s.fiche === 'Toutes') return s.id === 'pertes' && !!fiche.perteDefaut
    return s.fiche
      .split(/\s*(?:\/|,|\bet\b)\s*/)
      .map((x) => normaliser(x.trim()))
      .some((seg) => seg.length > 3 && (nom.startsWith(seg) || seg.startsWith(nom) || nom.includes(seg)))
  })
}

export function detailTravail(t: Travail, piece: Pick<Piece, 'nom'>, pertes: Pertes, prix: Prix, mo: ReglagesMainOeuvre): DetailTravail | null {
  const fiche = trouverFiche(t.categorie)
  if (!fiche) return null
  const entrees = { ...(fiche.defauts() as Entrees), ...t.entrees }
  const res = fiche.calculer(entreesEffectives(fiche, entrees, pertes), pertes)
  const f = fiabiliteDe(fiche.id)
  const def = TEMPS[fiche.id]
  return {
    id: t.id,
    piece: piece.nom,
    nom: fiche.nom,
    mesures: mesuresDe(fiche, t.entrees),
    perte: decompte(fiche, entrees, pertes, prix).marge,
    infos: res.infos.map((i) => ({ label: i.label, valeur: `${fmtNombre(i.valeur, 2)}${i.unite ? ` ${i.unite}` : ''}` })),
    notes: res.notes ?? [],
    avertissements: res.avertissements,
    ratios: ratiosDe(fiche),
    fiabilite: { titre: NIVEAUX[f.niveau].titre, texte: `${NIVEAUX[f.niveau].texte}${f.precision ? ` ${f.precision}` : ''}` },
    mo: mainOeuvreTravail(fiche.id, t.entrees, mo),
    sourceMO: def ? (SOURCES_FORMULES.find((s) => s.id === def.source) ?? null) : null,
    calcul: t.calcul ? { le: t.calcul.le, versionCalculs: t.calcul.versionCalculs } : null,
  }
}

/** Date de vérification d'une source (absente : audit du 30/11/2026) */
export const dateSource = (s: Pick<SourceFormule, 'date'>) => s.date ?? DATE_AUDIT

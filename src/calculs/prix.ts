// Règles de gestion des prix (fonctions pures, testées).
// Règle absolue : un prix modifié par l'utilisateur n'est JAMAIS écrasé automatiquement.

export interface PrixModifie {
  valeur: number
  modifieLe: string
  /** 'utilisateur' = saisi par vous ; 'auto' = venu d'une mise à jour des prix */
  source: 'utilisateur' | 'auto'
  /** Magasin où l'utilisateur a vu ce prix (prix magasin saisi à la main) */
  magasin?: string
}

/** Prix lu par le script mais non appliqué (variation > 25 %, promotion, unité différente) */
export interface SignalementPrix {
  id: string
  produit: string
  url: string
  ancien: number
  nouveau: number
  variation: string
  raison?: string
  date: string
}

/** Page que le script n'a pas pu lire (blocage, prix introuvable, devise) */
export interface EchecPrix {
  id: string
  produit: string
  url: string
  raison: string
  date: string
}

/** Contenu de public/prix.json (les anciens fichiers contiennent aussi echecs et aVerifier) */
export interface PrixEnLigne {
  version: number
  misAJour: string
  prix: Record<string, { prix: number; date: string; statut: string }>
  echecs?: EchecPrix[]
  aVerifier?: SignalementPrix[]
}

/** Contenu de public/prix-diagnostic.json, publié à chaque passage du script */
export interface DiagnosticPrix {
  verifieLe: string
  echecs: EchecPrix[]
  aVerifier: SignalementPrix[]
}

const texte = (x: unknown): x is string => typeof x === 'string'
const nombre = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)

/**
 * Lit un diagnostic reçu du réseau (prix-diagnostic.json, ou un ancien prix.json) en ne gardant que les entrées valides.
 * Les prix saisis par l'utilisateur et les matériaux inconnus sont retirés de la liste « à vérifier ».
 */
export function lireDiagnostic(o: any, prixUtilisateur: Record<string, PrixModifie>, connus: Set<string>): DiagnosticPrix | null {
  if (!o || typeof o !== 'object') return null
  const verifieLe = texte(o.verifieLe) ? o.verifieLe : texte(o.misAJour) ? o.misAJour : null
  if (!verifieLe) return null
  const aVerifier: SignalementPrix[] = (Array.isArray(o.aVerifier) ? o.aVerifier : []).filter(
    (s: any) =>
      s && texte(s.id) && connus.has(s.id) && prixUtilisateur[s.id]?.source !== 'utilisateur' &&
      texte(s.produit) && texte(s.url) && /^https:\/\//.test(s.url) && nombre(s.ancien) && nombre(s.nouveau) && texte(s.variation),
  )
  const echecs: EchecPrix[] = (Array.isArray(o.echecs) ? o.echecs : []).filter(
    (e: any) => e && texte(e.id) && texte(e.produit) && texte(e.url) && texte(e.raison),
  )
  return { verifieLe, echecs, aVerifier }
}

/**
 * Au chargement : si la version des prix par défaut a changé, on supprime les prix « auto »
 * (ils seront remplacés par les nouveaux prix par défaut) ; les prix de l'utilisateur sont gardés.
 */
export function migrerPrix(
  prix: Record<string, PrixModifie>,
  versionStockee: unknown,
  versionActuelle: number,
): Record<string, PrixModifie> {
  if (versionStockee === versionActuelle) return prix
  return Object.fromEntries(Object.entries(prix).filter(([, p]) => p.source === 'utilisateur'))
}

/** Applique les prix reçus aux seuls prix non modifiés par l'utilisateur. */
export function fusionnerPrixEnLigne(
  prix: Record<string, PrixModifie>,
  donnees: PrixEnLigne,
  defauts: Record<string, number>,
): { prix: Record<string, PrixModifie>; changes: number } {
  const res = { ...prix }
  let changes = 0
  for (const [id, p] of Object.entries(donnees.prix)) {
    if (res[id]?.source === 'utilisateur') continue
    if (typeof p.prix !== 'number' || !(p.prix > 0) || !(id in defauts)) continue
    const avant = res[id]?.valeur ?? defauts[id]
    if (p.prix === defauts[id]) delete res[id]
    else res[id] = { valeur: p.prix, modifieLe: p.date, source: 'auto' }
    if (p.prix !== avant) changes++
  }
  return { prix: res, changes }
}

export interface APrix {
  id: string
  nom: string
  statut: 'releve' | 'estime'
  /** Date au mois (« 2026-11 ») quand il n'y a pas de fiche produit */
  date?: string
  sources: { date: string }[]
}

export interface PrixAVerifier<M extends APrix> {
  m: M
  raison: 'estime' | 'ancien'
  /** Date du dernier relevé (AAAA-MM-JJ) */
  date?: string
  usages: number
}

const JOUR = 86_400_000

/**
 * Prix à vérifier : d'abord les prix estimés, puis les relevés de plus de `jours` jours (90 par défaut) ;
 * chacun trié par nombre d'usages (le plus utilisé d'abord). Les prix saisis par vous sont exclus.
 */
export function prixAVerifier<M extends APrix>(
  materiaux: M[],
  prix: Record<string, PrixModifie>,
  usages: Record<string, number>,
  aujourdhui: Date,
  jours = 90,
): PrixAVerifier<M>[] {
  const res: PrixAVerifier<M>[] = []
  for (const m of materiaux) {
    const p = prix[m.id]
    if (p?.source === 'utilisateur') continue
    const n = usages[m.id] ?? 0
    if (!p && m.statut === 'estime') {
      res.push({ m, raison: 'estime', usages: n })
      continue
    }
    const brut = p ? p.modifieLe : (m.sources[0]?.date ?? m.date)
    if (!brut) continue
    const date = (/^\d{4}-\d{2}$/.test(brut) ? `${brut}-01` : brut).slice(0, 10)
    if (aujourdhui.getTime() - new Date(date).getTime() > jours * JOUR) res.push({ m, raison: 'ancien', date, usages: n })
  }
  const rang = (r: PrixAVerifier<M>) => (r.raison === 'estime' ? 0 : 1)
  return res.sort((a, b) => rang(a) - rang(b) || b.usages - a.usages || a.m.nom.localeCompare(b.m.nom, 'fr'))
}

// Mise à jour des prix : lit src/data/prix-sources.json, ouvre chaque fiche produit,
// lit le prix TTC et écrit public/prix.json.
//
// Règles :
//  - si une page est illisible ou bloquée (403, 429, captcha…), on garde l'ancien prix
//    et on note l'échec : on ne contourne JAMAIS un blocage ;
//  - les sources marquées « manuel » dans prix-sources.json sont des liens de référence : jamais lues ;
//  - un prix qui varie de plus de 25 %, en promotion ou dans une autre unité n'est PAS appliqué : il est noté
//    « à vérifier » (liste aVerifier) ; une devise autre que l'euro est un échec ;
//  - prix d'un matériau = MÉDIANE des prix unitaires de ses sources (pas la moyenne) ;
//  - public/prix-diagnostic.json (échecs, à vérifier) n'est réécrit que si son contenu change (dates ignorées) ;
//  - chaque échec est noté produit par produit (journal) avec sa date ;
//  - public/prix-historique.json garde, par matériau, les derniers prix connus (date → prix) ;
//  - option --sources : met aussi à jour les prix de src/data/prix-sources.json
//    (à utiliser à la main après vérification, pas dans l'automatisation).
//
// Utilisation :  node scripts/maj-prix.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const racine = join(dirname(fileURLToPath(import.meta.url)), '..')
const FICHIER_SOURCES = join(racine, 'src', 'data', 'prix-sources.json')
const FICHIER_SORTIE = join(racine, 'public', 'prix.json')
const FICHIER_HISTORIQUE = join(racine, 'public', 'prix-historique.json')
const FICHIER_DIAGNOSTIC = join(racine, 'public', 'prix-diagnostic.json')
const ECRIRE_SOURCES = process.argv.includes('--sources')

const UA = 'TravauxPrixBot/1.0 (+https://github.com/Kraakss/travaux; mise à jour hebdomadaire de prix)'
const PAUSE_MS = 1500
const DELAI_MS = 20000
export const SEUIL_VARIATION = 0.25
export const TAILLE_HISTORIQUE = 12

const pause = (ms) => new Promise((r) => setTimeout(r, ms))
// au centime ; au millième sous 1 € (prix au mm d'isolant, à la pièce en lot…) pour ne pas fausser l'unité
export const arrondi = (x) => (x < 1 ? Math.round(x * 1000) / 1000 : Math.round(x * 100) / 100)
const aujourdhui = () => new Date().toISOString().slice(0, 10)

/** Variation relative entre deux prix unitaires ; au-delà du seuil, le nouveau prix est à vérifier à la main. */
export function variationSuspecte(ancien, nouveau, seuil = SEUIL_VARIATION) {
  if (!(ancien > 0) || !(nouveau > 0)) return false
  return Math.abs(nouveau - ancien) / ancien > seuil
}

/** Contenu d'un diagnostic sans ses dates et heures de lecture (verifieLe, date, lu) */
const sansDates = (d) =>
  d && JSON.stringify({
    ...d,
    verifieLe: undefined,
    echecs: (d.echecs ?? []).map(({ date, lu, ...e }) => e),
    aVerifier: (d.aVerifier ?? []).map(({ date, lu, ...v }) => v),
  })

/** Deux diagnostics identiques à part les dates : le fichier n'est pas réécrit. */
export const memeDiagnostic = (a, b) => !!a && !!b && sansDates(a) === sansDates(b)

/** Ajoute un prix à l'historique d'un matériau s'il change ; garde les `max` derniers. */
export function ajouterHistorique(historique, id, date, prix, max = TAILLE_HISTORIQUE) {
  const liste = historique[id] ?? []
  const dernier = liste[liste.length - 1]
  if (dernier && dernier.prix === prix) return historique
  const suite = [...liste.filter((h) => h.date !== date), { date, prix }].slice(-max)
  return { ...historique, [id]: suite }
}

/** Médiane des prix unitaires des produits comparables (règle de la documentation : jamais la moyenne). */
export function mediane(valeurs) {
  const v = valeurs.filter((x) => Number.isFinite(x)).sort((a, b) => a - b)
  if (v.length === 0) return null
  const m = Math.floor(v.length / 2)
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}

/**
 * Lit l'offre d'une page produit (JSON-LD) : prix, devise, promotion, unité affichée.
 * shortcut: promotion repérée seulement par un prix barré dans le JSON-LD (priceSpecification),
 * à compléter si une enseigne l'affiche autrement.
 */
export function extraireOffre(html) {
  const trouves = []
  const blocs = html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)
  const parcourir = (o) => {
    if (!o || typeof o !== 'object') return
    if (Array.isArray(o)) return o.forEach(parcourir)
    const type = [o['@type']].flat().join(',')
    const offre = o.offers
    // on ne lit que les fiches « Product » (pas les pages de liste, qui contiennent plein de prix)
    if (offre && /Product/i.test(type)) {
      for (const of of Array.isArray(offre) ? offre : [offre]) {
        const v = Number(String(of?.price ?? of?.lowPrice ?? '').replace(',', '.'))
        if (!(Number.isFinite(v) && v > 0)) continue
        const barres = [of?.priceSpecification ?? []].flat().filter((p) => /Strikethrough|ListPrice/i.test(String(p?.priceType ?? '')))
        trouves.push({ prix: v, devise: of?.priceCurrency ?? null, promo: barres.some((p) => Number(p?.price) > v) })
      }
    }
    for (const v of Object.values(o)) parcourir(v)
  }
  for (const b of blocs) {
    try {
      parcourir(JSON.parse(b[1]))
    } catch {
      /* bloc illisible : on passe au suivant */
    }
  }
  // unité de vente affichée à côté du premier prix (« 7€95 TTC/La pièce »)
  const unite = html.match(/TTC\s*\/\s*([^<]{2,20}?)\s*</)?.[1]?.trim() ?? null
  const distincts = [...new Map(trouves.map((t) => [t.prix, t])).values()]
  if (distincts.length === 1) return { ...distincts[0], unite }
  if (distincts.length > 1) return null // plusieurs prix : on ne devine pas
  const meta = html.match(/<meta[^>]+(?:product:price:amount|itemprop=["']price["'])[^>]*content=["']([0-9.,]+)["']/i)
  if (meta) {
    const v = Number(meta[1].replace(',', '.'))
    if (Number.isFinite(v) && v > 0) return { prix: v, devise: null, promo: false, unite }
  }
  return null
}

export const extrairePrix = (html) => extraireOffre(html)?.prix ?? null

/**
 * Contrôles d'une offre lue avant de l'appliquer. Renvoie { echec } (offre refusée), { aVerifier } (lue mais
 * non appliquée) ou {} (appliquée). `s.unite` : unité attendue sur la page (facultative, ex. « La pièce »).
 */
export function controlerOffre(offre, s) {
  if (offre.devise && offre.devise !== 'EUR') return { echec: `devise ${offre.devise} (EUR attendu)` }
  if (offre.promo) return { aVerifier: 'prix en promotion : le prix normal reste la référence' }
  if (s.unite && offre.unite && offre.unite.toLowerCase() !== s.unite.toLowerCase())
    return { aVerifier: `unité « ${offre.unite} » au lieu de « ${s.unite} » : conditionnement changé ?` }
  return {}
}

async function lirePage(url) {
  const ctrl = new AbortController()
  const minuteur = setTimeout(() => ctrl.abort(), DELAI_MS)
  try {
    const rep = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'fr-FR,fr;q=0.9' }, signal: ctrl.signal, redirect: 'follow' })
    if (rep.status === 403 || rep.status === 429 || rep.status === 503) return { erreur: `accès refusé (HTTP ${rep.status})` }
    if (!rep.ok) return { erreur: `HTTP ${rep.status}` }
    const html = await rep.text()
    if (/captcha|datadome|access denied|are you a robot/i.test(html.slice(0, 5000)) && !/application\/ld\+json/.test(html)) {
      return { erreur: 'page de vérification anti-robot (non contournée)' }
    }
    const offre = extraireOffre(html)
    return offre === null ? { erreur: 'prix introuvable dans la page' } : { offre }
  } catch (e) {
    return { erreur: e?.name === 'AbortError' ? 'délai dépassé' : `réseau : ${e?.message ?? e}` }
  } finally {
    clearTimeout(minuteur)
  }
}

async function principal() {
  const sources = JSON.parse(readFileSync(FICHIER_SOURCES, 'utf8'))
  const ancien = existsSync(FICHIER_SORTIE) ? JSON.parse(readFileSync(FICHIER_SORTIE, 'utf8')) : null
  const date = aujourdhui()
  const lu = new Date().toISOString()
  const echecs = []
  const aVerifier = []
  let historique = existsSync(FICHIER_HISTORIQUE) ? JSON.parse(readFileSync(FICHIER_HISTORIQUE, 'utf8')) : {}
  const cachePages = new Map()
  const sortie = {}
  let nbMaj = 0

  for (const [id, m] of Object.entries(sources.materiaux)) {
    // nouvelle version des prix par défaut : les prix lus avec l'ancienne version ne servent plus de base
    const anciensPrix = ancien?.version === sources.version ? ancien?.prix?.[id] : undefined
    const srcs = []
    for (const [i, s] of m.sources.entries()) {
      // dernier prix connu pour cette source : prix.json précédent, sinon prix-sources.json
      const precedent = anciensPrix?.sources?.[i]
      // même page ET même conditionnement (lot) : sinon le prix précédent n'est pas dans la même unité
      const memeSource = precedent?.url === s.url && (precedent.lot ?? 1) === (s.lot ?? 1)
      const base = { ...s, prix: memeSource ? precedent.prix : s.prix, date: memeSource ? precedent.date : s.date }
      // lien de référence seulement (page non lisible par le script, ou enseigne qui refuse les robots) : on garde le prix
      if (s.manuel) {
        srcs.push(base)
        continue
      }
      if (!cachePages.has(s.url)) {
        cachePages.set(s.url, await lirePage(s.url))
        await pause(PAUSE_MS)
      }
      const res = cachePages.get(s.url)
      const lot = s.lot ?? 1
      const controle = res.erreur ? { echec: res.erreur } : controlerOffre(res.offre, s)
      if (controle.echec) {
        echecs.push({ id, produit: s.produit ?? id, url: s.url, raison: controle.echec, date, lu })
        srcs.push(base)
        continue
      }
      const unitaire = res.offre.prix / lot
      const ref = base.prix / lot
      const raison = controle.aVerifier ?? (variationSuspecte(ref, unitaire) ? 'variation de plus de 25 %' : null)
      if (raison) {
        const variation = `${Math.round(((unitaire - ref) / ref) * 100)} %`
        aVerifier.push({ id, produit: s.produit ?? id, url: s.url, ancien: base.prix, nouveau: res.offre.prix, variation, raison, date, lu })
        srcs.push(base)
        continue
      }
      // date et heure de lecture gardées avec le prix
      srcs.push({ ...s, prix: res.offre.prix, date, lu })
      nbMaj++
    }
    const med = mediane(srcs.map((s) => s.prix / (s.lot ?? 1)))
    const prix = med !== null ? arrondi(med) : m.prix
    if (prix > 0) historique = ajouterHistorique(historique, id, date, prix)
    sortie[id] = {
      prix,
      statut: m.statut,
      date: srcs.some((s) => s.date === date) ? date : (anciensPrix?.date ?? sources.dateReleve),
      sources: srcs,
    }
  }

  // prix et diagnostic séparés : le diagnostic est publié à chaque passage, les prix seulement s'ils changent
  writeFileSync(FICHIER_SORTIE, JSON.stringify({ version: sources.version, misAJour: lu, prix: sortie }, null, 2) + '\n')
  // diagnostic réécrit seulement si son contenu change (dates et heures de lecture ignorées) : pas de commit ni de redéploiement inutile
  const diagnostic = { version: sources.version, verifieLe: lu, lus: nbMaj, echecs, aVerifier }
  const ancienDiagnostic = existsSync(FICHIER_DIAGNOSTIC) ? JSON.parse(readFileSync(FICHIER_DIAGNOSTIC, 'utf8')) : null
  if (!memeDiagnostic(ancienDiagnostic, diagnostic)) writeFileSync(FICHIER_DIAGNOSTIC, JSON.stringify(diagnostic, null, 2) + '\n')
  writeFileSync(FICHIER_HISTORIQUE, JSON.stringify(historique, null, 1) + '\n')

  if (ECRIRE_SOURCES) {
    for (const [id, s] of Object.entries(sortie)) {
      sources.materiaux[id].prix = s.prix
      sources.materiaux[id].sources = s.sources
    }
    sources.dateReleve = date
    writeFileSync(FICHIER_SOURCES, JSON.stringify(sources, null, 2) + '\n')
  }

  console.log(`Prix lus avec succès : ${nbMaj} source(s). Échecs : ${echecs.length}. À vérifier : ${aVerifier.length}.`)
  for (const e of echecs) console.log(`  - échec ${e.produit} : ${e.raison} (${e.url})`)
  for (const v of aVerifier) console.log(`  - à vérifier ${v.produit} : ${v.ancien} € → ${v.nouveau} € (${v.variation}, ${v.raison}), non appliqué (${v.url})`)
  if (process.env.GITHUB_ACTIONS && echecs.length > 0) {
    console.log(`::warning::${echecs.length} prix non mis à jour (pages inaccessibles depuis GitHub). Les anciens prix sont conservés.`)
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  principal().catch((e) => {
    console.error('Erreur inattendue :', e)
    process.exit(1)
  })
}

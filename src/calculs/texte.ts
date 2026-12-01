// Textes à partager (devis, liste de courses) : texte brut, lisible dans n'importe quel message.
import type { Devis, LigneDevis } from './devis'
import { avecMarge, resteAAcheter, type Chantier } from './chantier'
import { fmtEuro, fmtNombre } from './format'

export function texteDevis(
  nomChantier: string,
  devis: Devis,
  sousTotaux: { nom: string; total: number }[],
  margePourcent = 0,
): string {
  const l: string[] = [`Devis – ${nomChantier}`, '']
  for (const f of devis.familles) {
    l.push(f.nom.toUpperCase())
    for (const x of f.lignes) {
      l.push(`- ${fmtNombre(x.quantite, 1)} × ${x.nom} (${x.unite}) : ${fmtEuro(x.total)}`)
    }
    l.push(`Sous-total ${f.nom.toLowerCase()} : ${fmtEuro(f.total)}`, '')
  }
  if (margePourcent > 0) {
    const m = avecMarge(devis.total, margePourcent)
    l.push(`TOTAL MATÉRIAUX TTC : ${fmtEuro(devis.total)}`)
    l.push(`Marge pour imprévus (${fmtNombre(margePourcent, 1)} %) : ${fmtEuro(m.marge)}`)
    l.push(`TOTAL AVEC MARGE TTC : ${fmtEuro(m.total)}`)
  } else l.push(`TOTAL TTC : ${fmtEuro(devis.total)}`)
  if (sousTotaux.length > 0) {
    l.push('', 'Estimation par pièce :')
    for (const s of sousTotaux) l.push(`- ${s.nom} : ${fmtEuro(s.total)}`)
  }
  return l.join('\n')
}

/**
 * Liste de courses à partager : seulement ce qui reste à acheter (lignes non cochées, stock déduit).
 * Prix seulement si demandé ; une ligne sans prix le dit.
 */
export function texteCourses(nomChantier: string, lignes: LigneDevis[], c: Pick<Chantier, 'coches' | 'stock'>, avecPrix: boolean): string {
  const coches = new Set(c.coches ?? [])
  const l: string[] = [`Liste de courses – ${nomChantier}`, '']
  let montant = 0
  let sansPrix = 0
  for (const x of lignes) {
    if (coches.has(x.cle)) continue
    const stock = c.stock?.[x.cle] ?? 0
    const reste = resteAAcheter(x.quantite, stock)
    if (reste <= 0) continue
    let ligne = `- ${fmtNombre(reste, 1)} × ${x.nom} (${x.unite})`
    if (stock > 0) ligne += `, besoin ${fmtNombre(x.quantite, 1)} dont ${fmtNombre(Math.min(stock, x.quantite), 1)} déjà en stock`
    if (avecPrix) {
      if (x.prixUnitaire > 0) {
        ligne += ` : ${fmtEuro(reste * x.prixUnitaire)}`
        montant += reste * x.prixUnitaire
      } else {
        ligne += ' : prix à compléter'
        sansPrix++
      }
    }
    l.push(ligne)
  }
  if (l.length === 2) l.push('Tout est acheté ou déjà en stock.')
  else if (avecPrix) {
    l.push('', `Reste à acheter : ${fmtEuro(Math.round(montant * 100) / 100)} TTC${sansPrix > 0 ? ` (${sansPrix} prix à compléter)` : ''}`)
    l.push('Prix indicatifs, à vérifier en magasin.')
  }
  return l.join('\n')
}

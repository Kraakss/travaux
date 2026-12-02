// « Avant d'aller au magasin » : vérifications tirées de l'état du chantier, plus quelques rappels pratiques
// (aucune règle technique). Fonction pure : la liste est recalculée à chaque ouverture ; seules les cases cochées sont gardées.
import type { Chantier } from './chantier'
import type { Devis } from './devis'
import { prixACompleter } from './devis'
import { datePrix, materiauDeLigne } from './decompte'
import type { PrixModifie } from './prix'
import { deriverPiece, DIMENSIONS_VIDES } from './piece'
import { fmtNombre } from './format'

export interface Verification {
  id: string
  titre: string
  detail: string
  /** Écran où agir (chemin de l'appli) */
  lien?: { vers: string; texte: string }
  /** « chantier » : tiré de vos données ; « rappel » : conseil pratique, le même pour tous */
  origine: 'chantier' | 'rappel'
}

const pluriel = (n: number, mot: string, motPluriel = `${mot}s`) => `${n} ${n > 1 ? motPluriel : mot}`

export function verificationsMagasin(c: Chantier, devis: Devis, prix: Record<string, PrixModifie>): Verification[] {
  const lignes = devis.familles.flatMap((f) => f.lignes)
  const v: Verification[] = []
  const courses = `/chantier/${c.id}/courses`

  const manquants = prixACompleter(devis)
  if (manquants > 0)
    v.push({
      id: 'prix-a-completer',
      titre: `Compléter ${pluriel(manquants, 'prix manquant', 'prix manquants')}`,
      detail: 'Sans ces prix, le total est incomplet : notez le prix vu en rayon.',
      lien: { vers: '/prix/verifier', texte: 'Prix à vérifier' },
      origine: 'chantier',
    })

  // prix connus mais ni relevés ni saisis par vous (statut « estimé »)
  const estimes = lignes.filter((l) => l.prixUnitaire > 0 && datePrix(materiauDeLigne(l.cle), prix) === null).length
  if (estimes > 0)
    v.push({
      id: 'prix-estimes',
      titre: `Comparer ${pluriel(estimes, 'prix estimé', 'prix estimés')} avec l’étiquette`,
      detail: 'Ces prix ne viennent pas d’un relevé en magasin : notez le vrai prix pour un devis juste.',
      lien: { vers: '/prix/verifier', texte: 'Prix à vérifier' },
      origine: 'chantier',
    })

  // quantités arrondies au conditionnement prévu (sac, carton, boîte, pot…)
  const arrondies = lignes.filter((l) => l.quantite - l.quantiteExacte > 1e-9)
  if (arrondies.length > 0)
    v.push({
      id: 'conditionnements',
      titre: 'Vérifier les conditionnements en rayon',
      detail: `${pluriel(arrondies.length, 'article arrondi', 'articles arrondis')} au conditionnement prévu par l’appli, par exemple ${arrondies[0].nom} : besoin ${fmtNombre(arrondies[0].quantiteExacte, 1)}, achat ${fmtNombre(arrondies[0].quantite, 1)} (${arrondies[0].unite}). Si le magasin vend un autre format, la quantité à acheter change.`,
      origine: 'chantier',
    })

  const enStock = Object.entries(c.stock ?? {}).filter(([cle, q]) => q > 0 && lignes.some((l) => l.cle === cle)).length
  v.push(
    enStock > 0
      ? {
          id: 'stock',
          titre: `Recompter ${pluriel(enStock, 'article noté', 'articles notés')} en stock`,
          detail: 'Ce stock est déduit des achats : vérifiez qu’il est toujours là et en bon état.',
          lien: { vers: courses, texte: 'Liste de courses' },
          origine: 'chantier',
        }
      : {
          id: 'stock',
          titre: 'Noter ce que vous avez déjà',
          detail: 'Dans la liste de courses, « Déjà en stock ? » : ce que vous possédez est retiré des achats.',
          lien: { vers: courses, texte: 'Liste de courses' },
          origine: 'chantier',
        },
  )

  const sansDims = c.pieces.filter((p) => p.travaux.length > 0 && deriverPiece({ ...DIMENSIONS_VIDES, ...p.dims }).surfaceSol === null)
  v.push(
    sansDims.length > 0
      ? {
          id: 'mesures',
          titre: 'Revérifier les mesures saisies',
          detail: `${sansDims.map((p) => p.nom).join(', ')} : pas de dimensions de pièce, les quantités viennent des mesures saisies dans chaque travail.`,
          lien: { vers: `/chantier/${c.id}/piece/${sansDims[0].id}`, texte: sansDims[0].nom },
          origine: 'chantier',
        }
      : {
          id: 'mesures',
          titre: 'Revérifier les mesures',
          detail: `Longueur, largeur et hauteur de ${pluriel(c.pieces.length, 'pièce')} : toutes les quantités en dépendent.`,
          origine: 'chantier',
        },
  )

  v.push(
    {
      id: 'references',
      titre: 'Vérifier les références',
      detail: 'Même type de produit, mêmes dimensions et même conditionnement que sur la liste.',
      origine: 'rappel',
    },
    {
      id: 'liste',
      titre: 'Emporter la liste',
      detail: 'Partagez-la depuis la liste de courses : elle reste lisible sans l’appli.',
      lien: { vers: courses, texte: 'Liste de courses' },
      origine: 'rappel',
    },
    {
      id: 'transport',
      titre: 'Prévoir le transport',
      detail: 'Articles longs, lourds ou volumineux : vérifiez qu’ils tiennent dans le véhicule, sinon la livraison.',
      origine: 'rappel',
    },
    {
      id: 'tickets',
      titre: 'Garder les tickets de caisse',
      detail: 'Notez ensuite le prix payé dans la liste de courses, ou en « autre achat ».',
      lien: { vers: `/chantier/${c.id}/courses`, texte: 'Courses' },
      origine: 'rappel',
    },
  )
  return v
}

/** Vérifications cochées parmi celles affichées */
export function verifsFaites(liste: Verification[], cochees: string[] | undefined): number {
  const s = new Set(cochees ?? [])
  return liste.filter((x) => s.has(x.id)).length
}

export const texteAvancement = (faites: number, total: number) => `${fmtNombre(faites, 0)} sur ${fmtNombre(total, 0)} vérifiées`

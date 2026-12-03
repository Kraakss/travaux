// État de l'appli, sauvegardé dans le navigateur (localStorage).
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { PERTES_DEFAUT, type Entrees, type Pertes } from './calculs/commun'
import { changerDimensions, copierChantier, copierPiece, type Chantier, type Depense, type Piece, type Travail } from './calculs/chantier'
import { supprimerPhotosDe } from './ui/photosStockage'
import { DIMENSIONS_VIDES, type Dimensions } from './calculs/piece'
import type { Prix } from './calculs/devis'
import { fusionnerPrixEnLigne, type PrixEnLigne, type PrixModifie } from './calculs/prix'
import { chargerEtat, enregistrerEtat, etatVide, CLE_SECOURS, type Etat, type Incident, type MajPrix } from './calculs/donnees'
import { VERSION_PRIX, PRIX_DEFAUT } from './data/materiaux'
import { effacerStockage, lireStockage } from './ui/affichage'
import { instantane, prixDuChantier, recalculer } from './calculs/versions'
import type { ReglagesMainOeuvre } from './calculs/mainOeuvre'

export type { PrixEnLigne, PrixModifie, Etat, MajPrix }

/** État de l'enregistrement dans le navigateur */
export interface EtatStockage {
  /** false : le dernier enregistrement a échoué (stockage plein ou interdit) */
  ok: boolean
  /** Date ISO du dernier enregistrement réussi */
  le: string | null
  /** Problème trouvé au démarrage (données abîmées) */
  incident: Incident
}

// Nouvelle version des prix par défaut : normaliserEtat remplace seulement les prix NON modifiés par l'utilisateur.
const DEMARRAGE = typeof localStorage === 'undefined' ? null : chargerEtat(localStorage, VERSION_PRIX)

// photos rangées à part (IndexedDB) : effacées en arrière-plan avec ce qui les porte
const nettoyerPhotos = (cid: string, pid?: string, tid?: string) => {
  if (typeof indexedDB !== 'undefined') supprimerPhotosDe(cid, pid, tid).catch(() => {})
}

export function nouvelId(): string {
  try {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  } catch {
    /* ignore */
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}

interface Store {
  etat: Etat
  prixMap: Prix
  stockage: EtatStockage
  /** Copie brute des données abîmées (null : aucune) */
  lireSecours: () => string | null
  /** L'utilisateur a récupéré ses données : on efface la copie de secours */
  oublierSecours: () => void
  ajouterChantier: (nom: string) => string
  supprimerChantier: (id: string) => void
  ajouterPiece: (cid: string, nom: string) => string
  supprimerPiece: (cid: string, pid: string) => void
  ajouterTravail: (cid: string, pid: string, categorie: string, entrees: Entrees, liens: string[]) => void
  modifierTravail: (cid: string, pid: string, tid: string, entrees: Entrees, liens: string[]) => void
  /** Prix mis à jour : tous les travaux du chantier prennent les prix actuels */
  recalculerPrix: (cid: string) => void
  /** Prix mis à jour : le devis garde les prix de l'estimation */
  garderPrix: (cid: string) => void
  /** Nouvelles dimensions de la pièce : met à jour les champs liés des travaux */
  modifierDimensions: (cid: string, pid: string, dims: Dimensions) => void
  supprimerTravail: (cid: string, pid: string, tid: string) => void
  ajouterDepense: (cid: string, d: Omit<Depense, 'id'>) => void
  supprimerDepense: (cid: string, id: string) => void
  /** Prix payé d'une ligne cochée de la liste de courses (null = effacer) */
  setPaye: (cid: string, cle: string, montant: number | null) => void
  /** Quantité déjà en stock d'une ligne de la liste de courses (null = effacer) */
  setStock: (cid: string, cle: string, quantite: number | null) => void
  dupliquerChantier: (cid: string) => void
  dupliquerPiece: (cid: string, pid: string) => void
  /** Liste de courses : coche ou décoche une ligne */
  basculerCoche: (cid: string, cle: string) => void
  decocherTout: (cid: string) => void
  basculerOutil: (cid: string, nom: string) => void
  basculerTermine: (cid: string, pid: string, tid: string) => void
  /** Marge pour imprévus du chantier, en % (null ou 0 = aucune) */
  setMarge: (cid: string, pourcent: number | null) => void
  /** « Avant d'aller au magasin » : coche ou décoche une vérification */
  basculerVerif: (cid: string, id: string) => void
  /** Estimation rapide enregistrée : nouveau chantier, une pièce rectangulaire et le travail */
  enregistrerEstimation: (e: { nomChantier: string; nomPiece: string; dims: Dimensions; categorie: string; entrees: Entrees; liens: string[] }) => { cid: string; pid: string; tid: string }
  /** Format de pot imposé pour un groupe (undefined = le moins cher) */
  choisirFormat: (cid: string, groupe: string, pot: string | undefined) => void
  /** Restauration d'une sauvegarde : remplace tout */
  remplacerEtat: (e: Etat) => void
  /** Votre prix magasin (magasin facultatif) : jamais remplacé par une mise à jour */
  setPrix: (id: string, valeur: number, magasin?: string) => void
  resetPrix: () => void
  /** Applique prix.json aux prix non modifiés par l'utilisateur ; renvoie le nombre de prix mis à jour */
  appliquerPrixEnLigne: (donnees: PrixEnLigne) => number
  setPertes: (p: Pertes) => void
  /** Réglages de main-d'œuvre indicative */
  setMainOeuvre: (r: ReglagesMainOeuvre) => void
  resetPertes: () => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState<Etat>(() => DEMARRAGE?.etat ?? etatVide(VERSION_PRIX))
  const [stockage, setStockage] = useState<EtatStockage>(() => ({
    ok: true,
    le: null,
    // l'incident reste signalé tant que la copie de secours existe
    incident: DEMARRAGE?.incident ?? (lireStockage(CLE_SECOURS) ? 'copie' : null),
  }))

  // Demande au navigateur de ne pas effacer les données quand le téléphone manque de place
  useEffect(() => {
    navigator.storage?.persist?.().catch(() => {})
  }, [])

  useEffect(() => {
    const ok = enregistrerEtat(localStorage, etat)
    setStockage((s) => ({ ...s, ok, le: ok ? new Date().toISOString() : s.le }))
  }, [etat])

  const majChantier = useCallback((cid: string, f: (c: Chantier) => Chantier) => {
    setEtat((e) => ({ ...e, chantiers: e.chantiers.map((c) => (c.id === cid ? f(c) : c)) }))
  }, [])

  const majPiece = useCallback(
    (cid: string, pid: string, f: (p: Piece) => Piece) =>
      majChantier(cid, (c) => ({ ...c, pieces: c.pieces.map((p) => (p.id === pid ? f(p) : p)) })),
    [majChantier],
  )

  const store = useMemo<Store>(() => {
    const prixMap: Prix = Object.fromEntries(Object.entries(etat.prix).map(([k, v]) => [k, v.valeur]))
    // estimation enregistrée avec le travail : prix du chantier (gardés ou actuels), versions, date
    const estimer = (cid: string, categorie: string, entrees: Entrees) =>
      instantane({ categorie, entrees }, etat.pertes, prixDuChantier(etat.chantiers.find((c) => c.id === cid), prixMap), VERSION_PRIX, new Date().toISOString())
    return {
      etat,
      prixMap,
      stockage,
      lireSecours: () => lireStockage(CLE_SECOURS),
      oublierSecours: () => {
        effacerStockage(CLE_SECOURS)
        setStockage((s) => ({ ...s, incident: null }))
      },
      ajouterChantier: (nom) => {
        const id = nouvelId()
        const c: Chantier = { id, nom: nom.trim() || 'Chantier sans nom', creeLe: new Date().toISOString(), pieces: [] }
        setEtat((e) => ({ ...e, chantiers: [c, ...e.chantiers] }))
        return id
      },
      supprimerChantier: (id) => {
        setEtat((e) => ({ ...e, chantiers: e.chantiers.filter((c) => c.id !== id) }))
        nettoyerPhotos(id)
      },
      ajouterPiece: (cid, nom) => {
        const id = nouvelId()
        majChantier(cid, (c) => ({ ...c, pieces: [...c.pieces, { id, nom: nom.trim() || 'Pièce sans nom', travaux: [], dims: { ...DIMENSIONS_VIDES } }] }))
        return id
      },
      supprimerPiece: (cid, pid) => {
        majChantier(cid, (c) => ({ ...c, pieces: c.pieces.filter((p) => p.id !== pid) }))
        nettoyerPhotos(cid, pid)
      },
      ajouterTravail: (cid, pid, categorie, entrees, liens) => {
        const calcul = estimer(cid, categorie, entrees)
        majPiece(cid, pid, (p) => ({ ...p, travaux: [...p.travaux, { id: nouvelId(), categorie, entrees, liens, calcul } as Travail] }))
      },
      modifierTravail: (cid, pid, tid, entrees, liens) =>
        majPiece(cid, pid, (p) => ({
          ...p,
          travaux: p.travaux.map((t) => (t.id === tid ? { ...t, entrees, liens, calcul: estimer(cid, t.categorie, entrees) } : t)),
        })),
      recalculerPrix: (cid) =>
        majChantier(cid, (c) => recalculer(c, etat.pertes, prixMap, VERSION_PRIX, new Date().toISOString())),
      garderPrix: (cid) => majChantier(cid, (c) => ({ ...c, garderPrix: true })),
      modifierDimensions: (cid, pid, dims) => majPiece(cid, pid, (p) => changerDimensions(p, dims)),
      supprimerTravail: (cid, pid, tid) => {
        majPiece(cid, pid, (p) => ({ ...p, travaux: p.travaux.filter((t) => t.id !== tid) }))
        nettoyerPhotos(cid, pid, tid)
      },
      ajouterDepense: (cid, d) => majChantier(cid, (c) => ({ ...c, depenses: [{ ...d, id: nouvelId() }, ...(c.depenses ?? [])] })),
      supprimerDepense: (cid, id) => majChantier(cid, (c) => ({ ...c, depenses: (c.depenses ?? []).filter((d) => d.id !== id) })),
      setPaye: (cid, cle, montant) =>
        majChantier(cid, (c) => {
          const payes = { ...c.payes }
          if (montant === null) delete payes[cle]
          else payes[cle] = montant
          return { ...c, payes }
        }),
      setStock: (cid, cle, quantite) =>
        majChantier(cid, (c) => {
          const stock = { ...c.stock }
          if (quantite === null || !(quantite > 0)) delete stock[cle]
          else stock[cle] = quantite
          return { ...c, stock }
        }),
      dupliquerChantier: (cid) =>
        setEtat((e) => {
          const i = e.chantiers.findIndex((c) => c.id === cid)
          if (i < 0) return e
          const chantiers = [...e.chantiers]
          chantiers.splice(i + 1, 0, copierChantier(e.chantiers[i], nouvelId))
          return { ...e, chantiers }
        }),
      dupliquerPiece: (cid, pid) =>
        majChantier(cid, (c) => {
          const i = c.pieces.findIndex((p) => p.id === pid)
          if (i < 0) return c
          const pieces = [...c.pieces]
          pieces.splice(i + 1, 0, copierPiece(c.pieces[i], nouvelId))
          return { ...c, pieces }
        }),
      basculerCoche: (cid, cle) =>
        majChantier(cid, (c) => {
          const coches = c.coches ?? []
          return { ...c, coches: coches.includes(cle) ? coches.filter((x) => x !== cle) : [...coches, cle] }
        }),
      decocherTout: (cid) => majChantier(cid, (c) => ({ ...c, coches: [] })),
      basculerOutil: (cid, nom) =>
        majChantier(cid, (c) => {
          const possedes = c.outilsPossedes ?? []
          return { ...c, outilsPossedes: possedes.includes(nom) ? possedes.filter((x) => x !== nom) : [...possedes, nom] }
        }),
      basculerTermine: (cid, pid, tid) =>
        majPiece(cid, pid, (p) => ({ ...p, travaux: p.travaux.map((t) => (t.id === tid ? { ...t, termine: !t.termine } : t)) })),
      setMarge: (cid, pourcent) =>
        majChantier(cid, (c) => {
          const { margeImprevus: _ancienne, ...reste } = c
          return pourcent !== null && Number.isFinite(pourcent) && pourcent > 0 ? { ...reste, margeImprevus: Math.min(pourcent, 100) } : reste
        }),
      basculerVerif: (cid, id) =>
        majChantier(cid, (c) => {
          const v = c.verifsMagasin ?? []
          return { ...c, verifsMagasin: v.includes(id) ? v.filter((x) => x !== id) : [...v, id] }
        }),
      enregistrerEstimation: ({ nomChantier, nomPiece, dims, categorie, entrees, liens }) => {
        const ids = { cid: nouvelId(), pid: nouvelId(), tid: nouvelId() }
        const travail: Travail = { id: ids.tid, categorie, entrees, liens, calcul: estimer('', categorie, entrees) }
        const c: Chantier = {
          id: ids.cid,
          nom: nomChantier,
          creeLe: new Date().toISOString(),
          pieces: [{ id: ids.pid, nom: nomPiece, dims: { ...DIMENSIONS_VIDES, ...dims }, travaux: [travail] }],
        }
        setEtat((e) => ({ ...e, chantiers: [c, ...e.chantiers] }))
        return ids
      },
      choisirFormat: (cid, groupe, pot) =>
        majChantier(cid, (c) => {
          const formats = { ...c.formats }
          if (pot) formats[groupe] = pot
          else delete formats[groupe]
          return { ...c, formats }
        }),
      remplacerEtat: (nouvel) => setEtat(nouvel),
      setPrix: (id, valeur, magasin) =>
        setEtat((e) => ({
          ...e,
          prix: { ...e.prix, [id]: { valeur, modifieLe: new Date().toISOString(), source: 'utilisateur', ...(magasin ? { magasin } : {}) } },
        })),
      resetPrix: () => setEtat((e) => ({ ...e, prix: {}, majPrix: { misAJour: null, verifieLe: null } })),
      appliquerPrixEnLigne: (donnees) => {
        const { prix, changes } = fusionnerPrixEnLigne(etat.prix, donnees, PRIX_DEFAUT)
        setEtat((e) => ({ ...e, prix, majPrix: { misAJour: donnees.misAJour, verifieLe: new Date().toISOString() } }))
        return changes
      },
      setPertes: (pertes) => setEtat((e) => ({ ...e, pertes })),
      setMainOeuvre: (mainOeuvre) => setEtat((e) => ({ ...e, mainOeuvre })),
      resetPertes: () => setEtat((e) => ({ ...e, pertes: { ...PERTES_DEFAUT } })),
    }
  }, [etat, stockage, majChantier, majPiece])

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider manquant')
  return s
}

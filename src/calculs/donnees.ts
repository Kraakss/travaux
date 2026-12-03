// État de l'appli : lecture, sauvegarde dans un fichier et restauration (fonctions pures, testées).
import { PERTES_DEFAUT, type Pertes } from './commun'
import type { Chantier } from './chantier'
import { migrerPrix, type PrixModifie } from './prix'
import { lirePhotosSauvegarde, type PhotoSauvegardee } from './photos'
import { lireReglagesMainOeuvre, type ReglagesMainOeuvre } from './mainOeuvre'

/**
 * Version du format des fichiers de sauvegarde. 1 = sans dimensions de pièce : toujours accepté,
 * car `piece.dims` et `travail.liens` absents veulent dire « pièce sans dimensions, travail non lié ».
 */
export const FORMAT_SAUVEGARDE = 7 // 2 : dimensions de pièce ; 3 : dépenses (photos à part, facultatives) ; 4 : estimation datée des travaux, stock de la liste de courses, magasin des prix saisis ; 5 : réglages de main-d'œuvre ; 6 : temps en heures par unité et niveau de l'exécutant (cadences du format 5 converties) ; 7 : travail terminé (champ facultatif) ; ses « outils possédés » (section retirée) sont ignorés à la lecture

export interface MajPrix {
  /** Date du fichier de prix reçu (prix.json) */
  misAJour: string | null
  /** Dernière fois où la mise à jour a été lancée avec succès */
  verifieLe: string | null
}

export interface Etat {
  chantiers: Chantier[]
  prix: Record<string, PrixModifie>
  pertes: Pertes
  /** Version des prix par défaut connue au dernier chargement */
  versionPrix: number
  majPrix: MajPrix
  /** Main-d'œuvre indicative : taux horaire, heures par jour, cadences modifiées (absent dans les fichiers d'avant : valeurs par défaut) */
  mainOeuvre: ReglagesMainOeuvre
}

export function etatVide(versionPrix: number): Etat {
  return { chantiers: [], prix: {}, pertes: { ...PERTES_DEFAUT }, versionPrix, majPrix: { misAJour: null, verifieLe: null }, mainOeuvre: lireReglagesMainOeuvre(undefined) }
}

// section « Outils » retirée : les outils cochés (format 7) sont ignorés, valides ou non
function sansOutils(c: any) {
  if (!estObjet(c) || !('outilsPossedes' in c)) return c
  const copie = { ...c }
  delete copie.outilsPossedes
  return copie
}

/** Remet en forme un état lu (navigateur ou fichier) ; les prix « auto » d'une ancienne version sont retirés. */
export function normaliserEtat(o: any, versionPrix: number): Etat {
  // Les prix enregistrés avant l'ajout du marqueur « source » ont tous été saisis par l'utilisateur.
  let prix: Record<string, PrixModifie> = {}
  if (o.prix && typeof o.prix === 'object') {
    for (const [id, p] of Object.entries(o.prix as Record<string, Partial<PrixModifie>>)) {
      if (typeof p?.valeur === 'number') {
        prix[id] = {
          valeur: p.valeur,
          modifieLe: p.modifieLe ?? new Date().toISOString(),
          source: p.source === 'auto' ? 'auto' : 'utilisateur',
          ...(typeof p.magasin === 'string' && p.magasin ? { magasin: p.magasin } : {}),
        }
      }
    }
  }
  prix = migrerPrix(prix, o.versionPrix, versionPrix)
  return {
    chantiers: Array.isArray(o.chantiers) ? o.chantiers.map(sansOutils) : [],
    prix,
    pertes: { ...PERTES_DEFAUT, ...(o.pertes ?? {}) },
    versionPrix,
    majPrix: { misAJour: o.majPrix?.misAJour ?? null, verifieLe: o.majPrix?.verifieLe ?? null },
    mainOeuvre: lireReglagesMainOeuvre(o.mainOeuvre),
  }
}

// ---------- Stockage dans le navigateur ----------

export const CLE_ETAT = 'travaux:v1'
/** Copie brute d'un état illisible : jamais effacée sans l'accord de l'utilisateur */
export const CLE_SECOURS = 'travaux:secours'
/** Dernier état lu sans erreur (copie faite à chaque démarrage) */
export const CLE_PRECEDENT = 'travaux:precedent'

export type Stockage = Pick<Storage, 'getItem' | 'setItem'>
/** null : tout va bien ; « restaure » : dernière copie valide reprise ; « illisible » : aucune copie valide ; « copie » : copie de secours d'un démarrage précédent */
export type Incident = null | 'restaure' | 'illisible' | 'copie'

function lireBrut(brut: string, versionPrix: number): Etat | null {
  try {
    const o = JSON.parse(brut)
    // un état sans liste de chantiers serait relu comme vide : on le traite comme abîmé
    return estObjet(o) && Array.isArray(o.chantiers) ? normaliserEtat(o, versionPrix) : null
  } catch {
    return null
  }
}

/** Lecture au démarrage : un état abîmé n'est jamais remplacé par un état vide sans en garder une copie. */
export function chargerEtat(s: Stockage, versionPrix: number): { etat: Etat; incident: Incident } {
  let brut: string | null = null
  try {
    brut = s.getItem(CLE_ETAT)
  } catch {
    /* stockage interdit : l'erreur d'enregistrement le signalera */
  }
  if (!brut) return { etat: etatVide(versionPrix), incident: null }
  const lu = lireBrut(brut, versionPrix)
  const ecrire = (cle: string, v: string) => {
    try {
      s.setItem(cle, v)
    } catch {
      /* place insuffisante : la copie de secours reste la priorité */
    }
  }
  if (lu) {
    ecrire(CLE_PRECEDENT, brut)
    return { etat: lu, incident: null }
  }
  ecrire(CLE_SECOURS, brut)
  const precedent = s.getItem(CLE_PRECEDENT)
  const repris = precedent ? lireBrut(precedent, versionPrix) : null
  return repris ? { etat: repris, incident: 'restaure' } : { etat: etatVide(versionPrix), incident: 'illisible' }
}

/** Enregistre l'état ; false si le navigateur refuse (stockage plein ou interdit). */
export function enregistrerEtat(s: Stockage, etat: Etat): boolean {
  try {
    s.setItem(CLE_ETAT, JSON.stringify(etat))
    return true
  } catch {
    return false
  }
}

/** Nom du fichier de sauvegarde : travaux-AAAA-MM-JJ.json (date locale) */
export function nomFichierSauvegarde(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `travaux-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`
}

/** `photos` : seulement si l'utilisateur choisit « Inclure les photos » */
export function exporterDonnees(etat: Etat, d = new Date(), photos?: PhotoSauvegardee[]): string {
  return JSON.stringify({ appli: 'travaux', format: FORMAT_SAUVEGARDE, exporteLe: d.toISOString(), ...etat, ...(photos ? { photos } : {}) }, null, 1)
}

const estTexte = (x: unknown) => typeof x === 'string'
const estObjet = (x: unknown) => !!x && typeof x === 'object' && !Array.isArray(x)
const depenseValide = (d: any) =>
  estObjet(d) && estTexte(d.id) && estTexte(d.date) && estTexte(d.libelle) && estTexte(d.magasin) &&
  typeof d.montant === 'number' && Number.isFinite(d.montant) && d.montant >= 0 && (d.pieceId === undefined || estTexte(d.pieceId))

/** Lit un fichier de sauvegarde : vérifie sa forme avant de remplacer quoi que ce soit. */
export function lireSauvegarde(texte: string, versionPrix: number): { ok: true; etat: Etat; photos: PhotoSauvegardee[] } | { ok: false; erreur: string } {
  let o: any
  try {
    o = JSON.parse(texte)
  } catch {
    return { ok: false, erreur: 'Ce fichier n’est pas un fichier de sauvegarde (JSON illisible).' }
  }
  if (!estObjet(o) || o.appli !== 'travaux' || !Array.isArray(o.chantiers))
    return { ok: false, erreur: 'Ce fichier ne vient pas de l’appli Travaux.' }
  // fichiers sans numéro de format = version 1, acceptés
  if (typeof o.format === 'number' && o.format > FORMAT_SAUVEGARDE)
    return { ok: false, erreur: 'Ce fichier vient d’une version plus récente de l’appli : mettez-la à jour.' }
  const valide = o.chantiers.every(
    (c: any) =>
      estObjet(c) && estTexte(c.id) && estTexte(c.nom) && Array.isArray(c.pieces) &&
      (c.depenses === undefined || (Array.isArray(c.depenses) && c.depenses.every(depenseValide))) &&
      (c.payes === undefined || (estObjet(c.payes) && Object.values(c.payes).every((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0))) &&
      (c.stock === undefined || (estObjet(c.stock) && Object.values(c.stock).every((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0))) &&
      (c.margeImprevus === undefined || (typeof c.margeImprevus === 'number' && Number.isFinite(c.margeImprevus) && c.margeImprevus >= 0)) &&
      (c.verifsMagasin === undefined || (Array.isArray(c.verifsMagasin) && c.verifsMagasin.every(estTexte))) &&
      c.pieces.every(
        (p: any) =>
          estObjet(p) && estTexte(p.id) && estTexte(p.nom) && Array.isArray(p.travaux) &&
          (p.dims === undefined || estObjet(p.dims)) &&
          p.travaux.every(
            (t: any) =>
              estObjet(t) && estTexte(t.id) && estTexte(t.categorie) && estObjet(t.entrees) &&
              (t.liens === undefined || (Array.isArray(t.liens) && t.liens.every(estTexte))) &&
              (t.calcul === undefined || (estObjet(t.calcul) && estTexte(t.calcul.le) && estObjet(t.calcul.prix))) &&
              (t.termine === undefined || typeof t.termine === 'boolean'),
          ),
      ),
  )
  if (!valide) return { ok: false, erreur: 'Le fichier est abîmé : un chantier, une pièce ou un travail est incomplet.' }
  if (o.prix !== undefined && !estObjet(o.prix)) return { ok: false, erreur: 'Le fichier est abîmé : les prix sont illisibles.' }
  const etat = normaliserEtat(o, versionPrix)
  // prix négatifs ou non finis : ignorés
  for (const [id, p] of Object.entries(etat.prix)) if (!Number.isFinite(p.valeur) || p.valeur < 0) delete etat.prix[id]
  return { ok: true, etat, photos: lirePhotosSauvegarde(o.photos) }
}

// Photos dans IndexedDB (pas dans localStorage : trop petit pour des images). API native, sans dépendance.
import { COTE_MAX, QUALITE_JPEG, dimensionsReduites, type PhotoSauvegardee } from '../calculs/photos'

export interface Photo {
  id: string
  cid: string
  pid: string
  /** Travail (absent = photo de la pièce) */
  tid?: string
  date: string
  blob: Blob
}

const BASE = 'travaux-photos'
const MAGASIN = 'photos'
let ouverture: Promise<IDBDatabase> | null = null

function ouvrir(): Promise<IDBDatabase> {
  ouverture ??= new Promise((ok, ko) => {
    const r = indexedDB.open(BASE, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(MAGASIN, { keyPath: 'id' }).createIndex('cid', 'cid')
    r.onsuccess = () => ok(r.result)
    r.onerror = () => {
      ouverture = null
      ko(r.error)
    }
  })
  return ouverture
}

const attendre = <T>(r: IDBRequest<T>) => new Promise<T>((ok, ko) => ((r.onsuccess = () => ok(r.result)), (r.onerror = () => ko(r.error))))

async function magasin(mode: IDBTransactionMode) {
  return (await ouvrir()).transaction(MAGASIN, mode).objectStore(MAGASIN)
}

export async function toutesLesPhotos(): Promise<Photo[]> {
  return attendre((await magasin('readonly')).getAll()) as Promise<Photo[]>
}

export async function photosDe(cid: string, pid: string, tid?: string): Promise<Photo[]> {
  const liste = (await attendre((await magasin('readonly')).index('cid').getAll(cid))) as Photo[]
  return liste.filter((p) => p.pid === pid && p.tid === tid).sort((a, b) => a.date.localeCompare(b.date))
}

export async function enregistrerPhoto(p: Photo) {
  await attendre((await magasin('readwrite')).put(p))
}

export async function supprimerPhoto(id: string) {
  await attendre((await magasin('readwrite')).delete(id))
}

/** Supprime les photos d'un chantier, d'une pièce ou d'un travail effacé */
export async function supprimerPhotosDe(cid: string, pid?: string, tid?: string) {
  for (const p of await toutesLesPhotos())
    if (p.cid === cid && (!pid || p.pid === pid) && (!tid || p.tid === tid)) await supprimerPhoto(p.id)
}

/** Réduit une photo de l'appareil ou de la galerie : 1280 px au plus, JPEG qualité 0,7 */
export async function compresser(fichier: Blob): Promise<Blob> {
  const image = await createImageBitmap(fichier, { imageOrientation: 'from-image' })
  const { largeur, hauteur } = dimensionsReduites(image.width, image.height, COTE_MAX)
  const toile = document.createElement('canvas')
  toile.width = largeur
  toile.height = hauteur
  toile.getContext('2d')!.drawImage(image, 0, 0, largeur, hauteur)
  image.close()
  return new Promise((ok, ko) => toile.toBlob((b) => (b ? ok(b) : ko(new Error('compression impossible'))), 'image/jpeg', QUALITE_JPEG))
}

async function enBase64(b: Blob): Promise<string> {
  const octets = new Uint8Array(await b.arrayBuffer())
  let s = ''
  for (let i = 0; i < octets.length; i += 0x8000) s += String.fromCharCode(...octets.subarray(i, i + 0x8000))
  return btoa(s)
}

export async function photosPourSauvegarde(): Promise<PhotoSauvegardee[]> {
  return Promise.all((await toutesLesPhotos()).map(async ({ blob, ...p }) => ({ ...p, data: await enBase64(blob) })))
}

/** Restauration : remplace toutes les photos par celles du fichier */
export async function remplacerPhotos(liste: PhotoSauvegardee[]) {
  const m = await magasin('readwrite')
  await attendre(m.clear())
  for (const { data, ...p } of liste) {
    const octets = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
    await attendre(m.put({ ...p, blob: new Blob([octets], { type: 'image/jpeg' }) }))
  }
}

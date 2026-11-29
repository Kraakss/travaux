// Galerie de photos d'une pièce ou d'un travail : vignettes, ajout (appareil ou galerie), agrandissement, suppression.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Camera, Trash2, X } from 'lucide-react'
import { nouvelId } from '../store'
import { compresser, enregistrerPhoto, photosDe, supprimerPhoto, type Photo } from './photosStockage'

export function Photos({ cid, pid, tid, titre = 'Photos' }: { cid: string; pid: string; tid?: string; titre?: string }) {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [ouverte, setOuverte] = useState<Photo | null>(null)
  const [message, setMessage] = useState('')
  const [enCours, setEnCours] = useState(false)
  const dialogue = useRef<HTMLDialogElement>(null)

  const recharger = () => photosDe(cid, pid, tid).then(setPhotos, () => setMessage('Les photos ne peuvent pas être lues sur ce téléphone.'))
  useEffect(() => {
    recharger()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cid, pid, tid])

  // une adresse temporaire par photo, libérée quand la liste change
  const urls = useMemo(() => new Map(photos.map((p) => [p.id, URL.createObjectURL(p.blob)])), [photos])
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls])

  useEffect(() => {
    const d = dialogue.current
    if (ouverte && d && !d.open) d.showModal()
    if (!ouverte && d?.open) d.close()
  }, [ouverte])

  const ajouter = async (fichiers: FileList | null) => {
    if (!fichiers?.length) return
    setEnCours(true)
    setMessage('')
    try {
      for (const f of Array.from(fichiers)) {
        await enregistrerPhoto({ id: nouvelId(), cid, pid, tid, date: new Date().toISOString(), blob: await compresser(f) })
      }
      await recharger()
    } catch (e) {
      setMessage(
        e instanceof DOMException && e.name === 'QuotaExceededError'
          ? 'Plus de place sur le téléphone : supprimez des photos ou faites une sauvegarde.'
          : 'Cette image n’a pas pu être ajoutée. Essayez une photo au format JPEG ou PNG.',
      )
    } finally {
      setEnCours(false)
    }
  }

  return (
    <section className="photos" aria-label={titre}>
      <h2 className="titre-section">
        {titre} {photos.length > 0 && <span className="nb">{photos.length}</span>}
      </h2>
      <div className="photo-grille">
        <label className={enCours ? 'photo-ajout occupe' : 'photo-ajout'}>
          <Camera size={28} />
          <span>{enCours ? 'Ajout…' : 'Ajouter'}</span>
          <input
            type="file"
            accept="image/*"
            multiple
            hidden
            disabled={enCours}
            onChange={(ev) => {
              ajouter(ev.target.files)
              ev.target.value = ''
            }}
          />
        </label>
        {photos.map((p, i) => (
          <button key={p.id} type="button" className="photo-vignette" onClick={() => setOuverte(p)} aria-label={`Agrandir la photo ${i + 1}`}>
            <img src={urls.get(p.id)} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      {message && (
        <p className="alerte" role="status">
          {message}
        </p>
      )}

      <dialog ref={dialogue} className="visionneuse" aria-label="Photo agrandie" onClose={() => setOuverte(null)} onClick={(ev) => ev.target === dialogue.current && setOuverte(null)}>
        {ouverte && (
          <>
            <img src={urls.get(ouverte.id)} alt={`Photo du ${new Date(ouverte.date).toLocaleDateString('fr-FR')}`} />
            <div className="visionneuse-actions">
              <button
                type="button"
                className="bouton danger"
                onClick={async () => {
                  if (!window.confirm('Supprimer cette photo ?')) return
                  await supprimerPhoto(ouverte.id)
                  setOuverte(null)
                  recharger()
                }}
              >
                <Trash2 /> Supprimer
              </button>
              <button type="button" className="bouton" onClick={() => setOuverte(null)}>
                <X /> Fermer
              </button>
            </div>
          </>
        )}
      </dialog>
    </section>
  )
}

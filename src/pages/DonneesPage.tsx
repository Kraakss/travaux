import { useEffect, useState } from 'react'
import { Check, FolderOpen, Save, ShieldAlert, ShieldCheck, TriangleAlert } from 'lucide-react'
import { photosPourSauvegarde, remplacerPhotos, toutesLesPhotos } from '../ui/photosStockage'
import { tailleBase64 } from '../calculs/photos'
import { useStore } from '../store'
import { Page } from '../ui/Page'
import { exporterDonnees, lireSauvegarde, nomFichierSauvegarde } from '../calculs/donnees'
import { VERSION_PRIX } from '../data/materiaux'

export function DonneesPage() {
  const { etat, remplacerEtat, stockage } = useStore()
  const [message, setMessage] = useState<{ texte: string; ok: boolean } | null>(null)
  const [protege, setProtege] = useState<boolean | null>(null)
  const [avecPhotos, setAvecPhotos] = useState(false)
  const [photos, setPhotos] = useState<{ nb: number; octets: number }>({ nb: 0, octets: 0 })
  const [enCours, setEnCours] = useState(false)

  useEffect(() => {
    toutesLesPhotos().then((l) => setPhotos({ nb: l.length, octets: l.reduce((s, p) => s + p.blob.size, 0) }), () => {})
  }, [])
  const mo = (o: number) => `${(o / 1_000_000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`

  useEffect(() => {
    navigator.storage?.persist?.().then(setProtege, () => setProtege(null))
  }, [])

  const exporter = async () => {
    const nom = nomFichierSauvegarde()
    setEnCours(true)
    let texte: string
    try {
      texte = exporterDonnees(etat, new Date(), avecPhotos ? await photosPourSauvegarde() : undefined)
    } catch {
      setMessage({ ok: false, texte: 'Les photos n’ont pas pu être lues : décochez « Inclure les photos » pour sauvegarder le reste.' })
      return
    } finally {
      setEnCours(false)
    }
    const fichier = new File([texte], nom, { type: 'application/json' })
    if (navigator.canShare?.({ files: [fichier] })) {
      try {
        await navigator.share({ files: [fichier], title: nom })
        setMessage({ ok: true, texte: 'Sauvegarde envoyée.' })
        return
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
      }
    }
    const url = URL.createObjectURL(fichier)
    const a = document.createElement('a')
    a.href = url
    a.download = nom
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMessage({ ok: true, texte: `Fichier ${nom} enregistré dans vos téléchargements.` })
  }

  const importer = async (fichier: File | undefined) => {
    if (!fichier) return
    const lu = lireSauvegarde(await fichier.text(), VERSION_PRIX)
    if (!lu.ok) {
      setMessage({ ok: false, texte: lu.erreur })
      return
    }
    const n = lu.etat.chantiers.length
    const np = lu.photos.length
    const question = np
      ? `Remplacer toutes vos données et vos photos par celles du fichier (${n} chantier(s), ${np} photo(s)) ?`
      : `Remplacer toutes vos données (${etat.chantiers.length} chantier(s)) par celles du fichier (${n} chantier(s)) ? Vos photos actuelles sont gardées.`
    if (!window.confirm(question)) return
    remplacerEtat(lu.etat)
    try {
      if (np) await remplacerPhotos(lu.photos)
      setMessage({ ok: true, texte: `Sauvegarde restaurée : ${n} chantier(s)${np ? `, ${np} photo(s)` : ''}.` })
    } catch {
      setMessage({ ok: false, texte: `Chantiers restaurés, mais les photos n’ont pas pu être enregistrées (place insuffisante ?).` })
    }
  }

  return (
    <Page titre="Données" retour="/reglages">
      <p className="note">
        Chantiers, pièces, travaux, vos prix et vos marges sont enregistrés seulement sur ce téléphone. Envoyez la sauvegarde
        ailleurs (Drive, e-mail…) pour la retrouver sur un autre téléphone.
      </p>
      {stockage.ok ? (
        <p className="message" role="status">
          <Check size={20} />
          <span>
            Enregistré sur ce téléphone
            {stockage.le ? ` à ${new Date(stockage.le).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : ''}.
          </span>
        </p>
      ) : (
        <p className="alerte" role="alert">
          <TriangleAlert size={20} /> <span>Sauvegarde impossible : exportez vos données maintenant (bouton ci-dessous).</span>
        </p>
      )}
      {photos.nb > 0 && (
        <label className="champ interrupteur">
          <span className="textes-interrupteur">
            <span className="etiquette">Inclure les photos</span>
            <small className="aide">
              {photos.nb} photo(s) : le fichier passera d’environ {mo(new Blob([exporterDonnees(etat)]).size)} à{' '}
              {mo(new Blob([exporterDonnees(etat)]).size + tailleBase64(photos.octets))}. Un gros fichier peut être refusé par certaines messageries.
            </small>
          </span>
          <input type="checkbox" checked={avecPhotos} onChange={(ev) => setAvecPhotos(ev.target.checked)} />
          <span className="glissiere" aria-hidden="true" />
        </label>
      )}
      <button className="bouton principal large" onClick={exporter} disabled={enCours}>
        <Save /> Sauvegarder dans un fichier
      </button>
      <label className="bouton large">
        <FolderOpen /> Restaurer une sauvegarde
        <input
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(ev) => {
            importer(ev.target.files?.[0])
            ev.target.value = ''
          }}
        />
      </label>
      {message && (
        <p className={message.ok ? 'message' : 'alerte'} role="status">
          {message.texte}
        </p>
      )}
      {protege !== null &&
        (protege ? (
          <p className="conseil">
            <ShieldCheck size={20} /> <span>Données protégées : le téléphone ne les effacera pas pour faire de la place.</span>
          </p>
        ) : (
          <p className="alerte">
            <ShieldAlert size={20} />
            <span>Le téléphone peut effacer ces données s’il manque de place. Installez l’appli sur l’écran d’accueil et sauvegardez souvent.</span>
          </p>
        ))}
    </Page>
  )
}

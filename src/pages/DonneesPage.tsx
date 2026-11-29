import { useEffect, useState } from 'react'
import { useStore } from '../store'
import { Page } from '../ui/Page'
import { exporterDonnees, lireSauvegarde, nomFichierSauvegarde } from '../calculs/donnees'
import { VERSION_PRIX } from '../data/materiaux'

export function DonneesPage() {
  const { etat, remplacerEtat } = useStore()
  const [message, setMessage] = useState<{ texte: string; ok: boolean } | null>(null)
  const [protege, setProtege] = useState<boolean | null>(null)

  useEffect(() => {
    navigator.storage?.persist?.().then(setProtege, () => setProtege(null))
  }, [])

  const exporter = async () => {
    const nom = nomFichierSauvegarde()
    const fichier = new File([exporterDonnees(etat)], nom, { type: 'application/json' })
    if (navigator.canShare?.({ files: [fichier] })) {
      try {
        await navigator.share({ files: [fichier], title: nom })
        setMessage({ ok: true, texte: 'Sauvegarde partagée ✔' })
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
    setMessage({ ok: true, texte: `Fichier ${nom} téléchargé ✔` })
  }

  const importer = async (fichier: File | undefined) => {
    if (!fichier) return
    const lu = lireSauvegarde(await fichier.text(), VERSION_PRIX)
    if (!lu.ok) {
      setMessage({ ok: false, texte: lu.erreur })
      return
    }
    const n = lu.etat.chantiers.length
    if (!window.confirm(`Remplacer toutes vos données (${etat.chantiers.length} chantier(s)) par celles du fichier (${n} chantier(s)) ?`)) return
    remplacerEtat(lu.etat)
    setMessage({ ok: true, texte: `${n} chantier(s) restauré(s) ✔` })
  }

  return (
    <Page titre="Données" retour="/reglages">
      <p className="note">
        Vos chantiers, pièces, travaux, prix modifiés et pertes sont enregistrés seulement sur ce téléphone. Gardez une
        sauvegarde ailleurs (Drive, e-mail…).
      </p>
      <button className="bouton principal large" onClick={exporter}>
        💾 Sauvegarder dans un fichier
      </button>
      <label className="bouton large">
        📂 Restaurer une sauvegarde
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
      {message && <p className={message.ok ? 'message' : 'alerte'}>{message.texte}</p>}
      {protege !== null && (
        <p className="note">
          {protege
            ? '🔒 Stockage protégé : le navigateur ne videra pas vos données pour faire de la place.'
            : '⚠ Stockage non protégé : le navigateur peut effacer les données si le téléphone manque de place. Installez l’appli sur l’écran d’accueil et faites des sauvegardes.'}
        </p>
      )}
    </Page>
  )
}

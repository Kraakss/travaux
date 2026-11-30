// Bandeaux globaux : enregistrement impossible, données abîmées au démarrage, mise à jour de l'appli.
import { Link, useLocation } from 'react-router-dom'
import { Download, RefreshCw, TriangleAlert } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useStore } from '../store'
import { saisieEnCours } from '../calculs/brouillon'

export function telecharger(nom: string, texte: string) {
  const url = URL.createObjectURL(new Blob([texte], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nom
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function AlerteStockage() {
  const { stockage, lireSecours, oublierSecours } = useStore()
  if (stockage.ok && !stockage.incident) return null
  return (
    <div className="alerte bandeau" role="alert">
      <TriangleAlert size={20} />
      <div className="bandeau-texte">
        {!stockage.ok && (
          <p>
            <strong>Sauvegarde impossible</strong> : le téléphone refuse d’enregistrer (mémoire pleine ?). Exportez vos données
            maintenant. <Link to="/reglages/donnees">Exporter mes données</Link>
          </p>
        )}
        {stockage.incident && (
          <>
            <p>
              <strong>Données abîmées au démarrage.</strong>{' '}
              {stockage.incident === 'restaure'
                ? 'L’appli a repris la dernière copie valide : les changements les plus récents peuvent manquer.'
                : stockage.incident === 'illisible'
                  ? 'Aucune copie valide trouvée : l’appli repart à vide.'
                  : 'Cela s’est produit lors d’un démarrage précédent.'}{' '}
              Une copie brute est gardée : téléchargez-la avant de l’effacer.
            </p>
            <div className="bandeau-actions">
              <button className="bouton" onClick={() => telecharger('travaux-copie-de-secours.json', lireSecours() ?? '')}>
                <Download /> Télécharger la copie
              </button>
              <button className="bouton" onClick={() => window.confirm('Effacer la copie de secours ? Elle ne pourra plus être récupérée.') && oublierSecours()}>
                Effacer la copie
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/** « Mise à jour disponible » : l'appli ne se recharge que sur demande, jamais pendant une saisie. */
export function MiseAJour() {
  const { pathname } = useLocation()
  const {
    needRefresh: [aMettreAJour, setAMettreAJour],
    updateServiceWorker,
  } = useRegisterSW()
  if (!aMettreAJour || saisieEnCours(pathname)) return null
  return (
    <div className="maj no-print" role="status">
      <RefreshCw size={20} />
      <span>Mise à jour disponible</span>
      <button className="bouton" onClick={() => updateServiceWorker(true)}>
        Mettre à jour
      </button>
      <button className="bouton" onClick={() => setAMettreAJour(false)}>
        Plus tard
      </button>
    </div>
  )
}

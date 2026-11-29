import { useState } from 'react'
import { FileText, Ruler, ShoppingCart } from 'lucide-react'

const PAGES = [
  {
    Icone: Ruler,
    titre: 'Mesurez une fois, l’appli calcule',
    texte: 'Créez un chantier, ajoutez ses pièces avec leurs dimensions, puis les travaux : peinture, carrelage, placo…',
  },
  {
    Icone: FileText,
    titre: 'Un devis TTC tout prêt',
    texte: 'Les quantités de toutes les pièces sont additionnées puis arrondies à ce qui se vend en magasin. Les prix sont modifiables.',
  },
  {
    Icone: ShoppingCart,
    titre: 'En magasin, cochez au fur et à mesure',
    texte: 'La liste de courses fonctionne sans réseau. Tout reste sur ce téléphone : pensez à faire une sauvegarde de temps en temps.',
  },
]

/** Introduction du premier lancement : 3 écrans, passable à tout moment. */
export function Introduction({ onFin }: { onFin: () => void }) {
  const [i, setI] = useState(0)
  const { Icone, titre, texte } = PAGES[i]
  const derniere = i === PAGES.length - 1
  return (
    <div className="intro" role="dialog" aria-modal="true" aria-label="Présentation de l’appli">
      <button type="button" className="bouton discret passer" onClick={onFin}>
        Passer
      </button>
      <div className="page-intro">
        <span className="symbole">
          <Icone size={52} />
        </span>
        <h2>{titre}</h2>
        <p>{texte}</p>
      </div>
      <div className="points" aria-label={`Étape ${i + 1} sur ${PAGES.length}`}>
        {PAGES.map((_, n) => (
          <span key={n} className={n === i ? 'actif' : ''} />
        ))}
      </div>
      <button type="button" className="bouton principal large" onClick={() => (derniere ? onFin() : setI(i + 1))}>
        {derniere ? 'Commencer' : 'Suivant'}
      </button>
    </div>
  )
}

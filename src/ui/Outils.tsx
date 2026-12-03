import { outilsDeFiche } from '../calculs/outils'

const date = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR')

/** Outils de pose d'une fiche, repliés ; source du fabricant, ou « liste indicative » */
export function OutilsFiche({ ficheId }: { ficheId: string }) {
  const { outils, source } = outilsDeFiche(ficheId)
  if (outils.length === 0) return null
  return (
    <details className="famille-menu outils-fiche">
      <summary>
        Outils de pose <span className="nb">{outils.length}</span>
      </summary>
      <ListeOutils outils={outils} />
      <p className="note">
        {source ? (
          <>
            D’après {source.nom} (lu le {date(source.date)}).{' '}
            <a href={source.lien} target="_blank" rel="noreferrer">
              Voir le guide
            </a>
          </>
        ) : (
          'Liste indicative : aucun guide de fabricant lu pour ce travail.'
        )}{' '}
        Les consommables sont dans la liste de courses.
      </p>
    </details>
  )
}

export function ListeOutils({ outils }: { outils: string[] }) {
  return (
    <ul className="outils-liste">
      {outils.map((o) => (
        <li key={o}>{o}</li>
      ))}
    </ul>
  )
}

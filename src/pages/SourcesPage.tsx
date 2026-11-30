import { Page } from '../ui/Page'
import { Pastille } from '../ui/Composants'
import { DATE_AUDIT, prochaineVerification, SOURCES_FORMULES, type StatutFormule } from '../data/sources-formules'

const BADGES: Record<StatutFormule, { ton: 'ok' | 'info' | 'attention'; texte: string }> = {
  verifie: { ton: 'ok', texte: 'vérifié' },
  fourchette: { ton: 'info', texte: 'fourchette' },
  a_confirmer: { ton: 'attention', texte: 'à confirmer' },
}

const jour = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR')

export function SourcesPage() {
  return (
    <Page titre="Sources des calculs" retour="/reglages">
      <p className="note">
        D’où viennent les chiffres des calculs. <strong>Vérifié</strong> : confirmé par un document technique.{' '}
        <strong>Fourchette</strong> : varie selon les marques, l’appli prend une valeur courante.{' '}
        <strong>À confirmer</strong> : habitude de chantier, à comparer avec la notice du produit acheté.
      </p>
      <ul className="liste">
        {SOURCES_FORMULES.map((s) => (
          <li key={s.id} className="source">
            <div className="source-tete">
              <strong>{s.ratio}</strong>
              <Pastille ton={BADGES[s.statut].ton}>{BADGES[s.statut].texte}</Pastille>
            </div>
            <small>{s.fiche}</small>
            <p>{s.valeur}</p>
            {s.conditions && <small>Valable pour : {s.conditions}</small>}
            {s.exclusions && <small>Ne vaut pas pour : {s.exclusions}</small>}
            <small>
              Source : {s.source}
              {s.lien && (
                <>
                  {' · '}
                  <a href={s.lien} target="_blank" rel="noopener noreferrer">
                    voir la source
                  </a>
                </>
              )}
            </small>
            <small>
              Vérifié le {jour(s.date ?? DATE_AUDIT)} · prochaine vérification le {jour(prochaineVerification(s))}
            </small>
          </li>
        ))}
      </ul>
    </Page>
  )
}

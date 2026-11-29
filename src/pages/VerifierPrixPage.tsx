import { useMemo } from 'react'
import { BadgeCheck } from 'lucide-react'
import { Vide } from '../ui/Composants'
import { useStore } from '../store'
import { Page } from '../ui/Page'
import { LignePrix } from './PrixPage'
import { MATERIAUX } from '../data/materiaux'
import { prixAVerifier } from '../calculs/prix'
import { usagesMateriaux } from '../calculs/chantier'

// shortcut: recherche Google limitée à bricodepot.fr (pas d'adresse de recherche Brico Dépôt directe trouvée), à remplacer si le site en publie une
const lienRecherche = (nom: string) =>
  `https://www.google.com/search?q=${encodeURIComponent(`site:bricodepot.fr ${nom.replace(/\(.*?\)/g, '')}`)}`

export function VerifierPrixPage() {
  const { etat } = useStore()
  const liste = useMemo(
    () => prixAVerifier(MATERIAUX, etat.prix, usagesMateriaux(etat.chantiers, etat.pertes), new Date()),
    [etat.prix, etat.chantiers, etat.pertes],
  )
  const nbEstimes = liste.filter((x) => x.raison === 'estime').length

  return (
    <Page titre="Prix à vérifier" retour="/prix">
      <p className="note">
        {nbEstimes} prix estimé(s), puis {liste.length - nbEstimes} relevé(s) il y a plus de 90 jours. Les plus utilisés dans vos
        chantiers d’abord. Touchez un prix pour le corriger : il devient votre prix.
      </p>
      {liste.length === 0 && <Vide icone={BadgeCheck} titre="Tous les prix sont à jour" texte="Aucun prix estimé ni relevé il y a plus de 90 jours." />}
      <ul className="liste-prix">
        {liste.map(({ m, usages }) => (
          <LignePrix
            key={m.id}
            m={m}
            extra={
              <>
                {usages > 0 && <span>{usages > 1 ? `${usages} travaux` : '1 travail'}</span>}
                <a href={lienRecherche(m.nom)} target="_blank" rel="noopener noreferrer">
                  chercher chez Brico Dépôt
                </a>
              </>
            }
          />
        ))}
      </ul>
    </Page>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { BadgeCheck, TriangleAlert } from 'lucide-react'
import { Vide } from '../ui/Composants'
import { useStore } from '../store'
import { Page } from '../ui/Page'
import { LignePrix } from './PrixPage'
import { MATERIAUX, MATERIAUX_PAR_ID } from '../data/materiaux'
import { lireDiagnostic, prixAVerifier, type DiagnosticPrix } from '../calculs/prix'
import { usagesMateriaux } from '../calculs/chantier'
import { fmtEuro } from '../calculs/format'

// shortcut: recherche Google limitée à bricodepot.fr (la recherche du site est interdite aux robots, mais ici c'est l'utilisateur qui clique)
const lienRecherche = (nom: string) =>
  `https://www.google.com/search?q=${encodeURIComponent(`site:bricodepot.fr ${nom.replace(/\(.*?\)/g, '')}`)}`

const CONNUS = new Set(MATERIAUX.map((m) => m.id))

/** Diagnostic du script : prix-diagnostic.json, sinon l'ancien prix.json (hors ligne : rien) */
async function chargerDiagnostic(): Promise<unknown> {
  for (const f of ['prix-diagnostic.json', 'prix.json']) {
    try {
      const rep = await fetch(`${import.meta.env.BASE_URL}${f}`, { cache: 'no-store' })
      if (rep.ok) return await rep.json()
    } catch {
      /* hors ligne */
    }
  }
  return null
}

export function VerifierPrixPage() {
  const { etat } = useStore()
  const [brut, setBrut] = useState<unknown>(null)
  useEffect(() => {
    chargerDiagnostic().then(setBrut)
  }, [])
  const diagnostic: DiagnosticPrix | null = useMemo(() => lireDiagnostic(brut, etat.prix, CONNUS), [brut, etat.prix])
  const liste = useMemo(
    () => prixAVerifier(MATERIAUX, etat.prix, usagesMateriaux(etat.chantiers, etat.pertes), new Date()),
    [etat.prix, etat.chantiers, etat.pertes],
  )
  const nbEstimes = liste.filter((x) => x.raison === 'estime').length
  const signales = diagnostic?.aVerifier ?? []

  return (
    <Page titre="Prix à vérifier" retour="/prix">
      {signales.length > 0 && (
        <section className="formulaire">
          <h2 className="titre-section">Signalés par la mise à jour automatique</h2>
          <p className="note">Prix lus en ligne mais non appliqués : comparez en magasin, puis touchez le prix pour saisir le vôtre.</p>
          <ul className="liste-prix">
            {signales.map((s) => (
              <LignePrix
                key={`${s.id}-${s.url}`}
                m={MATERIAUX_PAR_ID[s.id]}
                extra={
                  <>
                    <span>
                      lu {fmtEuro(s.nouveau)} au lieu de {fmtEuro(s.ancien)} ({s.variation}) · {s.raison ?? 'variation de plus de 25 %'}
                    </span>
                    <a href={s.url} target="_blank" rel="noopener noreferrer">
                      voir la page
                    </a>
                  </>
                }
              />
            ))}
          </ul>
        </section>
      )}
      {diagnostic && diagnostic.echecs.length > 0 && (
        <p className="alerte">
          <TriangleAlert size={20} />
          <span>
            Dernière mise à jour automatique ({new Date(diagnostic.verifieLe).toLocaleDateString('fr-FR')}) : {diagnostic.echecs.length} page(s)
            non lue(s). Les prix de référence précédents sont gardés.
          </span>
        </p>
      )}
      <p className="note">
        {nbEstimes} prix estimé(s), puis {liste.length - nbEstimes} relevé(s) il y a plus de 90 jours. Les plus utilisés dans vos
        chantiers d’abord. Touchez un prix pour saisir votre prix magasin.
      </p>
      {liste.length === 0 && signales.length === 0 && (
        <Vide icone={BadgeCheck} titre="Tous les prix sont à jour" texte="Aucun prix estimé ni relevé il y a plus de 90 jours." />
      )}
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

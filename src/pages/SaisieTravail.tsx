import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Check } from 'lucide-react'
import { Photos } from '../ui/Photos'
import { useStore } from '../store'
import { Page, Introuvable } from '../ui/Page'
import { trouverFiche } from '../calculs'
import type { Entrees } from '../calculs/commun'
import { FormulaireFiche } from '../ui/Champs'
import { ResultatCalcul } from '../ui/ResultatCalcul'
import { majLiens, modeForme, valeursPiece } from '../calculs/piece'

export function SaisieTravail() {
  const { cid, pid, tid, cat } = useParams()
  const { etat, prixMap, ajouterTravail, modifierTravail } = useStore()
  const nav = useNavigate()
  const location = useLocation()
  const piece = etat.chantiers.find((c) => c.id === cid)?.pieces.find((p) => p.id === pid)
  const existant = tid ? piece?.travaux.find((t) => t.id === tid) : undefined
  const fiche = trouverFiche(existant ? existant.categorie : cat ?? '')

  const valeurs = fiche && piece ? valeursPiece(fiche.id, piece.dims, piece.nom) : {}
  // Les valeurs de départ : travail existant (avec les nouveaux champs éventuels) ou valeurs par défaut + pièce
  const [entrees, setEntrees] = useState<Entrees>(() =>
    fiche ? { ...fiche.defauts(), ...(existant ? existant.entrees : valeurs) } : {},
  )
  const [liens, setLiens] = useState<string[]>(() => (existant ? (existant.liens ?? []) : Object.keys(valeurs)))

  if (!piece || !fiche || (tid && !existant)) return <Introuvable quoi="Ce travail" />
  const retour = `/chantier/${cid}/piece/${pid}`
  const mode = modeForme(piece.dims ?? {})
  const RAISONS = { L: 'Pièce en L', U: 'Pièce en U', T: 'Pièce en T', murs: 'Pièce dessinée mur par mur', libre: 'Pièce de forme libre' }
  const suggestion = mode === 'rectangle' ? undefined : { difficulte: 'complexe' as const, raison: RAISONS[mode] }

  const valider = () => {
    if (existant) modifierTravail(cid!, pid!, existant.id, entrees, liens)
    else ajouterTravail(cid!, pid!, fiche.id, entrees, liens)
    // venu de la feuille « Ajouter un travail » : on revient simplement en arrière (pas de doublon dans l'historique)
    if (!existant && location.state?.depuisFeuille) nav(-1)
    else nav(retour, { replace: true })
  }

  return (
    <Page titre={fiche.nom} retour={retour}>
      <ResultatCalcul fiche={fiche} entrees={entrees} pertes={etat.pertes} prix={prixMap} />
      <h2 className="titre-section">Mesures et choix</h2>
      <FormulaireFiche
        fiche={fiche}
        entrees={entrees}
        pertes={etat.pertes}
        onChange={(suivant) => {
          setLiens(majLiens(liens, entrees, suivant))
          setEntrees(suivant)
        }}
        liens={liens}
        suggestion={suggestion}
        liables={Object.keys(valeurs)}
        onRelier={(id) => {
          setEntrees({ ...entrees, [id]: valeurs[id] })
          setLiens([...liens, id])
        }}
      />
      {existant && <Photos cid={cid!} pid={pid!} tid={existant.id} titre="Photos du travail" />}
      <div className="collant-bas">
        <button className="bouton principal large" onClick={valider}>
          <Check /> {existant ? 'Enregistrer' : 'Ajouter à la pièce'}
        </button>
      </div>
    </Page>
  )
}

import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useStore } from '../store'
import { Page, Introuvable } from '../ui/Page'
import { trouverFiche } from '../calculs'
import type { Entrees } from '../calculs/commun'
import { FormulaireFiche } from '../ui/Champs'
import { ResultatCalcul } from '../ui/ResultatCalcul'
import { majLiens, valeursPiece } from '../calculs/piece'

export function SaisieTravail() {
  const { cid, pid, tid, cat } = useParams()
  const { etat, prixMap, ajouterTravail, modifierTravail } = useStore()
  const nav = useNavigate()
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

  const valider = () => {
    if (existant) modifierTravail(cid!, pid!, existant.id, entrees, liens)
    else ajouterTravail(cid!, pid!, fiche.id, entrees, liens)
    nav(retour, { replace: true })
  }

  return (
    <Page titre={fiche.nom} retour={existant ? retour : `${retour}/categorie`}>
      <FormulaireFiche
        fiche={fiche}
        entrees={entrees}
        pertes={etat.pertes}
        onChange={(suivant) => {
          setLiens(majLiens(liens, entrees, suivant))
          setEntrees(suivant)
        }}
        liens={liens}
        liables={Object.keys(valeurs)}
        onRelier={(id) => {
          setEntrees({ ...entrees, [id]: valeurs[id] })
          setLiens([...liens, id])
        }}
      />
      <ResultatCalcul fiche={fiche} entrees={entrees} pertes={etat.pertes} prix={prixMap} />
      <button className="bouton principal large collant" onClick={valider}>
        {existant ? '✔ Enregistrer les modifications' : '✔ Ajouter à la pièce'}
      </button>
    </Page>
  )
}

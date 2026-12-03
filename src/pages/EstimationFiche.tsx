// « Affiner » une estimation rapide : la fiche complète, pré-remplie, sans rien créer tant que l'utilisateur n'enregistre pas.
import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Save, Zap } from 'lucide-react'
import { useStore } from '../store'
import { Page } from '../ui/Page'
import { Vide } from '../ui/Composants'
import { FormulaireFiche } from '../ui/Champs'
import { ResultatCalcul } from '../ui/ResultatCalcul'
import { OutilsFiche } from '../ui/Outils'
import { trouverFiche } from '../calculs'
import type { Entrees } from '../calculs/commun'
import { majLiens, valeursPiece, type Dimensions } from '../calculs/piece'
import { estimationExpress, type MesuresExpress } from '../calculs/express'

/** Données passées par l'estimation rapide (state de la navigation) */
export interface EtatAffiner {
  mesures: MesuresExpress
}

export function EstimationFiche() {
  const { cat } = useParams()
  const location = useLocation()
  const nav = useNavigate()
  const { etat, prixMap, enregistrerEstimation } = useStore()
  const mesures = (location.state as EtatAffiner | null)?.mesures
  const depart = cat && mesures ? estimationExpress(cat, mesures) : null
  const [entrees, setEntrees] = useState<Entrees>(() => depart?.entrees ?? {})
  const [liens, setLiens] = useState<string[]>(() => depart?.liens ?? [])
  const fiche = trouverFiche(cat ?? '')

  // page rechargée ou ouverte sans mesures : rien n'a été enregistré, on repart de l'accueil
  if (!fiche || !depart)
    return (
      <Page titre="Estimation rapide" retour="/">
        <Vide icone={Zap} titre="Estimation à refaire" texte="Cette estimation n’était pas enregistrée : refaites-la depuis l’accueil, elle ne prend que quelques secondes.">
          <Link to="/" className="bouton principal">
            Revenir à l’accueil
          </Link>
        </Vide>
      </Page>
    )
  const dims: Dimensions = depart.dims
  const valeurs = valeursPiece(fiche.id, dims, 'Pièce')

  const enregistrer = () => {
    const ids = enregistrerEstimation({ nomChantier: `Estimation : ${fiche.nom}`, nomPiece: 'Pièce', dims, categorie: fiche.id, entrees, liens })
    nav(`/chantier/${ids.cid}`, { replace: true })
  }

  return (
    <Page titre={fiche.nom} retour="/">
      <p className="conseil">Estimation non enregistrée : rien n’est créé tant que vous n’appuyez pas sur « Enregistrer comme chantier ».</p>
      <ResultatCalcul fiche={fiche} entrees={entrees} pertes={etat.pertes} prix={prixMap} />
      <OutilsFiche ficheId={fiche.id} />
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
        liables={Object.keys(valeurs)}
        onRelier={(id) => {
          setEntrees({ ...entrees, [id]: valeurs[id] })
          setLiens([...liens, id])
        }}
      />
      <div className="collant-bas">
        <button className="bouton principal large" onClick={enregistrer}>
          <Save /> Enregistrer comme chantier
        </button>
      </div>
    </Page>
  )
}

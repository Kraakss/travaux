import { prixDuChantier } from '../calculs/versions'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Check, CopyPlus, HardHat, History } from 'lucide-react'
import { brouillonAProposer, cleBrouillon, lireBrouillon, CLE_BROUILLON, type Brouillon } from '../calculs/brouillon'
import { effacerStockage, ecrireStockage, lireStockage } from '../ui/affichage'
import { Photos } from '../ui/Photos'
import { useStore } from '../store'
import { Page, Introuvable } from '../ui/Page'
import { trouverFiche } from '../calculs'
import type { Entrees } from '../calculs/commun'
import { FormulaireFiche } from '../ui/Champs'
import { ResultatCalcul } from '../ui/ResultatCalcul'
import { OutilsFiche } from '../ui/Outils'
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
  const cle = cleBrouillon(cid ?? '', pid ?? '', tid, fiche?.id ?? '')
  // brouillon d'une saisie interrompue (appli fermée, appel…) : proposé une fois à l'ouverture
  const [aReprendre, setAReprendre] = useState(() => brouillonAProposer(lireBrouillon(lireStockage(CLE_BROUILLON)), cle, entrees))
  const modifie = useRef(false)
  useEffect(() => {
    if (modifie.current) ecrireStockage(CLE_BROUILLON, JSON.stringify({ cle, entrees, liens, le: new Date().toISOString() } satisfies Brouillon))
  }, [cle, entrees, liens])

  if (!piece || !fiche || (tid && !existant)) return <Introuvable quoi="Ce travail" />
  const retour = `/chantier/${cid}/piece/${pid}`
  const mode = modeForme(piece.dims ?? {})
  const RAISONS = { L: 'Pièce en L', U: 'Pièce en U', T: 'Pièce en T', murs: 'Pièce dessinée mur par mur', libre: 'Pièce de forme libre' }
  const suggestion = mode === 'rectangle' ? undefined : { difficulte: 'complexe' as const, raison: RAISONS[mode] }

  const valider = () => {
    effacerStockage(CLE_BROUILLON)
    if (existant) modifierTravail(cid!, pid!, existant.id, entrees, liens)
    else ajouterTravail(cid!, pid!, fiche.id, entrees, liens)
    // venu de la feuille « Ajouter un travail » : on revient simplement en arrière (pas de doublon dans l'historique)
    if (!existant && location.state?.depuisFeuille) nav(-1)
    else nav(retour, { replace: true })
  }

  return (
    <Page titre={fiche.nom} retour={retour}>
      {aReprendre && (
        <div className="conseil bandeau" role="status">
          <History size={20} />
          <div className="bandeau-texte">
            <p>
              Saisie interrompue retrouvée ({new Date(aReprendre.le).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}).
            </p>
            <div className="bandeau-actions">
              <button
                className="bouton"
                onClick={() => {
                  modifie.current = true
                  setEntrees({ ...entrees, ...aReprendre.entrees })
                  setLiens(aReprendre.liens)
                  setAReprendre(null)
                }}
              >
                Reprendre la saisie
              </button>
              <button
                className="bouton"
                onClick={() => {
                  effacerStockage(CLE_BROUILLON)
                  setAReprendre(null)
                }}
              >
                Ignorer
              </button>
            </div>
          </div>
        </div>
      )}
      {existant && (
        <Link to={`${retour}/travail/${existant.id}/chantier`} className="bouton large">
          <HardHat /> Mode chantier
        </Link>
      )}
      <ResultatCalcul fiche={fiche} entrees={entrees} pertes={etat.pertes} prix={prixDuChantier(etat.chantiers.find((c) => c.id === cid), prixMap)} />
      <OutilsFiche ficheId={fiche.id} />
      <h2 className="titre-section">Mesures et choix</h2>
      <FormulaireFiche
        fiche={fiche}
        entrees={entrees}
        pertes={etat.pertes}
        onChange={(suivant) => {
          modifie.current = true
          setLiens(majLiens(liens, entrees, suivant))
          setEntrees(suivant)
        }}
        liens={liens}
        suggestion={suggestion}
        liables={Object.keys(valeurs)}
        onRelier={(id) => {
          modifie.current = true
          setEntrees({ ...entrees, [id]: valeurs[id] })
          setLiens([...liens, id])
        }}
      />
      {(etat.chantiers.find((c) => c.id === cid)?.pieces.length ?? 0) > 1 && (
        <Link
          to={`/chantier/${cid}/plusieurs/${fiche.id}`}
          state={{ reglages: entrees, exclure: existant ? pid : undefined }}
          className="bouton large"
        >
          <CopyPlus /> Appliquer à plusieurs pièces
        </Link>
      )}
      {existant && <Photos cid={cid!} pid={pid!} tid={existant.id} titre="Photos du travail" />}
      <div className="collant-bas">
        <button className="bouton principal large" onClick={valider}>
          <Check /> {existant ? 'Enregistrer' : 'Ajouter à la pièce'}
        </button>
      </div>
    </Page>
  )
}

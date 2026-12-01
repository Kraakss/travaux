// Accueil : estimation rapide d'un travail, sans créer de chantier. Les calculateurs et le résultat sont ceux des fiches.
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Save, SlidersHorizontal, Zap } from 'lucide-react'
import { useStore } from '../store'
import { ChampNombre } from './Champs'
import { ResultatCalcul } from './ResultatCalcul'
import { trouverFiche } from '../calculs'
import { besoinHauteur, estimationExpress, FICHES_EXPRESS, type MesuresExpress } from '../calculs/express'
import { deriverPiece } from '../calculs/piece'
import { fmtNombre } from '../calculs/format'
import type { EtatAffiner } from '../pages/EstimationFiche'

export function EstimationRapide() {
  const { etat, prixMap, enregistrerEstimation } = useStore()
  const nav = useNavigate()
  const [ficheId, setFicheId] = useState<string>(FICHES_EXPRESS[0])
  const [m, setM] = useState<MesuresExpress>({ longueur: null, largeur: null, hauteur: null })
  const hauteur = besoinHauteur(ficheId)
  const est = useMemo(() => estimationExpress(ficheId, m), [ficheId, m])
  const der = est ? deriverPiece(est.dims) : null

  const enregistrer = () => {
    if (!est) return
    const ids = enregistrerEstimation({
      nomChantier: `Estimation : ${est.fiche.nom}`,
      nomPiece: 'Pièce',
      dims: est.dims,
      categorie: est.fiche.id,
      entrees: est.entrees,
      liens: est.liens,
    })
    nav(`/chantier/${ids.cid}`)
  }
  // Affiner : la fiche complète, pré-remplie, sans rien créer (EstimationFiche)
  const affiner = () => est && nav(`/estimation/${est.fiche.id}`, { state: { mesures: m } satisfies EtatAffiner })

  return (
    <details className="famille-menu express">
      <summary>
        <Zap size={22} /> Estimation rapide
      </summary>
      <div className="formulaire sans-cadre express-corps">
        <p className="note">Un travail, les mesures d’une pièce : les matériaux et le prix tout de suite, sans créer de chantier.</p>
        <label className="champ">
          <span className="etiquette">Travail</span>
          <select value={ficheId} onChange={(ev) => setFicheId(ev.target.value)}>
            {FICHES_EXPRESS.map((id) => (
              <option key={id} value={id}>
                {trouverFiche(id)?.nom ?? id}
              </option>
            ))}
          </select>
        </label>
        <div className="deux-champs">
          <label className="champ">
            <span className="etiquette">Longueur (m)</span>
            <ChampNombre value={m.longueur} placeholder="ex. 4" onChange={(v) => setM({ ...m, longueur: v })} />
          </label>
          <label className="champ">
            <span className="etiquette">Largeur (m)</span>
            <ChampNombre value={m.largeur} placeholder="ex. 3" onChange={(v) => setM({ ...m, largeur: v })} />
          </label>
        </div>
        {hauteur && (
          <label className="champ">
            <span className="etiquette">Hauteur sous plafond (m)</span>
            <ChampNombre value={m.hauteur} placeholder="ex. 2,5" onChange={(v) => setM({ ...m, hauteur: v })} />
          </label>
        )}
        {der && (
          <p className="note derivees" aria-live="polite">
            Soit {fmtNombre(der.surfaceSol ?? 0, 1)} m² au sol
            {hauteur && der.surfaceMurs !== null ? ` et ${fmtNombre(der.surfaceMurs, 1)} m² de murs` : ''}, pièce rectangulaire sans
            porte ni fenêtre déduite.
          </p>
        )}
      </div>
      {est ? (
        <div className="express-resultat">
          <ResultatCalcul fiche={est.fiche} entrees={est.entrees} pertes={etat.pertes} prix={prixMap} />
          <button className="bouton large" onClick={enregistrer}>
            <Save /> Enregistrer comme chantier
          </button>
          <button className="bouton large" onClick={affiner}>
            <SlidersHorizontal /> Affiner
          </button>
          <p className="note">Affiner ouvre la fiche complète (portes, fenêtres, choix des produits) sans rien créer ; Enregistrer crée le chantier « Estimation : {est.fiche.nom} » avec une pièce.</p>
        </div>
      ) : (
        <p className="note express-attente">Saisissez les mesures : le résultat s’affiche ici.</p>
      )}
    </details>
  )
}

import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from '../store'
import { Page, Introuvable } from '../ui/Page'
import { devisTravail, resultatTravail, totalPiece } from '../calculs/chantier'
import { trouverFiche } from '../calculs'
import { IconeCategorie } from '../components/icones'
import { fmtEuro, fmtNombre } from '../calculs/format'
import { DIMENSIONS_VIDES, deriverPiece, type Dimensions } from '../calculs/piece'
import { ChampNombre, Pas } from '../ui/Champs'

/** Petit plan de la pièce à l'échelle (rectangle, ou carré pointillé en forme libre) */
function Plan({ L, l, libre }: { L: number; l: number; libre: boolean }) {
  const k = 44 / Math.max(L, l)
  const w = Math.max(8, L * k)
  const h = Math.max(8, l * k)
  return (
    <svg className="plan" viewBox="0 0 48 48" aria-hidden="true">
      <rect x={(48 - w) / 2} y={(48 - h) / 2} width={w} height={h} rx="1.5" strokeDasharray={libre ? '4 3' : undefined} />
    </svg>
  )
}

function Mesure({ label, unite, value, onChange }: { label: string; unite: string; value: number | null; onChange: (v: number | null) => void }) {
  return (
    <label className="mesure">
      <span>{label}</span>
      <span className="avec-unite">
        <ChampNombre value={value} onChange={onChange} />
        <span>{unite}</span>
      </span>
    </label>
  )
}

function DimensionsPiece({ dims, onChange }: { dims: Dimensions; onChange: (d: Dimensions) => void }) {
  const d = dims
  const set = (p: Partial<Dimensions>) => onChange({ ...d, ...p })
  const der = deriverPiece(d)
  const vide = der.surfaceSol === null && der.perimetre === null && der.hauteur === null
  const resume = [
    der.surfaceSol !== null && `${fmtNombre(der.surfaceSol, 1)} m²`,
    der.perimetre !== null && `${fmtNombre(der.perimetre, 1)} m de mur`,
  ].filter(Boolean)
  const [ouvert, setOuvert] = useState(vide)
  return (
    <details
      className="dims"
      open={ouvert}
      // en React, onToggle remonte depuis les <details> internes : on ne garde que le nôtre
      onToggle={(ev) => ev.target === ev.currentTarget && setOuvert(ev.currentTarget.open)}
    >
      <summary>
        {der.longueur && der.largeur ? <Plan L={der.longueur} l={der.largeur} libre={d.formeLibre} /> : <span className="plan vide">📐</span>}
        <span className="dims-resume">
          <strong>{resume.length ? resume.join(' · ') : 'Dimensions de la pièce'}</strong>
          <small>
            {vide ? 'Saisissez-les une fois : les travaux s’en servent' : `hauteur ${der.hauteur ? fmtNombre(der.hauteur, 2) + ' m' : 'à saisir'} · toucher pour modifier`}
          </small>
        </span>
      </summary>
      <div className="mesures">
        {d.formeLibre ? (
          <>
            <Mesure label="Surface" unite="m²" value={d.surfaceSol} onChange={(v) => set({ surfaceSol: v })} />
            <Mesure label="Périmètre" unite="m" value={d.perimetre} onChange={(v) => set({ perimetre: v })} />
          </>
        ) : (
          <>
            <Mesure label="Longueur" unite="m" value={d.longueur} onChange={(v) => set({ longueur: v })} />
            <Mesure label="Largeur" unite="m" value={d.largeur} onChange={(v) => set({ largeur: v })} />
          </>
        )}
        <Mesure label="Hauteur" unite="m" value={d.hauteur} onChange={(v) => set({ hauteur: v })} />
      </div>
      <details className="options">
        <summary>
          Portes et fenêtres{d.portes + d.fenetres > 0 ? ` (${d.portes + d.fenetres})` : ''}
        </summary>
        <div className="groupe">
          {(
            [
              ['Porte', 'portes', 'surfPorte'],
              ['Fenêtre', 'fenetres', 'surfFenetre'],
            ] as const
          ).map(([nom, n, s]) => (
            <div key={n} className="ouverture">
              <div className="nom">
                {nom}
                <span className="surf">
                  <ChampNombre value={d[s]} onChange={(v) => set({ [s]: v ?? 0 })} /> m² chacune
                </span>
              </div>
              <Pas value={d[n]} onChange={(v) => set({ [n]: v })} />
            </div>
          ))}
        </div>
      </details>
      <details className="options">
        <summary>Forme libre (pièce en L…)</summary>
        <label className="champ interrupteur">
          <span className="etiquette">Saisir la surface et le périmètre à la main</span>
          <input type="checkbox" checked={d.formeLibre} onChange={(ev) => set({ formeLibre: ev.target.checked })} />
          <span className="glissiere" aria-hidden="true" />
        </label>
      </details>
    </details>
  )
}

export function PiecePage() {
  const { cid, pid } = useParams()
  const { etat, prixMap, supprimerTravail, modifierDimensions } = useStore()
  const chantier = etat.chantiers.find((c) => c.id === cid)
  const piece = chantier?.pieces.find((p) => p.id === pid)
  if (!chantier || !piece) return <Introuvable quoi="Cette pièce" />
  const base = `/chantier/${chantier.id}/piece/${piece.id}`

  return (
    <Page titre={piece.nom} retour={`/chantier/${chantier.id}`}>
      <DimensionsPiece dims={{ ...DIMENSIONS_VIDES, ...piece.dims }} onChange={(d) => modifierDimensions(chantier.id, piece.id, d)} />
      <div className="total grand">
        <span>Sous-total TTC (estimation)</span>
        <strong>{fmtEuro(totalPiece(piece, etat.pertes, prixMap))}</strong>
      </div>
      <Link to={`${base}/categorie`} className="bouton principal large">
        ＋ Ajouter un travail
      </Link>

      <h2 className="sous-titre">Travaux</h2>
      {piece.travaux.length === 0 && <p className="vide">Aucun travail dans cette pièce.</p>}
      <ul className="liste">
        {piece.travaux.map((t) => {
          const fiche = trouverFiche(t.categorie)
          const premiereInfo = resultatTravail(t, etat.pertes).infos[0]
          return (
            <li key={t.id} className="carte">
              <Link to={`${base}/travail/${t.id}`} className="carte-lien">
                <strong>
                  {fiche && <IconeCategorie nom={fiche.icone} taille={24} />} {fiche?.nom ?? 'Travail'}
                </strong>
                <small>
                  {premiereInfo ? `${premiereInfo.label} : ${fmtNombre(premiereInfo.valeur, 2)} ${premiereInfo.unite ?? ''} · ` : ''}
                  {fmtEuro(devisTravail(t, etat.pertes, prixMap).total)}
                </small>
              </Link>
              <button
                className="bouton danger petit"
                aria-label="Supprimer ce travail"
                onClick={() => {
                  if (window.confirm('Supprimer ce travail ?')) supprimerTravail(chantier.id, piece.id, t.id)
                }}
              >
                🗑
              </button>
            </li>
          )
        })}
      </ul>
    </Page>
  )
}

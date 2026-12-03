import { prixDuChantier } from '../calculs/versions'
import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Hammer, Minus, Plus, Ruler, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import { Page, Introuvable } from '../ui/Page'
import { BandeTotal, FeuilleBasse, Pastille, Recherche, Vide } from '../ui/Composants'
import { devisTravail, resultatTravail, totalPiece } from '../calculs/chantier'
import { FICHES, GROUPES_FICHES, trouverFiche } from '../calculs'
import type { Fiche } from '../calculs/commun'
import { IconeCategorie } from '../components/icones'
import { fmtEuro, fmtNombre, normaliser } from '../calculs/format'
import { DIMENSIONS_VIDES, contourPiece, deriverPiece, modeForme, type Dimensions, type Point } from '../calculs/piece'
import { ChoixForme, FormePrete, MurParMur, PlanPiece, changerMode } from '../ui/DessinPiece'
import { ChampNombre } from '../ui/Champs'
import { Photos } from '../ui/Photos'

/** Petit plan de la pièce à l'échelle (contour connu) */
function MiniPlan({ points }: { points: Point[] }) {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const k = 44 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 0.1)
  const ox = (48 - (Math.max(...xs) - Math.min(...xs)) * k) / 2
  const oy = (48 - (Math.max(...ys) - Math.min(...ys)) * k) / 2
  return (
    <svg className="plan" viewBox="0 0 48 48" aria-hidden="true">
      <polygon points={points.map(([x, y]) => `${(ox + (x - Math.min(...xs)) * k).toFixed(1)},${(48 - oy - (y - Math.min(...ys)) * k).toFixed(1)}`).join(' ')} />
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

function Compteur({ value, onChange, nom }: { value: number; onChange: (v: number) => void; nom: string }) {
  return (
    <div className="pas">
      <button type="button" onClick={() => onChange(Math.max(0, value - 1))} aria-label={`Une ${nom} de moins`}>
        <Minus />
      </button>
      <span aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} aria-label={`Une ${nom} de plus`}>
        <Plus />
      </button>
    </div>
  )
}

function DimensionsPiece({ dims, onChange }: { dims: Dimensions; onChange: (d: Dimensions) => void }) {
  const d = dims
  const set = (p: Partial<Dimensions>) => onChange({ ...d, ...p })
  const der = deriverPiece(d)
  const vide = der.surfaceSol === null && der.perimetre === null && der.hauteur === null
  const [ouvert, setOuvert] = useState(vide)
  const mode = modeForme(d)
  const contour = contourPiece(d)
  const resume = [
    der.surfaceSol !== null && `${fmtNombre(der.surfaceSol, 1)} m²`,
    der.perimetre !== null && `${fmtNombre(der.perimetre, 1)} m de mur`,
  ].filter(Boolean)
  return (
    <details
      className="dims"
      open={ouvert}
      // en React, onToggle remonte depuis les <details> internes : on ne garde que le nôtre
      onToggle={(ev) => ev.target === ev.currentTarget && setOuvert(ev.currentTarget.open)}
    >
      <summary>
        {contour ? (
          <MiniPlan points={contour} />
        ) : (
          <span className="plan vide-plan">
            <Ruler />
          </span>
        )}
        <span className="dims-resume">
          <strong>{resume.length ? resume.join(' · ') : 'Dimensions de la pièce'}</strong>
          <small>
            {vide
              ? 'À saisir une fois : les travaux s’en servent'
              : `Hauteur ${der.hauteur ? fmtNombre(der.hauteur, 2) + ' m' : 'à saisir'} · toucher pour modifier`}
          </small>
        </span>
      </summary>
      <ChoixForme mode={mode} onChange={(m) => onChange(changerMode(d, m))} />
      {mode === 'rectangle' && contour && <PlanPiece points={contour} />}
      {(mode === 'L' || mode === 'U' || mode === 'T') && (
        <FormePrete
          type={mode}
          cotes={d.forme?.cotes?.[mode] ?? []}
          onChange={(c) => set({ forme: { ...d.forme!, cotes: { ...d.forme?.cotes, [mode]: c } } })}
        />
      )}
      {mode === 'murs' && <MurParMur murs={d.forme?.murs ?? []} onChange={(m) => set({ forme: { ...d.forme!, murs: m } })} />}
      {mode === 'libre' && <p className="aide">En secours, si aucune forme ne convient : surface au sol et tour de la pièce mesurés à part.</p>}
      <div className="mesures">
        {mode === 'libre' && (
          <>
            <Mesure label="Surface" unite="m²" value={d.surfaceSol} onChange={(v) => set({ surfaceSol: v })} />
            <Mesure label="Tour" unite="m" value={d.perimetre} onChange={(v) => set({ perimetre: v })} />
          </>
        )}
        {mode === 'rectangle' && (
          <>
            <Mesure label="Longueur" unite="m" value={d.longueur} onChange={(v) => set({ longueur: v })} />
            <Mesure label="Largeur" unite="m" value={d.largeur} onChange={(v) => set({ largeur: v })} />
          </>
        )}
        <Mesure label="Hauteur" unite="m" value={d.hauteur} onChange={(v) => set({ hauteur: v })} />
      </div>
      <details className="options">
        <summary>Portes et fenêtres{d.portes + d.fenetres > 0 ? ` (${d.portes + d.fenetres})` : ''}</summary>
        <div className="groupe">
          {(
            [
              ['Porte', 'porte', 'portes', 'surfPorte'],
              ['Fenêtre', 'fenêtre', 'fenetres', 'surfFenetre'],
            ] as const
          ).map(([titre, nom, n, s]) => (
            <div key={n} className="ouverture">
              <div className="nom">
                {titre}
                <span className="surf">
                  <ChampNombre label={`Surface d'une ${nom}, en m²`} value={d[s]} onChange={(v) => set({ [s]: v ?? 0 })} /> m² chacune
                </span>
              </div>
              <Compteur nom={nom} value={d[n]} onChange={(v) => set({ [n]: v })} />
            </div>
          ))}
        </div>
      </details>
    </details>
  )
}

/** Contenu de la feuille « Ajouter un travail » : recherche, puis familles repliées. */
/** Choix d'une fiche par famille ou par recherche ; `lien` donne l'adresse de chaque fiche */
export function ChoixTravail({ lien }: { lien: (ficheId: string) => string }) {
  const [recherche, setRecherche] = useState('')
  const q = normaliser(recherche.trim())
  const tuiles = (fiches: Fiche[]) => (
    <div className="tuiles">
      {fiches.map((f) => (
        <Link key={f.id} to={lien(f.id)} className="tuile" replace state={{ depuisFeuille: true }}>
          <IconeCategorie nom={f.icone} taille={40} />
          <span>{f.nom}</span>
        </Link>
      ))}
    </div>
  )
  const trouvees = FICHES.filter((f) => normaliser(f.nom).includes(q))
  return (
    <>
      <Recherche valeur={recherche} onChange={setRecherche} placeholder="Chercher : peinture, carrelage…" />
      {q !== '' &&
        (trouvees.length > 0 ? tuiles(trouvees) : <p className="note">Aucun travail ne porte ce nom. Essayez un autre mot, ou parcourez les familles.</p>)}
      {q === '' &&
        GROUPES_FICHES.map((g) => {
          const fiches = FICHES.filter((f) => f.groupe === g.id)
          if (fiches.length === 0) return null
          return (
            <details key={g.id} className="famille-menu">
              <summary>
                <IconeCategorie nom={fiches[0].icone} taille={32} />
                {g.nom} <span className="nb">{fiches.length}</span>
              </summary>
              {tuiles(fiches)}
            </details>
          )
        })}
    </>
  )
}

export function PiecePage() {
  const { cid, pid } = useParams()
  const { etat, prixMap, supprimerTravail, modifierDimensions } = useStore()
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const location = useLocation()
  const chantier = etat.chantiers.find((c) => c.id === cid)
  const piece = chantier?.pieces.find((p) => p.id === pid)
  if (!chantier || !piece) return <Introuvable quoi="Cette pièce" />
  const base = `/chantier/${chantier.id}/piece/${piece.id}`
  const ouvrir = () => setParams({ ajout: '1' }, { state: { feuille: true } })
  // ouverte depuis cet écran : le retour du téléphone la ferme ; sinon on retire le paramètre
  const fermer = () => (location.state?.feuille ? nav(-1) : setParams({}, { replace: true }))
  const boutonAjout = (
    <button className="bouton principal large" onClick={ouvrir}>
      <Plus /> Ajouter un travail
    </button>
  )

  return (
    <Page titre={piece.nom} retour={`/chantier/${chantier.id}`} pied={piece.travaux.length > 0 ? boutonAjout : undefined}>
      <DimensionsPiece dims={{ ...DIMENSIONS_VIDES, ...piece.dims }} onChange={(d) => modifierDimensions(chantier.id, piece.id, d)} />
      <BandeTotal libelle="Cette pièce, TTC" total={totalPiece(piece, etat.pertes, prixDuChantier(chantier, prixMap))} cid={chantier.id} />

      <h2 className="titre-section">Travaux</h2>
      {piece.travaux.length === 0 ? (
        <Vide icone={Hammer} titre="Aucun travail dans cette pièce" texte="Choisissez un travail (peinture, sol, placo…) : l’appli calcule ce qu’il faut acheter.">
          {boutonAjout}
        </Vide>
      ) : (
        <>
          <ul className="liste">
            {piece.travaux.map((t) => {
              const fiche = trouverFiche(t.categorie)
              const info = resultatTravail(t, etat.pertes).infos[0]
              return (
                <li key={t.id} className="carte">
                  <Link to={`${base}/travail/${t.id}`} className="carte-lien">
                    <span className="vignette">{fiche && <IconeCategorie nom={fiche.icone} taille={30} />}</span>
                    <span className="textes">
                      <strong>{fiche?.nom ?? 'Travail'}</strong>
                      {t.termine && <Pastille ton="ok">Terminé</Pastille>}
                      {info && (
                        <small>
                          {info.label} : <span className="insecable">{fmtNombre(info.valeur, 2)} {info.unite ?? ''}</span>
                        </small>
                      )}
                    </span>
                    <span className="montant">{fmtEuro(devisTravail(t, etat.pertes, prixDuChantier(chantier, prixMap)).total)}</span>
                  </Link>
                  <button
                    className="bouton icone danger"
                    aria-label={`Supprimer ${fiche?.nom ?? 'ce travail'}`}
                    onClick={() => {
                      if (window.confirm(`Supprimer « ${fiche?.nom ?? 'ce travail'} » de cette pièce ?`)) supprimerTravail(chantier.id, piece.id, t.id)
                    }}
                  >
                    <Trash2 size={22} />
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}

      <Photos cid={chantier.id} pid={piece.id} titre="Photos de la pièce" />

      <FeuilleBasse titre="Ajouter un travail" ouvert={params.has('ajout')} onFermer={fermer}>
        <ChoixTravail lien={(id) => `${base}/nouveau/${id}`} />
      </FeuilleBasse>
    </Page>
  )
}

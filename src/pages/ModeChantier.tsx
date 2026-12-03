// Mode chantier : un travail en grands caractères, à lire sur place (aucune saisie de calcul), écran gardé allumé.
import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Check, RotateCcw, ShieldAlert, TriangleAlert, X } from 'lucide-react'
import { prixDuChantier } from '../calculs/versions'
import { useStore } from '../store'
import { Introuvable } from '../ui/Page'
import { Pastille } from '../ui/Composants'
import { Photos } from '../ui/Photos'
import { ListeOutils } from '../ui/Outils'
import { trouverFiche } from '../calculs'
import { devisTravail, resultatTravail } from '../calculs/chantier'
import { fiabiliteDe, NIVEAUX } from '../calculs/fiabilite'
import { outilsDeFiche } from '../calculs/outils'
import { fmtNombre } from '../calculs/format'

/** Garde l'écran allumé (Wake Lock) tant que l'écran est affiché ; navigateur sans Wake Lock ou refus : rien */
function useEcranAllume() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return
    let verrou: WakeLockSentinel | null = null
    let fini = false
    const demander = async () => {
      try {
        const v = await navigator.wakeLock.request('screen')
        if (fini) v.release()
        else verrou = v
      } catch {
        // refusé (batterie faible, onglet caché…) : l'écran s'éteint normalement
      }
    }
    // le verrou tombe quand l'appli passe en arrière-plan : on le redemande au retour
    const auRetour = () => {
      if (document.visibilityState === 'visible') demander()
    }
    demander()
    document.addEventListener('visibilitychange', auRetour)
    return () => {
      fini = true
      document.removeEventListener('visibilitychange', auRetour)
      verrou?.release()
    }
  }, [])
}

export function ModeChantier() {
  const { cid, pid, tid } = useParams()
  const { etat, prixMap, basculerTermine } = useStore()
  const nav = useNavigate()
  const chantier = etat.chantiers.find((c) => c.id === cid)
  const piece = chantier?.pieces.find((p) => p.id === pid)
  const travail = piece?.travaux.find((t) => t.id === tid)
  const fiche = travail ? trouverFiche(travail.categorie) : undefined
  const retour = `/chantier/${cid}/piece/${pid}/travail/${tid}`
  useEcranAllume()
  // sortie en un geste : la croix, le retour du téléphone, ou Échap
  useEffect(() => {
    const touche = (ev: KeyboardEvent) => ev.key === 'Escape' && nav(retour)
    document.addEventListener('keydown', touche)
    return () => document.removeEventListener('keydown', touche)
  }, [nav, retour])
  if (!chantier || !piece || !travail || !fiche) return <Introuvable quoi="Ce travail" />

  const res = resultatTravail(travail, etat.pertes)
  const devis = devisTravail(travail, etat.pertes, prixDuChantier(chantier, prixMap))
  const fiabilite = fiabiliteDe(fiche.id)
  const niveau = NIVEAUX[fiabilite.niveau]
  const mesures = fiche.champs.flatMap((c) => {
    const v = travail.entrees[c.id]
    return c.type === 'nombre' && typeof v === 'number' && Number.isFinite(v) ? [{ label: c.label, valeur: `${fmtNombre(v, 2)} ${c.unite ?? ''}`.trim() }] : []
  })
  const lignes = devis.familles.flatMap((f) => f.lignes)
  const outils = outilsDeFiche(fiche.id)

  return (
    <div className="app mode-chantier">
      <header className="entete">
        <Link to={retour} className="bouton icone" aria-label="Quitter le mode chantier">
          <X size={32} />
        </Link>
        <h1>{fiche.nom}</h1>
      </header>
      <main className="contenu">
        <p className="mc-lieu">
          {piece.nom} · {chantier.nom}
        </p>
        {travail.termine && (
          <Pastille ton="ok">
            <Check size={18} /> Terminé
          </Pastille>
        )}

        {(fiabilite.niveau !== 'courant' || res.avertissements.length > 0) && (
          <section className="mc-bloc" aria-label="Attention">
            {fiabilite.niveau !== 'courant' && (
              <p className="alerte">
                <ShieldAlert size={24} />
                <span>
                  <strong>{niveau.titre}</strong> : {niveau.texte}
                  {fiabilite.precision ? ` ${fiabilite.precision}` : ''}
                </span>
              </p>
            )}
            {res.avertissements.map((a) => (
              <p key={a} className="alerte">
                <TriangleAlert size={24} /> <span>{a}</span>
              </p>
            ))}
          </section>
        )}

        {mesures.length > 0 && (
          <section className="mc-bloc">
            <h2>Dimensions</h2>
            <dl className="mc-liste">
              {mesures.map((m) => (
                <div key={m.label}>
                  <dt>{m.label}</dt>
                  <dd>{m.valeur}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <section className="mc-bloc">
          <h2>À poser</h2>
          <dl className="mc-liste">
            {res.infos.map((i) => (
              <div key={i.cle}>
                <dt>{i.label}</dt>
                <dd>{`${fmtNombre(i.valeur, 2)} ${i.unite ?? ''}`.trim()}</dd>
              </div>
            ))}
            {lignes.map((l) => (
              <div key={l.cle}>
                <dt>{l.nom}</dt>
                <dd>
                  {fmtNombre(l.quantite, 1)} <small>{l.unite}</small>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mc-bloc">
          <h2>Outils</h2>
          <ListeOutils outils={outils.outils} />
          {!outils.source && <p className="note">Liste indicative.</p>}
        </section>

        {(res.notes ?? []).length > 0 && (
          <section className="mc-bloc">
            <h2>Notes</h2>
            <ul className="mc-notes">
              {(res.notes ?? []).map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </section>
        )}

        <Photos cid={chantier.id} pid={piece.id} tid={travail.id} titre="Photos du travail" />

        <button className={travail.termine ? 'bouton large' : 'bouton principal large'} onClick={() => basculerTermine(chantier.id, piece.id, travail.id)}>
          {travail.termine ? (
            <>
              <RotateCcw /> Reprendre ce travail
            </>
          ) : (
            <>
              <Check /> Travail terminé
            </>
          )}
        </button>
      </main>
    </div>
  )
}

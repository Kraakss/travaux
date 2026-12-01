import { prixDuChantier } from '../calculs/versions'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check, ListChecks, RotateCcw, Share2, ShoppingCart, TriangleAlert } from 'lucide-react'
import { texteCourses } from '../calculs/texte'
import { partagerTexte } from '../ui/partage'
import { Vide } from '../ui/Composants'
import { ChampNombre } from '../ui/Champs'
import { useStore } from '../store'
import { Page, Introuvable } from '../ui/Page'
import { devisGlobal, resteAAcheter, resumeCourses } from '../calculs/chantier'
import { fmtEuro, fmtNombre } from '../calculs/format'
import { prixACompleter } from '../calculs/devis'

export function CoursesPage() {
  const { cid } = useParams()
  const { etat, prixMap, basculerCoche, decocherTout, setPaye, setStock } = useStore()
  const chantier = etat.chantiers.find((c) => c.id === cid)
  const devis = useMemo(() => (chantier ? devisGlobal(chantier, etat.pertes, prixDuChantier(chantier, prixMap)) : null), [chantier, etat.pertes, prixMap])
  const [avecPrix, setAvecPrix] = useState(false)
  const [message, setMessage] = useState('')
  if (!chantier || !devis) return <Introuvable quoi="Ce chantier" />

  const coches = new Set(chantier.coches ?? [])
  const lignes = devis.familles.flatMap((f) => f.lignes)
  const resume = resumeCourses(lignes, chantier)
  const nbCoches = lignes.filter((l) => coches.has(l.cle)).length
  const payes = chantier.payes ?? {}
  const stock = chantier.stock ?? {}
  // ligne terminée : cochée, ou entièrement couverte par le stock
  const finie = (l: (typeof lignes)[number]) => coches.has(l.cle) || resteAAcheter(l.quantite, stock[l.cle]) === 0
  const totalPaye = lignes.reduce((s, l) => s + (coches.has(l.cle) ? (payes[l.cle] ?? 0) : 0), 0)
  const partager = async () => {
    const issue = await partagerTexte(`Liste de courses – ${chantier.nom}`, texteCourses(chantier.nom, lignes, chantier, avecPrix))
    if (issue === 'partage' || issue === 'annule') return
    setMessage(issue === 'copie' ? 'Liste copiée : collez-la dans un message.' : 'Copie impossible sur ce téléphone.')
    window.setTimeout(() => setMessage(''), 3500)
  }

  return (
    <Page titre="Liste de courses" retour={`/chantier/${chantier.id}`}>
      {lignes.length === 0 ? (
        <Vide icone={ShoppingCart} titre="Rien à acheter pour l’instant" texte="Ajoutez des travaux dans les pièces : la liste se remplit toute seule.">
          <Link to={`/chantier/${chantier.id}`} className="bouton principal">
            Voir les pièces
          </Link>
        </Vide>
      ) : (
        <div className="bande-total">
          <div className="ligne">
            <span>
              Reste à acheter : {resume.restants} article{resume.restants > 1 ? 's' : ''} sur {resume.total}
            </span>
            <strong>{fmtEuro(resume.montant)}</strong>
          </div>
          {totalPaye > 0 && (
            <div className="ligne">
              <span>Prix payés notés</span>
              <span>{fmtEuro(totalPaye)}</span>
            </div>
          )}
        </div>
      )}

      {lignes.length > 0 && (
        <>
          <Link to={`/chantier/${chantier.id}/magasin`} className="bouton large">
            <ListChecks /> Avant d’aller au magasin
          </Link>
          <div className="formulaire partage-liste">
            <label className="champ interrupteur">
              <span className="etiquette">Inclure les prix</span>
              <input type="checkbox" checked={avecPrix} onChange={(ev) => setAvecPrix(ev.target.checked)} />
              <span className="glissiere" aria-hidden="true" />
            </label>
            <button className="bouton large" onClick={partager}>
              <Share2 /> Partager la liste
            </button>
            <p className="note">Seulement ce qui reste à acheter, stock déduit. Le texte part par l’appli que vous choisissez.</p>
          </div>
          {message && (
            <p className="message" role="status">
              <Check size={20} /> {message}
            </p>
          )}
        </>
      )}

      {prixACompleter(devis) > 0 && (
        <p className="alerte" role="status">
          <TriangleAlert size={20} />
          <span>
            Devis incomplet : {prixACompleter(devis)} prix à compléter. <Link to="/prix/verifier">Prix à vérifier</Link>
          </span>
        </p>
      )}

      {devis.familles.map((f) => {
        const faits = f.lignes.filter(finie).length
        return (
          <details key={f.famille} className="famille-menu" open={faits < f.lignes.length}>
            <summary>
              {f.nom}{' '}
              <span className="nb">
                {faits}/{f.lignes.length}
              </span>
            </summary>
            <ul className="courses">
              {f.lignes.map((l) => {
                const enStock = stock[l.cle] ?? 0
                const reste = resteAAcheter(l.quantite, enStock)
                return (
                <li key={l.cle}>
                  <label className={finie(l) ? 'course fait' : 'course'}>
                    <input type="checkbox" checked={coches.has(l.cle)} onChange={() => basculerCoche(chantier.id, l.cle)} />
                    <span className="quoi">
                      <span>
                        <strong>{fmtNombre(reste, 1)}</strong> × {l.nom}
                      </span>
                      <small>
                        {l.unite}
                        {enStock > 0 && ` · besoin ${fmtNombre(l.quantite, 1)}, ${fmtNombre(Math.min(enStock, l.quantite), 1)} déjà en stock`}
                      </small>
                    </span>
                    <span className="num">{fmtEuro(reste * l.prixUnitaire)}</span>
                  </label>
                  {!coches.has(l.cle) && (
                    <details className="stock" open={enStock > 0}>
                      <summary>Déjà en stock ?</summary>
                      <label className="paye">
                        <span className="note">Quantité que vous avez déjà ({l.unite})</span>
                        <span className="avec-unite">
                          <ChampNombre value={stock[l.cle] ?? null} placeholder="0" onChange={(v) => setStock(chantier.id, l.cle, v)} />
                        </span>
                      </label>
                    </details>
                  )}
                  {coches.has(l.cle) && (
                    <label className="paye">
                      <span className="note">Prix payé (facultatif)</span>
                      <span className="avec-unite">
                        <ChampNombre value={payes[l.cle] ?? null} placeholder={String(l.total).replace('.', ',')} onChange={(v) => setPaye(chantier.id, l.cle, v)} />
                        <span>€</span>
                      </span>
                    </label>
                  )}
                </li>
                )
              })}
            </ul>
          </details>
        )
      })}

      <button
        className="bouton large"
        hidden={nbCoches === 0}
        onClick={() => {
          if (window.confirm('Tout décocher ?')) decocherTout(chantier.id)
        }}
      >
        <RotateCcw /> Tout décocher
      </button>
    </Page>
  )
}

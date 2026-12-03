import { prixDuChantier } from '../calculs/versions'
import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Check, ListChecks, Plus, RotateCcw, Share2, ShoppingCart, Trash2, TriangleAlert } from 'lucide-react'
import { texteCourses } from '../calculs/texte'
import { partagerTexte } from '../ui/partage'
import { FeuilleBasse, Jauge, OngletsChantier, Vide } from '../ui/Composants'
import { ChampNombre } from '../ui/Champs'
import { useStore } from '../store'
import { Page, Introuvable } from '../ui/Page'
import { achatCoche, bilanDepenses, devisGlobal, resteAAcheter, resumeCourses, type Chantier } from '../calculs/chantier'
import { fmtEuro, fmtNombre } from '../calculs/format'
import { prixACompleter } from '../calculs/devis'
import { outilsChantier } from '../calculs/outils'

const aujourdhui = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const MAGASINS = ['Brico Dépôt', 'Leroy Merlin', 'Castorama']

/** Autre achat (hors liste de courses) : le montant d'abord, le reste est pré-rempli ou facultatif. */
function AjoutDepense({ chantier, onFin }: { chantier: Chantier; onFin: () => void }) {
  const { ajouterDepense } = useStore()
  const dernier = chantier.depenses?.[0]
  const [montant, setMontant] = useState<number | null>(null)
  const [libelle, setLibelle] = useState('')
  const [magasin, setMagasin] = useState(dernier?.magasin ?? 'Brico Dépôt')
  const [date, setDate] = useState(aujourdhui())
  const [pieceId, setPieceId] = useState('')
  const [erreur, setErreur] = useState('')
  const magasins = [...new Set([...(chantier.depenses ?? []).map((d) => d.magasin).filter(Boolean), ...MAGASINS])]

  return (
    <form
      className="formulaire sans-cadre"
      onSubmit={(ev) => {
        ev.preventDefault()
        if (!montant || montant <= 0) return setErreur('Indiquez le montant payé, en euros TTC.')
        ajouterDepense(chantier.id, {
          date: date || aujourdhui(),
          libelle: libelle.trim() || 'Achat',
          magasin: magasin.trim(),
          montant: Math.round(montant * 100) / 100,
          ...(pieceId ? { pieceId } : {}),
        })
        onFin()
      }}
    >
      <label className="champ">
        <span className="etiquette">Montant payé TTC</span>
        <span className="avec-unite">
          <ChampNombre value={montant} onChange={setMontant} autoFocus />
          <span>€</span>
        </span>
      </label>
      <label className="champ">
        <span className="etiquette">Quoi</span>
        <input type="text" value={libelle} onChange={(ev) => setLibelle(ev.target.value)} placeholder="ex. Carrelage, colle, outils…" maxLength={80} />
      </label>
      <div className="deux-champs">
        <label className="champ">
          <span className="etiquette">Magasin</span>
          <input type="text" list="magasins" value={magasin} onChange={(ev) => setMagasin(ev.target.value)} maxLength={40} />
          <datalist id="magasins">
            {magasins.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </label>
        <label className="champ">
          <span className="etiquette">Date</span>
          <input type="date" value={date} onChange={(ev) => setDate(ev.target.value)} />
        </label>
      </div>
      <label className="champ">
        <span className="etiquette">Pièce (facultatif)</span>
        <select value={pieceId} onChange={(ev) => setPieceId(ev.target.value)}>
          <option value="">Tout le chantier</option>
          {chantier.pieces.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nom}
            </option>
          ))}
        </select>
      </label>
      {erreur && (
        <p className="alerte" role="alert">
          {erreur}
        </p>
      )}
      <button type="submit" className="bouton principal large">
        <Check /> Enregistrer la dépense
      </button>
    </form>
  )
}

export function CoursesPage() {
  const { cid } = useParams()
  const { etat, prixMap, basculerCoche, decocherTout, setPaye, setStock, supprimerDepense, basculerOutil } = useStore()
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const location = useLocation()
  const chantier = etat.chantiers.find((c) => c.id === cid)
  const prixChantier = chantier ? prixDuChantier(chantier, prixMap) : null
  const devis = useMemo(() => (chantier && prixChantier ? devisGlobal(chantier, etat.pertes, prixChantier) : null), [chantier, etat.pertes, prixChantier])
  const bilan = useMemo(() => (chantier && prixChantier ? bilanDepenses(chantier, etat.pertes, prixChantier) : null), [chantier, etat.pertes, prixChantier])
  const [avecPrix, setAvecPrix] = useState(false)
  const [message, setMessage] = useState('')
  if (!chantier || !devis || !bilan) return <Introuvable quoi="Ce chantier" />

  const coches = new Set(chantier.coches ?? [])
  const lignes = devis.familles.flatMap((f) => f.lignes)
  const resume = resumeCourses(lignes, chantier)
  const nbCoches = lignes.filter((l) => coches.has(l.cle)).length
  const payes = chantier.payes ?? {}
  const stock = chantier.stock ?? {}
  // ligne terminée : cochée, ou entièrement couverte par le stock
  const finie = (l: (typeof lignes)[number]) => coches.has(l.cle) || resteAAcheter(l.quantite, stock[l.cle]) === 0
  const depenses = [...(chantier.depenses ?? [])].sort((a, b) => b.date.localeCompare(a.date))
  const nomPiece = (id?: string) => chantier.pieces.find((p) => p.id === id)?.nom
  const outils = outilsChantier(chantier)
  const possedes = new Set(chantier.outilsPossedes ?? [])
  const parPiece = [...bilan.pieces.filter((l) => l.prevu || l.depense), ...(bilan.horsPiece.depense > 0 ? [bilan.horsPiece] : [])]
  const ouvrir = () => setParams({ ajout: '1' }, { state: { feuille: true } })
  const fermer = () => (location.state?.feuille ? nav(-1) : setParams({}, { replace: true }))
  const partager = async () => {
    const issue = await partagerTexte(`Liste de courses – ${chantier.nom}`, texteCourses(chantier.nom, lignes, chantier, avecPrix))
    if (issue === 'partage' || issue === 'annule') return
    setMessage(issue === 'copie' ? 'Liste copiée : collez-la dans un message.' : 'Copie impossible sur ce téléphone.')
    window.setTimeout(() => setMessage(''), 3500)
  }

  return (
    <Page titre="Liste de courses" retour={`/chantier/${chantier.id}`}>
      <OngletsChantier cid={chantier.id} />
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
          <div className="ligne secondaire">
            <span>Dépensé{bilan.courses.nbEstimes > 0 ? ' (≈ prix estimés compris)' : ''}</span>
            <span className="fort">
              {bilan.courses.nbEstimes > 0 ? '≈ ' : ''}
              {fmtEuro(bilan.total.depense)}
            </span>
          </div>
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
                const coche = coches.has(l.cle)
                // coché : le prix payé noté compte, sinon le prix estimé (« ≈ ») ; décoché : rien n'est compté
                const achat = coche ? achatCoche(l, chantier) : null
                return (
                <li key={l.cle}>
                  <label className={finie(l) ? 'course fait' : 'course'}>
                    <input type="checkbox" checked={coche} onChange={() => basculerCoche(chantier.id, l.cle)} />
                    <span className="quoi">
                      <span>
                        <strong>{fmtNombre(reste, 1)}</strong> × {l.nom}
                      </span>
                      <small>
                        {l.unite}
                        {enStock > 0 && ` · besoin ${fmtNombre(l.quantite, 1)}, ${fmtNombre(Math.min(enStock, l.quantite), 1)} déjà en stock`}
                      </small>
                    </span>
                    <span className="num">{achat ? `${achat.estime ? '≈ ' : ''}${fmtEuro(achat.montant)}` : fmtEuro(reste * l.prixUnitaire)}</span>
                  </label>
                  {!coche && (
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
                  {coche && (
                    <label className="paye">
                      <span className="note">Prix payé (sinon, le prix estimé compte)</span>
                      <span className="avec-unite">
                        <ChampNombre
                          value={payes[l.cle] ?? null}
                          placeholder={fmtNombre(achatCoche(l, { stock }).montant, 2)}
                          onChange={(v) => setPaye(chantier.id, l.cle, v)}
                        />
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

      {outils.length > 0 && (
        <details className="famille-menu outils-chantier" open>
          <summary>
            Outils{' '}
            <span className="nb">
              {outils.filter((o) => possedes.has(o.nom)).length}/{outils.length}
            </span>
          </summary>
          <p className="note">Outils de pose de tout le chantier, sans prix. Cochez ceux que vous avez déjà.</p>
          <ul className="courses">
            {outils.map((o) => (
              <li key={o.nom}>
                <label className={possedes.has(o.nom) ? 'course fait' : 'course'}>
                  <input type="checkbox" checked={possedes.has(o.nom)} onChange={() => basculerOutil(chantier.id, o.nom)} />
                  <span className="quoi">
                    <span>{o.nom}</span>
                    <small>Pour : {o.fiches.join(', ')}</small>
                  </span>
                  <span className="num">J’ai déjà</span>
                </label>
              </li>
            ))}
          </ul>
        </details>
      )}

      <h2 className="titre-section">Autres achats</h2>
      <button className="bouton large" onClick={ouvrir}>
        <Plus /> Ajouter un autre achat
      </button>
      {depenses.length === 0 ? (
        <p className="note">Outils, achats hors liste, ticket de caisse : notez-les ici, ils comptent dans le dépensé.</p>
      ) : (
        <ul className="liste">
          {depenses.map((d) => (
            <li key={d.id} className="carte">
              <div className="carte-lien">
                <span className="textes">
                  <strong>{d.libelle}</strong>
                  <small>
                    {[d.magasin, new Date(`${d.date}T12:00`).toLocaleDateString('fr-FR'), nomPiece(d.pieceId)].filter(Boolean).join(' · ')}
                  </small>
                </span>
                <span className="montant">{fmtEuro(d.montant)}</span>
              </div>
              <button
                className="bouton icone danger"
                aria-label={`Supprimer la dépense ${d.libelle}`}
                onClick={() => {
                  if (window.confirm(`Supprimer « ${d.libelle} » (${fmtEuro(d.montant)}) ?`)) supprimerDepense(chantier.id, d.id)
                }}
              >
                <Trash2 size={22} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {parPiece.length > 0 && (
        <details className="famille-menu par-piece">
          <summary>Par pièce</summary>
          <div className="groupe">
            {parPiece.map((l) => (
              <div key={l.id || 'hors'} className="ligne-bilan">
                <strong className="nom">{l.nom}</strong>
                {l.prevu !== null ? (
                  <Jauge prevu={l.prevu} depense={l.depense} />
                ) : (
                  <span className="note">{fmtEuro(l.depense)} dépensés : autres achats sans pièce et articles cochés de la liste.</span>
                )}
              </div>
            ))}
          </div>
        </details>
      )}

      <FeuilleBasse titre="Autre achat" ouvert={params.has('ajout')} onFermer={fermer}>
        <AjoutDepense chantier={chantier} onFin={fermer} />
      </FeuilleBasse>
    </Page>
  )
}

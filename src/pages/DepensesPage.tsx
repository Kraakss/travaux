import { prixDuChantier } from '../calculs/versions'
import { useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Check, Plus, Receipt, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import { Page, Introuvable } from '../ui/Page'
import { FeuilleBasse, Jauge, OngletsChantier, Vide } from '../ui/Composants'
import { ChampNombre } from '../ui/Champs'
import { bilanDepenses, type Chantier } from '../calculs/chantier'
import { fmtEuro, fmtNombre } from '../calculs/format'

const aujourdhui = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const MAGASINS = ['Brico Dépôt', 'Leroy Merlin', 'Castorama']

/** Ajout rapide : le montant d'abord, le reste est pré-rempli ou facultatif. */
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

export function DepensesPage() {
  const { cid } = useParams()
  const { etat, prixMap, supprimerDepense } = useStore()
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const location = useLocation()
  const chantier = etat.chantiers.find((c) => c.id === cid)
  const bilan = useMemo(() => (chantier ? bilanDepenses(chantier, etat.pertes, prixDuChantier(chantier, prixMap)) : null), [chantier, etat.pertes, prixMap])
  if (!chantier || !bilan) return <Introuvable quoi="Ce chantier" />
  const depenses = [...(chantier.depenses ?? [])].sort((a, b) => b.date.localeCompare(a.date))
  const ouvrir = () => setParams({ ajout: '1' }, { state: { feuille: true } })
  const fermer = () => (location.state?.feuille ? nav(-1) : setParams({}, { replace: true }))
  const nomPiece = (id?: string) => chantier.pieces.find((p) => p.id === id)?.nom
  const lignes = [...bilan.pieces.filter((l) => l.prevu || l.depense), ...(bilan.horsPiece.depense > 0 ? [bilan.horsPiece] : [])]
  const vide = bilan.total.depense === 0 && depenses.length === 0
  const bouton = (
    <button className="bouton principal large" onClick={ouvrir}>
      <Plus /> Ajouter une dépense
    </button>
  )

  return (
    <Page titre={chantier.nom} retour="/">
      <OngletsChantier cid={chantier.id} />
      {vide ? (
        <Vide icone={Receipt} titre="Aucune dépense pour l’instant" texte="Notez chaque achat (ticket de caisse) : l’appli le compare au devis, pièce par pièce.">
          {bouton}
        </Vide>
      ) : (
        <>
          <section className="bilan" aria-label="Prévu et dépensé">
            <Jauge prevu={bilan.total.prevu} depense={bilan.total.depense} grande />
            {bilan.totaux.pourcent > 0 && (
              <p className="note">
                Prévu : matériaux {fmtEuro(bilan.totaux.materiaux)} + marge pour imprévus ({fmtNombre(bilan.totaux.pourcent, 1)} %){' '}
                {fmtEuro(bilan.totaux.marge)}.
              </p>
            )}
          </section>
          {bouton}

          <h2 className="titre-section">Par pièce</h2>
          <div className="formulaire">
            {lignes.map((l) => (
              <div key={l.id || 'hors'} className="ligne-bilan">
                <strong className="nom">{l.nom}</strong>
                {l.prevu !== null ? (
                  <Jauge prevu={l.prevu} depense={l.depense} />
                ) : (
                  <span className="note">
                    {fmtEuro(l.depense)} dépensés : achats sans pièce et prix payés dans la liste de courses.
                  </span>
                )}
              </div>
            ))}
          </div>

          <h2 className="titre-section">Achats notés</h2>
          {depenses.length === 0 && <p className="note">Seuls les prix payés de la liste de courses sont comptés pour l’instant.</p>}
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
        </>
      )}
      <FeuilleBasse titre="Nouvelle dépense" ouvert={params.has('ajout')} onFermer={fermer}>
        <AjoutDepense chantier={chantier} onFin={fermer} />
      </FeuilleBasse>
    </Page>
  )
}

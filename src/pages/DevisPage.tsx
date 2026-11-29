import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check, ClipboardList, Printer, Share2, ShoppingCart } from 'lucide-react'
import { Vide } from '../ui/Composants'
import { useStore } from '../store'
import { Page, Introuvable } from '../ui/Page'
import { devisGlobal, totalPiece } from '../calculs/chantier'
import { fmtEuro, fmtNombre } from '../calculs/format'
import { texteDevis } from '../calculs/texte'

async function copier(texte: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texte)
    return true
  } catch {
    try {
      const zone = document.createElement('textarea')
      zone.value = texte
      document.body.appendChild(zone)
      zone.select()
      const ok = document.execCommand('copy')
      zone.remove()
      return ok
    } catch {
      return false
    }
  }
}

export function DevisPage() {
  const { cid } = useParams()
  const { etat, prixMap, choisirFormat } = useStore()
  const [message, setMessage] = useState('')
  const chantier = etat.chantiers.find((c) => c.id === cid)
  const devis = useMemo(() => (chantier ? devisGlobal(chantier, etat.pertes, prixMap) : null), [chantier, etat.pertes, prixMap])
  if (!chantier || !devis) return <Introuvable quoi="Ce chantier" />

  const sousTotaux = chantier.pieces.map((p) => ({ nom: p.nom, total: totalPiece(p, etat.pertes, prixMap) }))

  const partager = async () => {
    const texte = texteDevis(chantier.nom, devis, sousTotaux)
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: `Devis – ${chantier.nom}`, text: texte })
        return
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
      }
    }
    setMessage((await copier(texte)) ? 'Devis copié : collez-le dans un message.' : 'Copie impossible sur ce téléphone.')
    window.setTimeout(() => setMessage(''), 3500)
  }

  return (
    <Page titre="Devis" retour={`/chantier/${chantier.id}`}>
      <div className="entete-impression">
        <h2>Devis – {chantier.nom}</h2>
        <p>Édité le {new Date().toLocaleDateString('fr-FR')} · prix TTC indicatifs</p>
      </div>

      {devis.familles.length === 0 ? (
        <Vide icone={ClipboardList} titre="Le devis est vide" texte="Ajoutez des travaux dans les pièces du chantier : les matériaux et les prix s’additionnent ici.">
          <Link to={`/chantier/${chantier.id}`} className="bouton principal">
            Voir les pièces
          </Link>
        </Vide>
      ) : (
        <>
          <div className="bande-total">
            <div className="ligne">
              <span>Total TTC</span>
              <strong>{fmtEuro(devis.total)}</strong>
            </div>
          </div>
          <Link to={`/chantier/${chantier.id}/courses`} className="bouton principal large no-print">
            <ShoppingCart /> Liste de courses
          </Link>
          <div className="actions no-print">
            <button className="bouton" onClick={() => window.print()}>
              <Printer /> PDF
            </button>
            <button className="bouton" onClick={partager}>
              <Share2 /> Partager
            </button>
          </div>
        </>
      )}
      {message && (
        <p className="message no-print" role="status">
          <Check size={20} /> {message}
        </p>
      )}

      {devis.formats.length > 0 && (
        <details className="options no-print">
          <summary>Choisir la taille des pots de peinture</summary>
          <div className="formulaire">
            {devis.formats.map((f) => (
              <label key={f.groupe} className="champ">
                <span className="etiquette">
                  {f.nom} : {fmtNombre(f.besoin, 2)} L → {f.combinaison}
                </span>
                <select
                  className="choix-format"
                  value={f.choix ?? ''}
                  onChange={(ev) => choisirFormat(chantier.id, f.groupe, ev.target.value || undefined)}
                >
                  <option value="">Le moins cher (automatique)</option>
                  {[...f.options]
                    .sort((a, b) => b.litres - a.litres || a.prix - b.prix)
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.nom} – {fmtEuro(o.prix)}
                      </option>
                    ))}
                </select>
              </label>
            ))}
          </div>
        </details>
      )}


      {devis.familles.map((f) => (
        <section key={f.famille} className="famille">
          <h2>{f.nom}</h2>
          <table className="tableau">
            <thead>
              <tr>
                <th>Matériau</th>
                <th className="num">Qté</th>
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {f.lignes.map((l) => (
                <tr key={l.cle}>
                  <td>
                    {l.nom}
                    <small>
                      {l.unite} à {fmtEuro(l.prixUnitaire)}
                      {l.note ? ` · ${l.note}` : ''}
                    </small>
                  </td>
                  <td className="num">{fmtNombre(l.quantite, 1)}</td>
                  <td className="num">{fmtEuro(l.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>Sous-total</td>
                <td className="num">{fmtEuro(f.total)}</td>
              </tr>
            </tfoot>
          </table>
        </section>
      ))}

      {devis.familles.length > 0 && (
        <div className="total">
          <span>Total TTC</span>
          <strong>{fmtEuro(devis.total)}</strong>
        </div>
      )}

      {sousTotaux.length > 0 && devis.familles.length > 0 && (
        <details className="famille depliable">
          <summary>Montant par pièce</summary>
          <p className="note">
            Chaque pièce est arrondie à part : leur somme peut dépasser le total ci-dessus, qui regroupe les achats de tout le chantier.
          </p>
          <table className="tableau">
            <tbody>
              {sousTotaux.map((s, i) => (
                <tr key={i}>
                  <td>{s.nom}</td>
                  <td className="num">{fmtEuro(s.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </Page>
  )
}

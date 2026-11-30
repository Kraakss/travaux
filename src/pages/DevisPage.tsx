import { dateEstimation, prixChanges, prixDuChantier } from '../calculs/versions'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check, ClipboardList, Printer, RefreshCw, Share2, ShoppingCart, TriangleAlert } from 'lucide-react'
import { Vide } from '../ui/Composants'
import { useStore } from '../store'
import { Page, Introuvable } from '../ui/Page'
import { bilanDepenses, devisGlobal, devisParPiece, ecartBudget, totalPiece, type Chantier } from '../calculs/chantier'
import { prixACompleter, type Devis } from '../calculs/devis'
import { fmtEuro, fmtNombre } from '../calculs/format'
import { texteDevis } from '../calculs/texte'
import { mainOeuvreChantier, NIVEAUX, type ReglagesMainOeuvre } from '../calculs/mainOeuvre'
import { baseMO, MENTION_MO, texteTemps } from '../ui/MainOeuvre'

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

/** Version imprimable A4 du devis (cachée à l'écran) */
const jourLong = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

/** « Estimé le … » et, si des prix ont changé depuis, « Prix mis à jour » avec Recalculer ou Garder. */
function BandeauEstimation({ chantier }: { chantier: Chantier }) {
  const { prixMap, recalculerPrix, garderPrix } = useStore()
  const le = dateEstimation(chantier)
  const changes = prixChanges(chantier, prixMap)
  if (!le) return null
  return (
    <>
      <p className="note">
        Estimé le {jourLong(le)}
        {chantier.garderPrix ? ', avec les prix de ce jour-là.' : '.'}
      </p>
      {changes.length > 0 && !chantier.garderPrix && (
        <div className="alerte bandeau" role="status">
          <RefreshCw size={20} />
          <div className="bandeau-texte">
            <p>
              <strong>Prix mis à jour</strong> : {changes.length} prix {changes.length > 1 ? 'ont' : 'a'} changé depuis l’estimation.
              Recalculer prend les prix actuels ; Garder conserve ceux de l’estimation.
            </p>
            <div className="bandeau-actions">
              <button className="bouton" onClick={() => recalculerPrix(chantier.id)}>
                Recalculer
              </button>
              <button className="bouton" onClick={() => garderPrix(chantier.id)}>
                Garder
              </button>
            </div>
          </div>
        </div>
      )}
      {changes.length > 0 && chantier.garderPrix && (
        <button className="bouton large" onClick={() => recalculerPrix(chantier.id)}>
          <RefreshCw /> Recalculer avec les prix actuels
        </button>
      )}
    </>
  )
}

function DevisImprime({ chantier, devis, parPiece, avecCourses, bilan, mo, reglages }: { chantier: Chantier; devis: Devis; parPiece: { nom: string; devis: Devis }[]; avecCourses: boolean; bilan: ReturnType<typeof bilanDepenses> | null; mo: ReturnType<typeof mainOeuvreChantier> | null; reglages: ReglagesMainOeuvre }) {
  const date = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <div className="impression">
      <header className="imp-tete">
        <div>
          <h1>Devis estimatif</h1>
          <p className="imp-chantier">{chantier.nom}</p>
        </div>
        <p>
          Établi le {date}
          {dateEstimation(chantier) && (
            <>
              <br />
              Estimé le {jourLong(dateEstimation(chantier)!)}
            </>
          )}
        </p>
      </header>
      <p className="imp-mention">Estimation, prix indicatifs TTC relevés en magasin. Quantités arrondies aux unités vendues.</p>
      {parPiece.map((p) => (
        <section key={p.nom} className="imp-piece">
          <h2>{p.nom}</h2>
          <table>
            <thead>
              <tr>
                <th>Matériau</th>
                <th className="num">Quantité</th>
                <th className="num">Prix unitaire TTC</th>
                <th className="num">Total TTC</th>
              </tr>
            </thead>
            <tbody>
              {p.devis.familles.flatMap((f) => f.lignes).map((l) => (
                <tr key={l.cle}>
                  <td>
                    {l.nom}
                    <small>{l.unite}</small>
                  </td>
                  <td className="num">{fmtNombre(l.quantite, 1)}</td>
                  <td className="num">{fmtEuro(l.prixUnitaire)}</td>
                  <td className="num">{fmtEuro(l.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3}>Sous-total {p.nom}</td>
                <td className="num">{fmtEuro(p.devis.total)}</td>
              </tr>
            </tfoot>
          </table>
        </section>
      ))}
      <div className="imp-total">
        <span>Total général TTC</span>
        <strong>{fmtEuro(devis.total)}</strong>
      </div>
      {prixACompleter(devis) > 0 && (
        <p className="imp-mention">
          Devis incomplet : {prixACompleter(devis)} prix à compléter (écran « Prix à vérifier » de l’appli).
        </p>
      )}
      {mo && (
        <>
          <div className="imp-total">
            <span>Coût si artisan (main-d’œuvre indicative TTC)</span>
            <strong>
              {fmtEuro(mo.min)} à {fmtEuro(mo.max)}
            </strong>
          </div>
          <div className="imp-total">
            <span>Total avec main-d’œuvre (matériaux TTC + main-d’œuvre TTC)</span>
            <strong>
              {fmtEuro(devis.total + mo.min)} à {fmtEuro(devis.total + mo.max)}
            </strong>
          </div>
          <p className="imp-mention">
            Temps estimé ({NIVEAUX[reglages.niveau].nom.toLowerCase()}) : {texteTemps(mo.heuresMin, mo.heuresMax, reglages)}. Main-d’œuvre
            indicative ({mo.estimes} travaux estimés{mo.nonEstimes > 0 ? `, ${mo.nonEstimes} non estimés` : ''}
            {mo.pro > 0 ? `, dont ${mo.pro} à faire valider par un professionnel` : ''} ; {baseMO(reglages)}). {MENTION_MO}
          </p>
        </>
      )}
      <p className="imp-mention">
        Estimation, prix indicatifs. Le total général regroupe les achats de tout le chantier avant d’arrondir : il peut être
        inférieur à la somme des pièces.
      </p>
      {bilan && (
        <section className="imp-depenses">
          <h2>Suivi des dépenses</h2>
          <table>
            <thead>
              <tr>
                <th>Pièce</th>
                <th className="num">Prévu TTC</th>
                <th className="num">Dépensé TTC</th>
                <th className="num">Écart</th>
              </tr>
            </thead>
            <tbody>
              {[...bilan.pieces, bilan.horsPiece].filter((l) => l.prevu || l.depense).map((l) => {
                const e = l.prevu !== null ? ecartBudget(l.prevu, l.depense) : null
                return (
                  <tr key={l.id || 'hors'}>
                    <td>{l.nom}</td>
                    <td className="num">{l.prevu !== null ? fmtEuro(l.prevu) : '–'}</td>
                    <td className="num">{fmtEuro(l.depense)}</td>
                    <td className="num">{e ? `${e.euros > 0 ? '+' : ''}${fmtEuro(e.euros)}${e.pourcent !== null ? ` (${e.pourcent > 0 ? '+' : ''}${fmtNombre(e.pourcent, 1)} %)` : ''}` : '–'}</td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr>
                <td>Total</td>
                <td className="num">{fmtEuro(bilan.total.prevu)}</td>
                <td className="num">{fmtEuro(bilan.total.depense)}</td>
                <td className="num">
                  {(() => {
                    const e = ecartBudget(bilan.total.prevu, bilan.total.depense)
                    return `${e.euros > 0 ? '+' : ''}${fmtEuro(e.euros)}${e.pourcent !== null ? ` (${e.pourcent > 0 ? '+' : ''}${fmtNombre(e.pourcent, 1)} %)` : ''}`
                  })()}
                </td>
              </tr>
            </tfoot>
          </table>
          {(chantier.depenses ?? []).length > 0 && (
            <table className="imp-liste-depenses">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Achat</th>
                  <th>Magasin</th>
                  <th className="num">Montant TTC</th>
                </tr>
              </thead>
              <tbody>
                {[...(chantier.depenses ?? [])].sort((a, b) => a.date.localeCompare(b.date)).map((d) => (
                  <tr key={d.id}>
                    <td>{new Date(`${d.date}T12:00`).toLocaleDateString('fr-FR')}</td>
                    <td>{d.libelle}</td>
                    <td>{d.magasin}</td>
                    <td className="num">{fmtEuro(d.montant)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
      {avecCourses && (
        <section className="imp-courses">
          <h2>Liste de courses</h2>
          <ul>
            {devis.familles.flatMap((f) => f.lignes).map((l) => (
              <li key={l.cle}>
                <span className="case" aria-hidden="true" />
                <strong>{fmtNombre(l.quantite, 1)}</strong> × {l.nom} <small>({l.unite})</small>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

export function DevisPage() {
  const { cid } = useParams()
  const { etat, prixMap, choisirFormat } = useStore()
  const [message, setMessage] = useState('')
  const [avecCourses, setAvecCourses] = useState(false)
  const [avecDepenses, setAvecDepenses] = useState(false)
  const [avecMO, setAvecMO] = useState(false)
  const chantier = etat.chantiers.find((c) => c.id === cid)
  const devis = useMemo(() => (chantier ? devisGlobal(chantier, etat.pertes, prixDuChantier(chantier, prixMap)) : null), [chantier, etat.pertes, prixMap])
  if (!chantier || !devis) return <Introuvable quoi="Ce chantier" />

  const mo = mainOeuvreChantier(chantier, etat.mainOeuvre)
  const sousTotaux = chantier.pieces.map((p) => ({ nom: p.nom, total: totalPiece(p, etat.pertes, prixDuChantier(chantier, prixMap)) }))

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
      <div className="no-print ecran-devis">
      <BandeauEstimation chantier={chantier} />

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
          {prixACompleter(devis) > 0 && (
            <p className="alerte" role="status">
              <TriangleAlert size={20} />
              <span>
                Devis incomplet : {prixACompleter(devis)} prix à compléter. <Link to="/prix/verifier">Prix à vérifier</Link>
              </span>
            </p>
          )}
          {mo.estimes > 0 && (
            <div className="main-oeuvre">
              <p>
                Temps estimé ({NIVEAUX[etat.mainOeuvre.niveau].nom.toLowerCase()}) :{' '}
                <strong>{texteTemps(mo.heuresMin, mo.heuresMax, etat.mainOeuvre)}</strong>
              </p>
              <p>
                Coût si artisan : <strong>{fmtEuro(mo.min)} à {fmtEuro(mo.max)} TTC</strong>
              </p>
              <small>
                Non compris dans le total ({mo.estimes} travaux estimés{mo.nonEstimes > 0 ? `, ${mo.nonEstimes} non estimés` : ''}
                {mo.pro > 0 ? `, dont ${mo.pro} à faire valider par un professionnel` : ''} ; {baseMO(etat.mainOeuvre)}).
                {avecMO ? ` Avec la main-d’œuvre (matériaux TTC + main-d’œuvre TTC) : ${fmtEuro(devis.total + mo.min)} à ${fmtEuro(devis.total + mo.max)}.` : ''}{' '}
                {MENTION_MO}
              </small>
            </div>
          )}
          <Link to={`/chantier/${chantier.id}/courses`} className="bouton principal large no-print">
            <ShoppingCart /> Liste de courses
          </Link>
          <div className="formulaire">
            <label className="champ interrupteur">
              <span className="etiquette">Inclure la liste de courses</span>
              <input type="checkbox" checked={avecCourses} onChange={(ev) => setAvecCourses(ev.target.checked)} />
              <span className="glissiere" aria-hidden="true" />
            </label>
            {mo.estimes > 0 && (
              <label className="champ interrupteur">
                <span className="etiquette">Inclure la main-d’œuvre</span>
                <input type="checkbox" checked={avecMO} onChange={(ev) => setAvecMO(ev.target.checked)} />
                <span className="glissiere" aria-hidden="true" />
              </label>
            )}
            <label className="champ interrupteur">
              <span className="etiquette">Inclure le suivi des dépenses</span>
              <input type="checkbox" checked={avecDepenses} onChange={(ev) => setAvecDepenses(ev.target.checked)} />
              <span className="glissiere" aria-hidden="true" />
            </label>
            <button className="bouton large" onClick={() => window.print()}>
              <Printer /> Exporter en PDF
            </button>
            <p className="note">Choisissez « Enregistrer en PDF » comme imprimante, format A4.</p>
          </div>
          <button className="bouton large" onClick={partager}>
            <Share2 /> Partager en texte
          </button>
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
                      {l.unite}{l.prixUnitaire > 0 ? ` à ${fmtEuro(l.prixUnitaire)}` : ", prix à compléter (Prix à vérifier)"}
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
      </div>
      <DevisImprime
        chantier={chantier}
        devis={devis}
        parPiece={devisParPiece(chantier, etat.pertes, prixDuChantier(chantier, prixMap))}
        avecCourses={avecCourses}
        bilan={avecDepenses ? bilanDepenses(chantier, etat.pertes, prixDuChantier(chantier, prixMap)) : null}
        mo={avecMO && mo.estimes > 0 ? mo : null}
        reglages={etat.mainOeuvre}
      />
    </Page>
  )
}

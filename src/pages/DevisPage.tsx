import { dateEstimation, prixChanges, prixDuChantier } from '../calculs/versions'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Check, ClipboardList, Printer, RefreshCw, Share2, ShoppingCart, TriangleAlert } from 'lucide-react'
import { LignesMarge, Vide } from '../ui/Composants'
import { useStore } from '../store'
import { Page, Introuvable } from '../ui/Page'
import { avecMarge, bilanDepenses, devisGlobal, devisParPiece, ecartBudget, margeDe, totalPiece, type Chantier } from '../calculs/chantier'
import { prixACompleter, type Devis, type Prix } from '../calculs/devis'
import { fmtEuro, fmtNombre } from '../calculs/format'
import { texteDevis } from '../calculs/texte'
import { mainOeuvreChantier, type ReglagesMainOeuvre } from '../calculs/mainOeuvre'
import { baseMO, MENTION_MO, STATUTS_MO, texteTemps } from '../ui/MainOeuvre'
import { partagerTexte } from '../ui/partage'
import { ChampNombre } from '../ui/Champs'
import { dateSource, detailTravail, type DetailTravail } from '../calculs/detail'
import { VERSION_CALCULS } from '../calculs/versions'
import type { Pertes } from '../calculs/commun'

const jourCourt = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString('fr-FR')

/** Annexe du PDF : le détail de chaque travail (mesures, perte, ratios et sources, fiabilité, main-d'œuvre, version) */
function DetailCalculs({ chantier, pertes, prix, reglages }: { chantier: Chantier; pertes: Pertes; prix: Prix; reglages: ReglagesMainOeuvre }) {
  const details = chantier.pieces.flatMap((p) => p.travaux.map((t) => detailTravail(t, p, pertes, prix, reglages))).filter((d): d is DetailTravail => !!d)
  return (
    <section className="imp-detail">
      <h2>Détail des calculs</h2>
      <p className="imp-mention">
        Pour chaque travail : les mesures saisies, la perte, les valeurs calculées et les ratios utilisés avec leur source (écran « Sources
        des calculs » de l’appli). Version actuelle des calculs : {VERSION_CALCULS}.
      </p>
      {details.map((d) => (
        <article key={d.id} className="imp-travail">
          <h3>
            {d.piece} : {d.nom}
          </h3>
          <dl>
            <dt>Mesures et choix</dt>
            <dd>{d.mesures.length ? d.mesures.map((m) => `${m.label} : ${m.valeur}`).join(' ; ') : 'Aucune'}</dd>
            {d.perte !== null && (
              <>
                <dt>Perte</dt>
                <dd>{fmtNombre(d.perte, 1)} % ajoutés aux quantités (chutes, casse), puis arrondi au conditionnement vendu</dd>
              </>
            )}
            {d.infos.length > 0 && (
              <>
                <dt>Valeurs calculées</dt>
                <dd>{d.infos.map((i) => `${i.label} : ${i.valeur}`).join(' ; ')}</dd>
              </>
            )}
            <dt>Fiabilité</dt>
            <dd>
              {d.fiabilite.titre}. {d.fiabilite.texte}
            </dd>
            {d.avertissements.length > 0 && (
              <>
                <dt>Avertissements</dt>
                <dd>{d.avertissements.join(' ')}</dd>
              </>
            )}
            {d.notes.length > 0 && (
              <>
                <dt>Conseils</dt>
                <dd>{d.notes.join(' ')}</dd>
              </>
            )}
            <dt>Main-d’œuvre indicative</dt>
            <dd>
              {d.mo.etat === 'estimee'
                ? `${texteTemps(d.mo.heuresMin, d.mo.heuresMax, reglages)}, coût si artisan ${fmtEuro(d.mo.min)} à ${fmtEuro(d.mo.max)} TTC ; statut : ${STATUTS_MO[d.mo.statut].texte}${d.sourceMO && d.mo.statut !== 'modifiee' ? ` (${d.sourceMO.source})` : ''}. Non comprise dans le total.`
                : `non estimée (${d.mo.raison})`}
            </dd>
            <dt>Estimation</dt>
            <dd>{d.calcul ? `le ${jourCourt(d.calcul.le)}, version des calculs ${d.calcul.versionCalculs}` : 'travail enregistré avant le suivi des versions'}</dd>
          </dl>
          {d.ratios.length > 0 && (
            <>
              <h4>Ratios utilisés (la formule en mots)</h4>
              <ul>
                {d.ratios.map((s) => (
                  <li key={s.id}>
                    <strong>{s.ratio}</strong> : {s.valeur}
                    <small>
                      Source : {s.source}
                      {s.lien ? ` (${s.lien})` : ''} ; vérifiée le {jourCourt(dateSource(s))}
                    </small>
                  </li>
                ))}
              </ul>
            </>
          )}
        </article>
      ))}
    </section>
  )
}

/** Repères publics de marge pour imprévus (voir « Sources des calculs », marge-imprevus) */
const MARGES_REPERES = [10, 15]
export const TEXTE_MARGE =
  'La perte (chutes, casse) est déjà comptée dans les quantités. La marge pour imprévus est une réserve d’argent pour les surprises du chantier : elle ne change aucune quantité.'

/** Réglage de la marge pour imprévus (% du total matériaux) */
function ReglageMarge({ chantier }: { chantier: Chantier }) {
  const { setMarge } = useStore()
  const marge = margeDe(chantier)
  return (
    <section className="famille marge" aria-labelledby="titre-marge">
      <h2 id="titre-marge">Marge pour imprévus</h2>
      <p className="note">{TEXTE_MARGE}</p>
      <div className="segments">
        <button type="button" className={marge === 0 ? 'segment actif' : 'segment'} aria-pressed={marge === 0} onClick={() => setMarge(chantier.id, null)}>
          Aucune
        </button>
        {MARGES_REPERES.map((m) => (
          <button key={m} type="button" className={marge === m ? 'segment actif' : 'segment'} aria-pressed={marge === m} onClick={() => setMarge(chantier.id, m)}>
            {m} %
          </button>
        ))}
      </div>
      <label className="champ">
        <span className="etiquette">Autre pourcentage</span>
        <span className="avec-unite">
          <ChampNombre value={marge || null} placeholder="0" onChange={(v) => setMarge(chantier.id, v)} />
          <span>%</span>
        </span>
      </label>
      <small className="note">Repère courant : 10 à 15 % du budget (guides de rénovation, voir Sources des calculs).</small>
    </section>
  )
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

function DevisImprime({ chantier, devis, parPiece, avecCourses, bilan, mo, reglages, detail }: { chantier: Chantier; devis: Devis; parPiece: { nom: string; devis: Devis }[]; avecCourses: boolean; bilan: ReturnType<typeof bilanDepenses> | null; mo: ReturnType<typeof mainOeuvreChantier> | null; reglages: ReglagesMainOeuvre; detail: { pertes: Pertes; prix: Prix } | null }) {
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
        <span>{margeDe(chantier) > 0 ? 'Total matériaux TTC' : 'Total général TTC'}</span>
        <strong>{fmtEuro(devis.total)}</strong>
      </div>
      {margeDe(chantier) > 0 && (
        <>
          <div className="imp-total imp-marge">
            <span>Marge pour imprévus ({fmtNombre(margeDe(chantier), 1)} %)</span>
            <strong>{fmtEuro(avecMarge(devis.total, margeDe(chantier)).marge)}</strong>
          </div>
          <div className="imp-total">
            <span>Total avec marge TTC</span>
            <strong>{fmtEuro(avecMarge(devis.total, margeDe(chantier)).total)}</strong>
          </div>
          <p className="imp-mention">{TEXTE_MARGE}</p>
        </>
      )}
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
            <span>Total avec main-d’œuvre (matériaux TTC{margeDe(chantier) > 0 ? ' + marge pour imprévus' : ''} + main-d’œuvre TTC)</span>
            <strong>
              {fmtEuro(avecMarge(devis.total, margeDe(chantier)).total + mo.min)} à {fmtEuro(avecMarge(devis.total, margeDe(chantier)).total + mo.max)}
            </strong>
          </div>
          <p className="imp-mention">
            Temps estimé (professionnel) : {texteTemps(mo.heuresMin, mo.heuresMax, reglages)}. Main-d’œuvre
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
              {bilan.totaux.pourcent > 0 && (
                <tr>
                  <td>Marge pour imprévus ({fmtNombre(bilan.totaux.pourcent, 1)} %)</td>
                  <td className="num">{fmtEuro(bilan.totaux.marge)}</td>
                  <td className="num">–</td>
                  <td className="num">–</td>
                </tr>
              )}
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
      {detail && <DetailCalculs chantier={chantier} pertes={detail.pertes} prix={detail.prix} reglages={reglages} />}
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
  const [avecDetail, setAvecDetail] = useState(false)
  const chantier = etat.chantiers.find((c) => c.id === cid)
  const devis = useMemo(() => (chantier ? devisGlobal(chantier, etat.pertes, prixDuChantier(chantier, prixMap)) : null), [chantier, etat.pertes, prixMap])
  if (!chantier || !devis) return <Introuvable quoi="Ce chantier" />

  const mo = mainOeuvreChantier(chantier, etat.mainOeuvre)
  const sousTotaux = chantier.pieces.map((p) => ({ nom: p.nom, total: totalPiece(p, etat.pertes, prixDuChantier(chantier, prixMap)) }))

  const marge = margeDe(chantier)
  const totaux = avecMarge(devis.total, marge)
  const partager = async () => {
    const issue = await partagerTexte(`Devis – ${chantier.nom}`, texteDevis(chantier.nom, devis, sousTotaux, marge))
    if (issue === 'partage' || issue === 'annule') return
    setMessage(issue === 'copie' ? 'Devis copié : collez-le dans un message.' : 'Copie impossible sur ce téléphone.')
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
              <span>{marge > 0 ? 'Total matériaux TTC' : 'Total TTC'}</span>
              <strong key={devis.total} className="chiffre">{fmtEuro(devis.total)}</strong>
            </div>
            <LignesMarge totaux={{ pourcent: marge, ...totaux }} />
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
                Temps estimé (professionnel) :{' '}
                <strong>{texteTemps(mo.heuresMin, mo.heuresMax, etat.mainOeuvre)}</strong>
              </p>
              <p>
                Coût si artisan : <strong>{fmtEuro(mo.min)} à {fmtEuro(mo.max)} TTC</strong>
              </p>
              <small>
                Non compris dans le total ({mo.estimes} travaux estimés{mo.nonEstimes > 0 ? `, ${mo.nonEstimes} non estimés` : ''}
                {mo.pro > 0 ? `, dont ${mo.pro} à faire valider par un professionnel` : ''} ; {baseMO(etat.mainOeuvre)}).
                {avecMO ? ` Avec la main-d’œuvre (matériaux TTC${marge > 0 ? ' + marge pour imprévus' : ''} + main-d’œuvre TTC) : ${fmtEuro(totaux.total + mo.min)} à ${fmtEuro(totaux.total + mo.max)}.` : ''}{' '}
                {MENTION_MO}
              </small>
            </div>
          )}
          <Link to={`/chantier/${chantier.id}/courses`} className="bouton principal large no-print">
            <ShoppingCart /> Liste de courses
          </Link>
          <ReglageMarge chantier={chantier} />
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
            <label className="champ interrupteur">
              <span className="textes-interrupteur">
                <span className="etiquette">Inclure le détail des calculs</span>
                <small className="note">Mesures, perte, ratios et sources de chaque travail, en annexe</small>
              </span>
              <input type="checkbox" checked={avecDetail} onChange={(ev) => setAvecDetail(ev.target.checked)} />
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
          <span>{marge > 0 ? 'Total matériaux TTC' : 'Total TTC'}</span>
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
        detail={avecDetail ? { pertes: etat.pertes, prix: prixDuChantier(chantier, prixMap) } : null}
      />
    </Page>
  )
}

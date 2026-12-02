// Composants réutilisables du système de design (voir docs/design.md et styles.css).
import { useEffect, useRef, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { FileText, Search, ShoppingCart, X, type LucideIcon } from 'lucide-react'
import { fmtEuro, fmtNombre } from '../calculs/format'
import { ecartBudget, type Totaux } from '../calculs/chantier'

/** Écran vide : dit quoi faire, avec une seule action. */
export function Vide({ icone: Icone, titre, texte, children }: { icone: LucideIcon; titre: string; texte: string; children?: ReactNode }) {
  return (
    <div className="vide">
      <span className="symbole" aria-hidden="true">
        <svg className="plan-vide" viewBox="0 0 112 88">
          <path className="sol" d="M14 10h84v68H14z" />
          <path d="M14 10h84v68H62M44 78H14V10" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" />
          <path className="repere" d="M8 4h6v6H8zM98 78h6v6h-6z" />
        </svg>
        <Icone size={32} />
      </span>
      <strong>{titre}</strong>
      <p>{texte}</p>
      {children}
    </div>
  )
}

/** Pastille de statut : ok (vert), attention (ambre), info (bleu), neutre. */
export function Pastille({ ton, children }: { ton: 'ok' | 'attention' | 'info' | 'neutre'; children: ReactNode }) {
  return <span className={`pastille ${ton}`}>{children}</span>
}

/** Feuille basse (dialog natif) : se ferme par la croix, le fond, ou le bouton retour d'Android. */
export function FeuilleBasse({ titre, ouvert, onFermer, children }: { titre: string; ouvert: boolean; onFermer: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (ouvert && !d.open) d.showModal()
    if (!ouvert && d.open) d.close()
  }, [ouvert])
  return (
    <dialog
      ref={ref}
      className="feuille"
      aria-label={titre}
      onClose={() => ouvert && onFermer()}
      onClick={(ev) => ev.target === ref.current && onFermer()}
    >
      {ouvert && (
        <div className="feuille-corps">
          <div className="feuille-tete">
            <h2>{titre}</h2>
            <button type="button" className="bouton icone" aria-label="Fermer" onClick={onFermer}>
              <X />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}

/** Lignes « Marge pour imprévus » et « Total avec marge » sous un total de matériaux (rien si aucune marge) */
export function LignesMarge({ totaux }: { totaux: Pick<Totaux, 'pourcent' | 'marge' | 'total'> }) {
  if (!(totaux.pourcent > 0)) return null
  return (
    <>
      <div className="ligne secondaire">
        <span>Marge pour imprévus ({fmtNombre(totaux.pourcent, 1)} %)</span>
        <span>+ {fmtEuro(totaux.marge)}</span>
      </div>
      <div className="ligne secondaire">
        <span>Total avec marge TTC</span>
        <span key={totaux.total} className="fort chiffre">{fmtEuro(totaux.total)}</span>
      </div>
    </>
  )
}

/** Total TTC toujours visible, avec l'accès au devis et à la liste de courses du chantier ; marge pour imprévus à part. */
export function BandeTotal({ libelle, total, cid, totaux }: { libelle: string; total: number; cid: string; totaux?: Totaux }) {
  return (
    <section className="bande-total" aria-label={libelle}>
      <div className="ligne">
        <span>{totaux && totaux.pourcent > 0 ? libelle.replace(/^Total du chantier/, 'Matériaux du chantier') : libelle}</span>
        <strong key={total} className="chiffre">{fmtEuro(total)}</strong>
      </div>
      {totaux && <LignesMarge totaux={totaux} />}
      <div className="liens">
        <Link to={`/chantier/${cid}/devis`}>
          <FileText size={20} /> Devis
        </Link>
        <Link to={`/chantier/${cid}/courses`}>
          <ShoppingCart size={20} /> Courses
        </Link>
      </div>
    </section>
  )
}

/** Champ de recherche avec sa loupe. */
export function Recherche({ valeur, onChange, placeholder }: { valeur: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="recherche">
      <Search size={22} />
      <input type="search" placeholder={placeholder} aria-label={placeholder} value={valeur} onChange={(ev) => onChange(ev.target.value)} />
    </label>
  )
}

/** Onglets d'un chantier : pièces et courses (achats : liste de courses et autres achats) */
export function OngletsChantier({ cid }: { cid: string }) {
  const classe = ({ isActive }: { isActive: boolean }) => (isActive ? 'segment actif' : 'segment')
  return (
    <nav className="segments onglets-chantier" aria-label="Vue du chantier">
      <NavLink to={`/chantier/${cid}`} end className={classe}>
        Pièces
      </NavLink>
      <NavLink to={`/chantier/${cid}/courses`} className={classe}>
        Courses
      </NavLink>
    </nav>
  )
}

/** Jauge prévu / dépensé : trait à 100 % du prévu, vert en dessous, orange au-dessus. */
export function Jauge({ prevu, depense, grande }: { prevu: number; depense: number; grande?: boolean }) {
  const { euros, pourcent } = ecartBudget(prevu, depense)
  const depasse = euros > 0
  const ratio = prevu > 0 ? depense / prevu : depense > 0 ? 2 : 0
  const PLAFOND = 1.25 // la jauge montre jusqu'à 125 % du prévu
  return (
    <div className={grande ? 'jauge grande' : 'jauge'}>
      <div className="jauge-chiffres">
        <span>
          <strong>{fmtEuro(depense)}</strong> dépensés sur {fmtEuro(prevu)} prévus
        </span>
        <span className={depasse ? 'pastille depasse' : 'pastille ok'}>
          {euros > 0 ? '+' : ''}
          {fmtEuro(euros)}
          {pourcent !== null && ` (${pourcent > 0 ? '+' : ''}${fmtNombre(pourcent, 1)} %)`}
        </span>
      </div>
      <div
        className="jauge-barre"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={Math.max(prevu, depense)}
        aria-valuenow={depense}
        aria-label={depasse ? 'Dépenses au-dessus du prévu' : 'Dépenses sous le prévu'}
      >
        <span className={depasse ? 'rempli depasse' : 'rempli'} style={{ width: `${(Math.min(ratio, PLAFOND) / PLAFOND) * 100}%` }} />
        <span className="repere" style={{ left: `${(1 / PLAFOND) * 100}%` }} />
      </div>
    </div>
  )
}

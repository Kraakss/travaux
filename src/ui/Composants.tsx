// Composants réutilisables du système de design (voir docs/design.md et styles.css).
import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Search, ShoppingCart, X, type LucideIcon } from 'lucide-react'
import { fmtEuro } from '../calculs/format'

/** Écran vide : dit quoi faire, avec une seule action. */
export function Vide({ icone: Icone, titre, texte, children }: { icone: LucideIcon; titre: string; texte: string; children?: ReactNode }) {
  return (
    <div className="vide">
      <span className="symbole">
        <Icone size={30} />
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

/** Total TTC toujours visible, avec l'accès au devis et à la liste de courses du chantier. */
export function BandeTotal({ libelle, total, cid }: { libelle: string; total: number; cid: string }) {
  return (
    <section className="bande-total" aria-label={libelle}>
      <div className="ligne">
        <span>{libelle}</span>
        <strong>{fmtEuro(total)}</strong>
      </div>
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

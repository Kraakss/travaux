import { useEffect, useState } from 'react'
import {
  OUVERTURES_DEFAUT, parseNombre, type ChampDef, type Fiche, type Entrees, type Carreau, type Ouvertures, type Pertes,
} from '../calculs/commun'
import { PRESETS_CARREAU } from '../calculs/carrelage'

const texteDe = (v: number | null | undefined) => (v === null || v === undefined ? '' : String(v).replace('.', ','))

/** Champ numérique : clavier décimal, virgule ou point acceptés. */
export function ChampNombre({
  value, onChange, placeholder, entier, className, autoFocus, onBlur, onEnter,
}: {
  value: number | null | undefined
  onChange: (v: number | null) => void
  placeholder?: string
  entier?: boolean
  className?: string
  autoFocus?: boolean
  onBlur?: () => void
  onEnter?: () => void
}) {
  const [texte, setTexte] = useState(texteDe(value))
  useEffect(() => {
    const p = parseNombre(texte)
    const identique = p === (value ?? null) || (p === null && value === 0)
    if (!identique) setTexte(texteDe(value))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  return (
    <input
      className={className}
      type="text"
      inputMode={entier ? 'numeric' : 'decimal'}
      autoComplete="off"
      placeholder={placeholder}
      autoFocus={autoFocus}
      value={texte}
      onFocus={(ev) => ev.target.select()}
      onBlur={onBlur}
      onKeyDown={(ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault()
          onEnter?.()
        }
      }}
      onChange={(ev) => {
        const t = ev.target.value
        if (t !== '' && !/^[0-9]*[.,]?[0-9]*$/.test(t)) return
        setTexte(t)
        const p = parseNombre(t)
        onChange(p === null ? null : entier ? Math.floor(p) : p)
      }}
    />
  )
}

export function Pas({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="pas">
      <button type="button" onClick={() => onChange(Math.max(0, value - 1))} aria-label="Moins">
        −
      </button>
      <span>{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} aria-label="Plus">
        +
      </button>
    </div>
  )
}

function ChampOuvertures({ def, value, onChange }: { def: Extract<ChampDef, { type: 'ouvertures' }>; value: Ouvertures; onChange: (v: Ouvertures) => void }) {
  const o = { ...OUVERTURES_DEFAUT, ...value }
  const set = (p: Partial<Ouvertures>) => onChange({ ...o, ...p })
  return (
    <div className="groupe">
      <div className="ouverture">
        <div className="nom">
          Porte
          <span className="surf">
            <ChampNombre value={o.surfPorte} onChange={(v) => set({ surfPorte: v ?? 0 })} /> m²
          </span>
        </div>
        <Pas value={o.portes} onChange={(v) => set({ portes: v })} />
      </div>
      {!def.portesSeulement && (
        <>
          <div className="ouverture">
            <div className="nom">
              Fenêtre
              <span className="surf">
                <ChampNombre value={o.surfFenetre} onChange={(v) => set({ surfFenetre: v ?? 0 })} /> m²
              </span>
            </div>
            <Pas value={o.fenetres} onChange={(v) => set({ fenetres: v })} />
          </div>
          <div className="ouverture">
            <div className="nom">
              Personnalisée
              <span className="surf">
                <ChampNombre value={o.persoSurface} onChange={(v) => set({ persoSurface: v ?? 0 })} /> m²
              </span>
            </div>
            <Pas value={o.persoNb} onChange={(v) => set({ persoNb: v })} />
          </div>
        </>
      )}
    </div>
  )
}

function ChampCarreau({ value, onChange, presets = PRESETS_CARREAU }: { value: Carreau; onChange: (v: Carreau) => void; presets?: Carreau[] }) {
  const estPreset = (c: Carreau) => presets.some((p) => p.a === c.a && p.b === c.b)
  const [libre, setLibre] = useState(!estPreset(value))
  return (
    <div>
      <div className="chips">
        {presets.map((p) => (
          <button
            key={`${p.a}x${p.b}`}
            type="button"
            className={!libre && p.a === value.a && p.b === value.b ? 'chip actif' : 'chip'}
            onClick={() => {
              setLibre(false)
              onChange({ ...p })
            }}
          >
            {p.a}×{p.b}
          </button>
        ))}
        <button type="button" className={libre ? 'chip actif' : 'chip'} onClick={() => setLibre(true)}>
          Libre
        </button>
      </div>
      {libre && (
        <div className="deux">
          <div className="avec-unite">
            <ChampNombre value={value.a} onChange={(v) => onChange({ ...value, a: v ?? 0 })} />
            <span>cm</span>
          </div>
          <span className="x">×</span>
          <div className="avec-unite">
            <ChampNombre value={value.b} onChange={(v) => onChange({ ...value, b: v ?? 0 })} />
            <span>cm</span>
          </div>
        </div>
      )}
    </div>
  )
}

/** Choix multiple (cases à cocher en pastilles) : la valeur est une liste séparée par des virgules. */
function ChampMulti({ options, value, onChange }: { options: { valeur: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  const coches = (value ?? '').split(',').filter(Boolean)
  const basculer = (v: string) =>
    onChange(options.map((o) => o.valeur).filter((x) => (x === v ? !coches.includes(x) : coches.includes(x))).join(','))
  return (
    <div className="chips">
      {options.map((o) => (
        <button key={o.valeur} type="button" className={coches.includes(o.valeur) ? 'chip actif' : 'chip'} onClick={() => basculer(o.valeur)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Lien avec la pièce : icône (champ lié) ou bouton barré (champ libre, un tap reprend la valeur de la pièce). */
function Lien({ lie, onRelier }: { lie: boolean; onRelier: () => void }) {
  const icone = (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
      {!lie && <path d="M4 4l16 16" />}
    </svg>
  )
  return lie ? (
    <span className="lien" title="Lié à la pièce" aria-label="Lié à la pièce">
      {icone} pièce
    </span>
  ) : (
    <button type="button" className="lien libre" onClick={onRelier} aria-label="Reprendre la valeur de la pièce">
      {icone} pièce
    </button>
  )
}

/** Formulaire généré à partir des champs d'une fiche. */
export function FormulaireFiche({
  fiche, entrees, onChange, pertes, liens = [], liables = [], onRelier,
}: {
  fiche: Fiche
  entrees: Entrees
  onChange: (e: Entrees) => void
  pertes: Pertes
  /** Champs liés à la pièce */
  liens?: string[]
  /** Champs que la pièce peut remplir */
  liables?: string[]
  onRelier?: (id: string) => void
}) {
  const set = (id: string, v: Entrees[string]) => onChange({ ...entrees, [id]: v })
  const etiquette = (c: ChampDef) => (
    <span className="etiquette">
      {c.label}
      {liables.includes(c.id) && <Lien lie={liens.includes(c.id)} onRelier={() => onRelier?.(c.id)} />}
    </span>
  )
  // un bouton dans un <label> recevrait les taps du libellé : champ liable = <div>
  const Bloc = (c: ChampDef) => (liables.includes(c.id) ? 'div' : 'label')
  const perteDef = fiche.perteDefaut ? fiche.perteDefaut(entrees, pertes) : null

  const rendre = (c: ChampDef) => {
    if (c.visible && !c.visible(entrees)) return null
    const v = entrees[c.id]
    switch (c.type) {
      case 'titre':
        return (
          <h3 key={c.id} className="sous-titre">
            {c.label}
          </h3>
        )
      case 'nombre': {
        const Tag = Bloc(c)
        return (
          <Tag key={c.id} className="champ">
            {etiquette(c)}
            {c.aide && <small className="aide">{c.aide}</small>}
            <span className="avec-unite">
              <ChampNombre value={v as number | null} entier={c.entier} onChange={(x) => set(c.id, x)} />
              {c.unite ? <span>{c.unite}</span> : null}
            </span>
          </Tag>
        )
      }
      case 'choix':
        return (
          <div key={c.id} className="champ">
            {etiquette(c)}
            <div className="segments">
              {c.options.map((o) => (
                <button
                  key={o.valeur}
                  type="button"
                  className={v === o.valeur ? 'segment actif' : 'segment'}
                  onClick={() => set(c.id, o.valeur)}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        )
      case 'multi':
        return (
          <div key={c.id} className="champ">
            <span className="etiquette">{c.label}</span>
            <ChampMulti options={c.options} value={String(v ?? '')} onChange={(x) => set(c.id, x)} />
          </div>
        )
      case 'compteurs':
        return (
          <div key={c.id} className="champ">
            <span className="etiquette">{c.label}</span>
            <div className="groupe">
              {c.items.map((it) => (
                <div key={it.id} className="ouverture">
                  <div className="nom">{it.label}</div>
                  <Pas value={Math.floor(Number(entrees[it.id]) || 0)} onChange={(x) => set(it.id, x)} />
                </div>
              ))}
            </div>
          </div>
        )
      case 'oui_non':
        return (
          <label key={c.id} className="champ interrupteur">
            <span className="etiquette">{c.label}</span>
            <input type="checkbox" checked={Boolean(v)} onChange={(ev) => set(c.id, ev.target.checked)} />
            <span className="glissiere" aria-hidden="true" />
          </label>
        )
      case 'ouvertures':
        return (
          <div key={c.id} className="champ">
            {etiquette(c)}
            <ChampOuvertures def={c} value={v as Ouvertures} onChange={(x) => set(c.id, x)} />
          </div>
        )
      case 'carreau':
        return (
          <div key={c.id} className="champ">
            <span className="etiquette">{c.label}</span>
            <ChampCarreau value={v as Carreau} presets={c.presets} onChange={(x) => set(c.id, x)} />
          </div>
        )
    }
  }

  // Tout ce qui suit le titre « Options » est replié (avec le champ « perte »).
  const iOptions = fiche.champs.findIndex((c) => c.type === 'titre' && c.label === 'Options')
  const principaux = iOptions < 0 ? fiche.champs : fiche.champs.slice(0, iOptions)
  const options = iOptions < 0 ? [] : fiche.champs.slice(iOptions + 1)

  return (
    <div className="formulaire">
      {principaux.map(rendre)}
      {(options.length > 0 || perteDef !== null) && (
        <details className="options">
          <summary>Options</summary>
          <div className="formulaire">
            {options.map(rendre)}
            {perteDef !== null && (
              <label className="champ">
                <span className="etiquette">Perte / marge (laisser vide = {String(perteDef).replace('.', ',')} % par défaut)</span>
                <span className="avec-unite">
                  <ChampNombre
                    value={entrees.perte as number | null}
                    placeholder={String(perteDef).replace('.', ',')}
                    onChange={(x) => set('perte', x)}
                  />
                  <span>%</span>
                </span>
              </label>
            )}
          </div>
        </details>
      )}
    </div>
  )
}

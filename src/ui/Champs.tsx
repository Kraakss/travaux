import { useEffect, useMemo, useState } from 'react'
import {
  OUVERTURES_DEFAUT, parseNombre, type ChampDef, type Fiche, type Entrees, type Carreau, type Ouvertures, type Pertes,
} from '../calculs/commun'
import { PRESETS_CARREAU } from '../calculs/carrelage'
import { Link2, Link2Off, Minus, Plus } from 'lucide-react'
import { aideChamp } from './aides'
import { Illustration } from './Illustrations'
import { FACTEUR_SUPPORT, FICHES_DECOUPE, pertesDifficulte, type Difficulte, type Support } from '../calculs/ajustements'

const texteDe = (v: number | null | undefined) => (v === null || v === undefined ? '' : String(v).replace('.', ','))

/** Champ numérique : clavier décimal, virgule ou point acceptés. */
export function ChampNombre({
  value, onChange, placeholder, entier, className, autoFocus, onBlur, onEnter, label,
}: {
  value: number | null | undefined
  onChange: (v: number | null) => void
  placeholder?: string
  entier?: boolean
  className?: string
  autoFocus?: boolean
  onBlur?: () => void
  onEnter?: () => void
  /** Nom lu par les lecteurs d'écran quand le champ n'est pas dans un <label> */
  label?: string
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
      aria-label={label}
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
      <button type="button" onClick={() => onChange(Math.max(0, value - 1))} aria-label="Un de moins">
        <Minus />
      </button>
      <span aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} aria-label="Un de plus">
        <Plus />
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
            <ChampNombre label="Surface d'une porte, en m²" value={o.surfPorte} onChange={(v) => set({ surfPorte: v ?? 0 })} /> m²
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
                <ChampNombre label="Surface d'une fenêtre, en m²" value={o.surfFenetre} onChange={(v) => set({ surfFenetre: v ?? 0 })} /> m²
              </span>
            </div>
            <Pas value={o.fenetres} onChange={(v) => set({ fenetres: v })} />
          </div>
          <div className="ouverture">
            <div className="nom">
              Autre ouverture
              <span className="surf">
                <ChampNombre label="Surface d'une autre ouverture, en m²" value={o.persoSurface} onChange={(v) => set({ persoSurface: v ?? 0 })} /> m²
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
            <ChampNombre label="Longueur du carreau, en cm" value={value.a} onChange={(v) => onChange({ ...value, a: v ?? 0 })} />
            <span>cm</span>
          </div>
          <span className="x">×</span>
          <div className="avec-unite">
            <ChampNombre label="Largeur du carreau, en cm" value={value.b} onChange={(v) => onChange({ ...value, b: v ?? 0 })} />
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
  return lie ? (
    <span className="lien" title="Valeur reprise des dimensions de la pièce">
      <Link2 size={16} /> pièce
    </span>
  ) : (
    <button type="button" className="lien libre" onClick={onRelier} aria-label="Reprendre la valeur de la pièce">
      <Link2Off size={16} /> pièce
    </button>
  )
}

const fmtM2 = (x: unknown) => String(Math.round((Number(x) || 0) * 10) / 10).replace('.', ',')

/** Choix en boutons segmentés (un seul actif), avec aide et conseil facultatifs. */
function ChoixSegments({ label, aide, conseil, valeur, onChange, options }: {
  label: string
  aide?: string
  conseil?: string
  valeur: string
  onChange: (v: string) => void
  options: { valeur: string; label: string; detail?: string; conseille?: boolean }[]
}) {
  return (
    <div className="champ" role="group" aria-label={label}>
      <span className="etiquette">{label}</span>
      {aide && <small className="aide">{aide}</small>}
      <div className="segments trois">
        {options.map((o) => (
          <button
            key={o.valeur}
            type="button"
            className={valeur === o.valeur ? 'segment actif' : 'segment'}
            aria-pressed={valeur === o.valeur}
            onClick={() => onChange(o.valeur)}
          >
            {o.label}
            {o.detail && <span className="detail">{o.detail}</span>}
            {o.conseille && <span className="conseille">conseillé</span>}
          </button>
        ))}
      </div>
      {conseil && <small className="conseil">{conseil}</small>}
    </div>
  )
}

/** Formulaire généré à partir des champs d'une fiche. */
export function FormulaireFiche({
  fiche, entrees, onChange, pertes, liens = [], liables = [], onRelier, suggestion,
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
  /** Difficulté conseillée (pièce non rectangulaire), affichée sans être imposée */
  suggestion?: { difficulte: Difficulte; raison: string }
}) {
  const set = (id: string, v: Entrees[string]) => onChange({ ...entrees, [id]: v })
  const defauts = useMemo(() => fiche.defauts() as Entrees, [fiche])
  // obligatoire : mesure sans valeur par défaut (le calcul reste vide sans elle)
  const requis = (c: ChampDef) => c.type === 'nombre' && !c.facultatif && defauts[c.id] === null
  const etiquette = (c: ChampDef) => {
    const aide = aideChamp(fiche.id, c.id, c.aide)
    return (
      <>
        <span className="etiquette">
          {c.label}
          {requis(c) && <span className={entrees[c.id] == null ? 'requis vide' : 'requis'}>obligatoire</span>}
          {liables.includes(c.id) && <Lien lie={liens.includes(c.id)} onRelier={() => onRelier?.(c.id)} />}
        </span>
        {aide && <small className="aide">{aide}</small>}
        <Illustration champ={c.id} />
      </>
    )
  }
  // un bouton dans un <label> recevrait les taps du libellé : champ liable = <div>
  const Bloc = (c: ChampDef) => (liables.includes(c.id) ? 'div' : 'label')
  const perteDef = fiche.perteDefaut ? fiche.perteDefaut(entrees, pertes) : null

  const rendre = (c: ChampDef) => {
    if (c.visible && !c.visible(entrees)) return null
    const v = entrees[c.id]
    switch (c.type) {
      case 'titre':
        return (
          <h3 key={c.id} className="titre-section">
            {c.label}
          </h3>
        )
      case 'nombre': {
        const Tag = Bloc(c)
        return (
          <Tag key={c.id} className="champ">
            {etiquette(c)}
            <span className="avec-unite">
              <ChampNombre label={Tag === 'div' ? c.label : undefined} value={v as number | null} entier={c.entier} onChange={(x) => set(c.id, x)} />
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
            {etiquette(c)}
            <ChampMulti options={c.options} value={String(v ?? '')} onChange={(x) => set(c.id, x)} />
          </div>
        )
      case 'compteurs':
        return (
          <div key={c.id} className="champ">
            {etiquette(c)}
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
            <span className="textes-interrupteur">{etiquette(c)}</span>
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
            {etiquette(c)}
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
      {FICHES_DECOUPE.has(fiche.id) && perteDef !== null && (
        <ChoixSegments
          label="Difficulté de pose"
          aide={
            entrees.perte !== null && entrees.perte !== undefined
              ? `Marge saisie à la main (${entrees.perte} %) dans « Plus d’options » : elle passe avant ce choix.`
              : 'Plus il y a de découpes (recoins, poteaux, pièce en L), plus il y a de chutes.'
          }
          valeur={String(entrees.difficulte ?? 'normale')}
          onChange={(v) => set('difficulte', v)}
          options={(['simple', 'normale', 'complexe'] as const).map((d) => ({
            valeur: d,
            label: { simple: 'Simple', normale: 'Normale', complexe: 'Complexe' }[d],
            detail: `${pertesDifficulte(perteDef)[d]} % de chutes`,
            conseille: suggestion?.difficulte === d,
          }))}
          conseil={suggestion && entrees.difficulte !== suggestion.difficulte ? `${suggestion.raison} : « Complexe » est conseillé.` : undefined}
        />
      )}
      {fiche.id === 'peinture' && (
        <ChoixSegments
          label="État des murs"
          aide={`Un mur rugueux ou un plâtre neuf boit plus de peinture : ${fmtM2(entrees.rendement)} m²/L sur le pot donne ${fmtM2(
            Number(entrees.rendement) * FACTEUR_SUPPORT[(entrees.support as Support) ?? 'normal'] || 0,
          )} m²/L ici.`}
          valeur={String(entrees.support ?? 'normal')}
          onChange={(v) => set('support', v)}
          options={[
            { valeur: 'lisse', label: 'Lisse' },
            { valeur: 'normal', label: 'Normal' },
            { valeur: 'rugueux', label: 'Rugueux ou neuf' },
          ]}
        />
      )}
      {(options.length > 0 || perteDef !== null) && (
        <details className="options">
          <summary>Plus d’options</summary>
          <div className="formulaire">
            {options.map(rendre)}
            {perteDef !== null && (
              <label className="champ">
                <span className="etiquette">Marge pour les chutes et la casse</span>
                <small className="aide">Laissez vide pour garder {String(perteDef).replace('.', ',')} % (valeur conseillée).</small>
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

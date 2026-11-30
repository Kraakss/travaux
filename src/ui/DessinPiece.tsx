// Dessin de la pièce : choix de la forme, plan coté qui se redessine en direct, saisie mur par mur.
import { CornerUpLeft, CornerUpRight, Footprints, PencilRuler, Trash2 } from 'lucide-react'
import {
  COTES_FORMES, EXEMPLES_FORMES, LETTRES, aireGauss, polygoneForme, polygoneMurs,
  type Dimensions, type Mode, type Mur, type Point, type TypeForme,
} from '../calculs/piece'
import { fmtNombre } from '../calculs/format'
import { ChampNombre } from './Champs'
import { Pastille } from './Composants'

const LARGEUR = 340
const MX = 58 // place pour les cotes écrites à côté des murs verticaux
const MY = 30

/** Plan à l'échelle avec la cote de chaque mur. `ferme` = false : contour ouvert, retour au départ en pointillé. */
export function PlanPiece({ points, lettres = [], valeurs = true, ferme = true, rouges = [] }: { points: Point[]; lettres?: (string | undefined)[]; valeurs?: boolean; ferme?: boolean; rouges?: number[] }) {
  if (points.length < 2) return null
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const s = Math.min((LARGEUR - 2 * MX) / Math.max(maxX - minX, 0.1), (200 - 2 * MY) / Math.max(maxY - minY, 0.1))
  const hauteur = (maxY - minY) * s + 2 * MY
  const ox = (LARGEUR - (maxX - minX) * s) / 2
  const px = ([x, y]: Point): Point => [ox + (x - minX) * s, MY + (maxY - y) * s]
  // sens du tracé : pour placer les cotes à l'extérieur
  let signe = 0
  points.forEach(([x1, y1], i) => {
    const [x2, y2] = points[(i + 1) % points.length]
    signe += x1 * y2 - x2 * y1
  })
  const sens = signe >= 0 ? 1 : -1
  const nbCotes = ferme ? points.length : points.length - 1
  // boîtes approximatives des cotes déjà placées : une cote qui en couvrirait une autre s'écarte du mur
  const placees: [number, number, number, number][] = []
  const chemin = points.map(px).map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  return (
    <svg className="plan-piece" viewBox={`0 0 ${LARGEUR} ${hauteur.toFixed(0)}`} role="img" aria-label="Plan de la pièce avec ses cotes">
      <path d={ferme ? chemin + ' Z' : chemin} className={ferme ? 'sol' : 'sol ouvert'} />
      {!ferme && (
        <line
          className="retour"
          x1={px(points[points.length - 1])[0]} y1={px(points[points.length - 1])[1]} x2={px(points[0])[0]} y2={px(points[0])[1]}
        />
      )}
      {rouges.map((i) => {
        const [a, b] = [px(points[i]), px(points[(i + 1) % points.length])]
        return <line key={`r${i}`} className="croise" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
      })}
      {Array.from({ length: nbCotes }, (_, i) => {
        const a = points[i]
        const b = points[(i + 1) % points.length]
        const long = Math.hypot(b[0] - a[0], b[1] - a[1])
        const lettre = lettres[i]
        if (long < 0.001 || (!valeurs && !lettre)) return null
        const [nx, ny] = [((b[1] - a[1]) / long) * sens, (-(b[0] - a[0]) / long) * sens]
        const [mx, my] = px([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])
        // mur vertical : texte à côté du mur (aligné sur lui) ; mur horizontal : texte centré au-dessus ou dessous
        const vertical = Math.abs(nx) > Math.abs(ny)
        const texte = `${lettre ?? ''}${lettre && valeurs ? ' ' : ''}${valeurs ? `${fmtNombre(long, 2)} m` : ''}`
        const w = texte.length * 8.5
        let [x, y] = [0, 0]
        let boite: [number, number, number, number] = [0, 0, 0, 0]
        for (let ecart = 0; ecart <= 48; ecart += 16) {
          ;[x, y] = vertical ? [mx + nx * (8 + ecart), my] : [mx, my - ny * (14 + ecart)]
          const gauche = vertical ? (nx > 0 ? x : x - w) : x - w / 2
          boite = [gauche, y - 9, gauche + w, y + 9]
          if (!placees.some((p) => boite[0] < p[2] && p[0] < boite[2] && boite[1] < p[3] && p[1] < boite[3])) break
        }
        placees.push(boite)
        return (
          <text key={i} x={x} y={y} className="cote" textAnchor={vertical ? (nx > 0 ? 'start' : 'end') : 'middle'}>
            {lettre && <tspan className="lettre">{lettre}</tspan>}
            {lettre && valeurs ? ' ' : ''}
            {valeurs ? `${fmtNombre(long, 2)} m` : ''}
          </text>
        )
      })}
    </svg>
  )
}

/** Petit pictogramme de chaque forme pour le sélecteur */
function Picto({ mode }: { mode: Mode }) {
  if (mode === 'murs') return <Footprints size={26} />
  if (mode === 'libre') return <PencilRuler size={26} />
  const pts: Point[] = mode === 'rectangle' ? [[0, 0], [5, 0], [5, 3.5], [0, 3.5]] : (polygoneForme(mode, EXEMPLES_FORMES[mode]) as { points: Point[] }).points
  const m = Math.max(...pts.flat())
  return (
    <svg viewBox="-1 -1 28 28" width="26" height="26" aria-hidden="true" className="picto">
      <polygon points={pts.map(([x, y]) => `${((x / m) * 24).toFixed(1)},${(24 - (y / m) * 24).toFixed(1)}`).join(' ')} />
    </svg>
  )
}

const MODES: { mode: Mode; label: string }[] = [
  { mode: 'rectangle', label: 'Rectangle' },
  { mode: 'L', label: 'En L' },
  { mode: 'U', label: 'En U' },
  { mode: 'T', label: 'En T' },
  { mode: 'murs', label: 'Mur par mur' },
  { mode: 'libre', label: 'Libre' },
]

export function ChoixForme({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  return (
    <div className="choix-forme" role="group" aria-label="Forme de la pièce">
      {MODES.map((m) => (
        <button key={m.mode} type="button" className={m.mode === mode ? 'forme actif' : 'forme'} aria-pressed={m.mode === mode} onClick={() => onChange(m.mode)}>
          <Picto mode={m.mode} />
          {m.label}
        </button>
      ))}
    </div>
  )
}

/** Forme prête : schéma avec les lettres, puis les 4 cotes A, B, C, D */
export function FormePrete({ type, cotes, onChange }: { type: TypeForme; cotes: (number | null)[]; onChange: (c: (number | null)[]) => void }) {
  const valeurs = LETTRES.map((_, i) => cotes[i] ?? null)
  const completes = valeurs.every((v) => v !== null && v > 0)
  const r = polygoneForme(type, completes ? (valeurs as number[]) : EXEMPLES_FORMES[type])
  const dessin = 'points' in r ? r : (polygoneForme(type, EXEMPLES_FORMES[type]) as Exclude<typeof r, { erreur: string }>)
  return (
    <>
      <PlanPiece points={dessin.points} lettres={dessin.lettres} valeurs={completes && 'points' in r} />
      {'erreur' in r && completes && <p className="alerte">{r.erreur}</p>}
      <div className="cotes">
        {COTES_FORMES[type].map((label, i) => (
          <label key={i} className="mesure">
            <span>
              <span className="lettre-cote">{LETTRES[i]}</span> {label}
            </span>
            <span className="avec-unite">
              <ChampNombre value={valeurs[i]} onChange={(v) => onChange(valeurs.map((x, j) => (j === i ? v : x)))} />
              <span>m</span>
            </span>
          </label>
        ))}
      </div>
    </>
  )
}

/** Mur par mur : une ligne vide attend toujours le mur suivant ; le dernier mur se calcule. */
export function MurParMur({ murs, onChange }: { murs: Mur[]; onChange: (m: Mur[]) => void }) {
  const lignes: Mur[] = [...murs, { longueur: null, virage: 'G' }]
  const r = polygoneMurs(murs)
  const incomplet = murs.some((m) => m.longueur === null)
  const nomMur = (i: number) => (i < murs.length ? String(i + 1) : `${i + 1} (calculé)`)
  // on enregistre sans les lignes vides de la fin : la dernière ligne vide attend le mur suivant
  const enregistrer = (l: Mur[]) => {
    let n = l.length
    while (n > 0 && l[n - 1].longueur === null) n--
    onChange(l.slice(0, n))
  }
  const maj = (i: number, m: Partial<Mur>) => enregistrer(lignes.map((x, j) => (j === i ? { ...x, ...m } : x)))
  return (
    <>
      {r.points.length >= 2 && <PlanPiece points={r.points} ferme={r.ferme} rouges={r.croise ?? []} />}
      {r.croise && (
        <p className="alerte" role="alert">
          {`Le mur ${nomMur(r.croise[0])} et le mur ${nomMur(r.croise[1])} se croisent (en rouge sur le plan) : une pièce ne peut pas se couper elle-même. Corrigez une longueur ou le sens d’un virage ; la surface sera calculée ensuite.`}
        </p>
      )}
      <p className="aide">Partez d’un coin et faites le tour de la pièce. Pour chaque mur : sa longueur, puis le sens où vous tournez au coin.</p>
      <ol className="murs">
        {lignes.map((m, i) => (
          <li key={i} className="mur">
            <span className="mur-num">Mur {i + 1}</span>
            <span className="avec-unite">
              <ChampNombre label={`Mur ${i + 1} : longueur en m`} value={m.longueur} onChange={(v) => maj(i, { longueur: v })} />
              <span>m</span>
            </span>
            <button
              type="button"
              className="bouton virage"
              aria-label={`Au bout du mur ${i + 1}, tourner à ${m.virage === 'G' ? 'gauche' : 'droite'} (toucher pour changer)`}
              onClick={() => maj(i, { virage: m.virage === 'G' ? 'D' : 'G' })}
            >
              {m.virage === 'G' ? <CornerUpLeft size={20} /> : <CornerUpRight size={20} />}
              {m.virage === 'G' ? 'Gauche' : 'Droite'}
            </button>
            {i < lignes.length - 1 ? (
              <button type="button" className="bouton icone danger" aria-label={`Supprimer le mur ${i + 1}`} onClick={() => enregistrer(lignes.filter((_, j) => j !== i))}>
                <Trash2 size={20} />
              </button>
            ) : (
              <span className="mur-vide" />
            )}
          </li>
        ))}
      </ol>
      {incomplet ? (
        <p className="note">Il manque la longueur d’un mur.</p>
      ) : murs.length < 3 ? (
        <p className="note">Saisissez au moins 3 murs : le dernier se calcule tout seul.</p>
      ) : r.croise ? null : r.ferme ? (
        <p className="statut-forme">
          <Pastille ton="ok">La pièce se ferme</Pastille> Dernier mur calculé : {fmtNombre(r.dernier ?? 0, 2)} m · {fmtNombre(aireGauss(r.points), 2)} m²
        </p>
      ) : (
        <p className="alerte">La pièce ne se ferme pas : il reste un écart avec le point de départ. Vérifiez les longueurs et le sens des virages.</p>
      )}
    </>
  )
}

/** Nouvelles dimensions quand on change de forme (les saisies des autres formes sont gardées) */
export function changerMode(d: Dimensions, mode: Mode): Dimensions {
  if (mode === 'libre') return { ...d, formeLibre: true }
  const forme = { ...d.forme, type: mode }
  if ((mode === 'L' || mode === 'U' || mode === 'T') && !forme.cotes?.[mode]) forme.cotes = { ...forme.cotes, [mode]: [null, null, null, null] }
  if (mode === 'murs' && !forme.murs) forme.murs = []
  return { ...d, formeLibre: false, forme }
}

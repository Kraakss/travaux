// Petits schémas des champs techniques : où mesurer, avec un exemple de mesure. Même trait que les icônes.
import type { ReactNode } from 'react'

const Schema = ({ titre, children }: { titre: string; children: ReactNode }) => (
  <svg className="schema" viewBox="0 0 240 84" role="img" aria-label={titre}>
    <title>{titre}</title>
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </g>
  </svg>
)

// flèche de cote horizontale entre x1 et x2 à la hauteur y
const Cote = ({ x1, x2, y }: { x1: number; x2: number; y: number }) => (
  <>
    <path d={`M${x1} ${y}H${x2}M${x1 + 6} ${y - 5}L${x1} ${y}l6 5M${x2 - 6} ${y - 5}L${x2} ${y}l-6 5`} />
    <path d={`M${x1} ${y - 10}v20M${x2} ${y - 10}v20`} strokeDasharray="3 3" />
  </>
)

const ILLUSTRATIONS: Record<string, () => ReactNode> = {
  entraxe: () => (
    <Schema titre="Entraxe : distance d’un milieu de rail au milieu du rail suivant, par exemple 60 cm">
      {[30, 110, 190].map((x) => (
        <rect key={x} x={x - 6} y={8} width={12} height={46} rx={2} />
      ))}
      <Cote x1={30} x2={110} y={70} />
      <text x={70} y={64} textAnchor="middle" fontSize="13" fill="currentColor" stroke="none">ex. 60 cm</text>
    </Schema>
  ),
  joint: () => (
    <Schema titre="Joint : espace entre deux carreaux, par exemple 3 mm">
      <rect x={20} y={8} width={92} height={46} rx={2} />
      <rect x={128} y={8} width={92} height={46} rx={2} />
      <Cote x1={112} x2={128} y={70} />
      <text x={150} y={76} fontSize="13" fill="currentColor" stroke="none">ex. 3 mm</text>
    </Schema>
  ),
  pente: () => (
    <Schema titre="Pente : hauteur gagnée pour 100 de longueur ; 40 cm pour 1 m font 40 %">
      <path d="M20 70H200V22Z" />
      <path d="M200 70v-48" strokeDasharray="3 3" />
      <text x={110} y={82} textAnchor="middle" fontSize="13" fill="currentColor" stroke="none">1 m</text>
      <text x={206} y={50} fontSize="13" fill="currentColor" stroke="none">40 cm</text>
    </Schema>
  ),
}

export function Illustration({ champ }: { champ: string }) {
  const dessin = ILLUSTRATIONS[champ]
  return dessin ? <span className="illustration">{dessin()}</span> : null
}
